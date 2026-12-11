/**
 * Finds every place a translation key is used, in TypeScript and JSX and in Angular templates, so the key
 * rules (`translation-key-format`, `translation-key-exists`, `no-dynamic-translation-keys`) agree on what a
 * key is. A rule passes a callback and gets one `KeyReference` per key.
 */
import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";
import type { TemplateBindingPipe, TemplateCall, TemplateNode } from "./angular-template.js";
import { templateString } from "./angular-template.js";
import { getSettings, type ResolvedSettings } from "./settings.js";
import { selectorNames, staticString } from "./text.js";

export type KeyReference =
  /** A key written out in the source: `t("home.title")`, `{{ 'home.title' | translate }}`. */
  | { kind: "static"; key: string; loc: TSESTree.SourceLocation }
  /** A key computed at runtime: `t(name)`, `t(\`home.${page}\`)`, `{{ item.label | translate }}`. */
  | { kind: "dynamic"; loc: TSESTree.SourceLocation; source: string };

/** The callee as a dotted path (`this.translate.instant` → `translate.instant`), or `null` if it is computed. */
function calleePath(callee: TSESTree.Node): string[] | null {
  const parts: string[] = [];
  let node: TSESTree.Node = callee;
  while (node.type === AST_NODE_TYPES.MemberExpression) {
    if (node.computed || node.property.type !== AST_NODE_TYPES.Identifier) return null;
    parts.unshift(node.property.name);
    node = node.object;
  }
  if (node.type === AST_NODE_TYPES.Identifier) parts.unshift(node.name);
  else if (node.type !== AST_NODE_TYPES.ThisExpression) return null;
  return parts.length > 0 ? parts : null;
}

/**
 * Whether a callee path matches one of the `translationFunctions` patterns: an exact path, where the receiver
 * may be reached through `this`, or `*.<name>` for any receiver.
 */
export function matchesFunction(path: readonly string[], patterns: readonly string[]): boolean {
  const joined = path.join(".");
  return patterns.some((pattern) => {
    if (pattern.startsWith("*.")) {
      const rest = pattern.slice(2);
      return path.length > rest.split(".").length && joined.endsWith(`.${rest}`);
    }
    return joined === pattern;
  });
}

/** The key argument of a translation call: the first argument, or its `id` property when it is an object. */
function keyArgument(call: TSESTree.CallExpression): TSESTree.Node | null {
  const [first] = call.arguments;
  if (!first || first.type === AST_NODE_TYPES.SpreadElement) return null;
  if (first.type !== AST_NODE_TYPES.ObjectExpression) return first;
  for (const property of first.properties) {
    if (
      property.type === AST_NODE_TYPES.Property &&
      !property.computed &&
      ((property.key.type === AST_NODE_TYPES.Identifier && property.key.name === "id") ||
        (property.key.type === AST_NODE_TYPES.Literal && property.key.value === "id"))
    ) {
      return property.value;
    }
  }
  return null;
}

/** A JSX attribute value as a node to read a key from. */
function jsxValue(value: TSESTree.JSXAttribute["value"]): TSESTree.Node | null {
  if (!value) return null;
  if (value.type === AST_NODE_TYPES.JSXExpressionContainer) {
    return value.expression.type === AST_NODE_TYPES.JSXEmptyExpression ? null : value.expression;
  }
  return value;
}

function jsxName(name: TSESTree.JSXTagNameExpression): string {
  if (name.type === AST_NODE_TYPES.JSXIdentifier) return name.name;
  if (name.type === AST_NODE_TYPES.JSXNamespacedName)
    return `${name.namespace.name}:${name.name.name}`;
  return `${jsxName(name.object)}.${name.property.name}`;
}

/** Whether a template call's receiver is a plain name (`t(...)`) or path matching `translationFunctions`. */
function templateCalleePath(call: TemplateCall): string[] | null {
  const parts: string[] = [];
  let node: (TemplateNode & { name?: string; receiver?: TemplateNode }) | undefined = call.receiver;
  while (node && (node.type === "PropertyRead" || node.type === "SafePropertyRead")) {
    parts.unshift(node.name ?? "");
    node = node.receiver;
  }
  if (!node || (node.type !== "ImplicitReceiver" && node.type !== "ThisReceiver")) return null;
  return parts.length > 0 ? parts : null;
}

type Listener = TSESLint.RuleListener;

/** Per settings: selectors for the calls whose last name is one of the `translationFunctions`. */
interface Selectors {
  call: string;
  pipe: string;
  templateCall: string;
}
const selectors = new WeakMap<ResolvedSettings, Selectors>();
function selectorsFor(settings: ResolvedSettings): Selectors {
  let result = selectors.get(settings);
  if (!result) {
    const names = selectorNames(
      new Set(settings.translationFunctions.map((pattern) => pattern.split(".").pop()!)),
    );
    result = {
      call: `CallExpression[callee.name=${names}], CallExpression[callee.property.name=${names}]`,
      pipe: `BindingPipe[name=${selectorNames(settings.translationPipes)}]`,
      templateCall: `Call[receiver.name=${names}], SafeCall[receiver.name=${names}]`,
    };
    selectors.set(settings, result);
  }
  return result;
}

/**
 * The keys found at each node, per settings. The key rules all run on the same nodes in one lint pass, so the
 * first rule to visit a node extracts its keys and the others reuse them.
 */
const extracted = new WeakMap<ResolvedSettings, WeakMap<object, readonly KeyReference[]>>();

/**
 * Listeners that call `onKey` for every translation key in the file being linted. Merge them into a rule's
 * listener object.
 */
export function translationKeyListeners(
  context: Readonly<TSESLint.RuleContext<string, readonly unknown[]>>,
  onKey: (reference: KeyReference) => void,
): Listener {
  const settings = getSettings(context);
  const { sourceCode } = context;
  const selector = selectorsFor(settings);
  let cache = extracted.get(settings);
  if (!cache) {
    cache = new WeakMap();
    extracted.set(settings, cache);
  }
  const memo = cache;

  const fromNode = (node: TSESTree.Node): KeyReference => {
    const key = staticString(node);
    return key === null
      ? { kind: "dynamic", loc: node.loc, source: sourceCode.getText(node) }
      : { kind: "static", key, loc: node.loc };
  };

  const fromTemplateNode = (node: TemplateNode): KeyReference => {
    const key = templateString(node);
    return key === null
      ? {
          kind: "dynamic",
          loc: node.loc,
          source: sourceCode.text.slice(...templateRange(sourceCode, node)),
        }
      : { kind: "static", key, loc: node.loc };
  };

  /** Reports the keys of `node`, extracting them only if no other key rule has yet. */
  const visit = (node: object, extract: () => readonly KeyReference[]): void => {
    let references = memo.get(node);
    if (!references) {
      references = extract();
      memo.set(node, references);
    }
    for (const reference of references) onKey(reference);
  };

  const NONE: readonly KeyReference[] = [];

  const listeners: Record<string, (node: never) => void> = {
    [selector.call]: (node: TSESTree.CallExpression) => {
      visit(node, () => {
        const path = calleePath(node.callee);
        if (!path || !matchesFunction(path, settings.translationFunctions)) return NONE;
        const argument = keyArgument(node);
        return argument ? [fromNode(argument)] : NONE;
      });
    },
    JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
      const prop = settings.translationComponents.get(jsxName(node.name));
      if (!prop) return;
      visit(node, () => {
        const references: KeyReference[] = [];
        for (const attribute of node.attributes) {
          if (
            attribute.type === AST_NODE_TYPES.JSXAttribute &&
            attribute.name.type === AST_NODE_TYPES.JSXIdentifier &&
            attribute.name.name === prop
          ) {
            const value = jsxValue(attribute.value);
            if (value) references.push(fromNode(value));
          }
        }
        return references;
      });
    },
    // Angular templates (@angular-eslint/template-parser).
    [selector.pipe]: (node: TemplateBindingPipe) => {
      visit(node, () => [fromTemplateNode(node.exp)]);
    },
    [selector.templateCall]: (node: TemplateCall) => {
      visit(node, () => {
        const path = templateCalleePath(node);
        const [first] = node.args;
        if (!first || !path || !matchesFunction(path, settings.translationFunctions)) return NONE;
        return [fromTemplateNode(first)];
      });
    },
  };
  return listeners;
}

/** Source offsets of a template node, from its line/column location. */
function templateRange(sourceCode: TSESLint.SourceCode, node: TemplateNode): [number, number] {
  return [sourceCode.getIndexFromLoc(node.loc.start), sourceCode.getIndexFromLoc(node.loc.end)];
}

/** `key` without its i18next namespace prefix (`common:save` → `save`). */
export function stripNamespace(key: string, nsSeparator: string | false): string {
  if (!nsSeparator) return key;
  const index = key.indexOf(nsSeparator);
  return index === -1 ? key : key.slice(index + nsSeparator.length);
}
