/**
 * Finds every place a translation key is used, in TypeScript and JSX and in Angular templates, so the key
 * rules (`translation-key-format`, `translation-key-exists`, `no-dynamic-translation-keys`) agree on what a
 * key is. A rule passes a callback and gets one `KeyReference` per key.
 */
import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";
import type { TemplateBindingPipe, TemplateCall, TemplateNode } from "./angular-template.js";
import { templateString } from "./angular-template.js";
import { getSettings } from "./settings.js";
import { staticString } from "./text.js";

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

  const fromNode = (node: TSESTree.Node): void => {
    const key = staticString(node);
    if (key === null) onKey({ kind: "dynamic", loc: node.loc, source: sourceCode.getText(node) });
    else onKey({ kind: "static", key, loc: node.loc });
  };

  const fromTemplateNode = (node: TemplateNode | undefined): void => {
    if (!node) return;
    const key = templateString(node);
    if (key === null) {
      const source = sourceCode.text.slice(...templateRange(sourceCode, node));
      onKey({ kind: "dynamic", loc: node.loc, source });
    } else {
      onKey({ kind: "static", key, loc: node.loc });
    }
  };

  const listeners: Record<string, (node: never) => void> = {
    CallExpression(node: TSESTree.CallExpression) {
      const path = calleePath(node.callee);
      if (!path || !matchesFunction(path, settings.translationFunctions)) return;
      const argument = keyArgument(node);
      if (argument) fromNode(argument);
    },
    JSXOpeningElement(node: TSESTree.JSXOpeningElement) {
      const prop = settings.translationComponents.get(jsxName(node.name));
      if (!prop) return;
      for (const attribute of node.attributes) {
        if (
          attribute.type === AST_NODE_TYPES.JSXAttribute &&
          attribute.name.type === AST_NODE_TYPES.JSXIdentifier &&
          attribute.name.name === prop
        ) {
          const value = jsxValue(attribute.value);
          if (value) fromNode(value);
        }
      }
    },
    // Angular templates (@angular-eslint/template-parser).
    BindingPipe(node: TemplateBindingPipe) {
      if (settings.translationPipes.has(node.name)) fromTemplateNode(node.exp);
    },
    Call(node: TemplateCall) {
      const path = templateCalleePath(node);
      if (path && matchesFunction(path, settings.translationFunctions))
        fromTemplateNode(node.args[0]);
    },
  };
  listeners["SafeCall"] = listeners["Call"]!;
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
