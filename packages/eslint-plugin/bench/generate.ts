/**
 * Generates a synthetic localized app with a given number of files and lines per file: React components,
 * Angular templates and services, and a translation file holding every key they use, so every rule has
 * work to do and the clean files report nothing.
 *
 * Each member mixes translation keys and dates with ordinary markup and logic, at about 0.3 keys per line. The
 * example apps in examples/ have 0.1 to 0.3, so this is the dense end of real code, not an average.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

interface Template {
  path: (name: string) => string;
  head: (name: string) => string;
  member: (name: string, index: number) => string;
  tail: string;
  keys: (name: string, index: number) => string[];
}

const pascal = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);

const TEMPLATES: Template[] = [
  {
    path: (n) => `react/components/${pascal(n)}.tsx`,
    head: (n) =>
      `import { useTranslation } from "react-i18next";\n\nexport function ${pascal(n)}({ when, count, onSelect }: { when: Date; count: number; onSelect: (index: number) => void }) {\n  const { t, i18n } = useTranslation();\n  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });\n  return (\n    <section>\n`,
    member: (n, i) =>
      `      <li key="${i}" className={count > ${i} ? "row active" : "row"}>\n` +
      `        <h3>{t("${n}.label${i}", { count })}</h3>\n` +
      `        <span className="meta">{date.format(when)}</span>\n` +
      `        <button type="button" title={t("${n}.hint${i}")} onClick={() => onSelect(${i})}>\n` +
      `          {count > ${i} ? "✓" : "·"}\n` +
      `        </button>\n` +
      `      </li>\n`,
    tail: "    </section>\n  );\n}\n",
    keys: (n, i) => [`${n}.hint${i}`, `${n}.label${i}`],
  },
  {
    path: (n) => `angular/${n}/${n}.component.html`,
    head: () => "<section>\n",
    member: (n, i) =>
      `  <div class="row" [class.active]="count > ${i}" (click)="select(${i})">\n` +
      `    <h3>{{ '${n}.label${i}' | translate: { count: count } }}</h3>\n` +
      `    <span class="meta">{{ when | date: 'shortDate' }}</span>\n` +
      `    <button type="button" [title]="'${n}.hint${i}' | translate" [disabled]="count <= ${i}">\n` +
      `      {{ count > ${i} ? '✓' : '·' }}\n` +
      `    </button>\n` +
      `  </div>\n`,
    tail: "</section>\n",
    keys: (n, i) => [`${n}.hint${i}`, `${n}.label${i}`],
  },
  {
    path: (n) => `angular/${n}/${n}.service.ts`,
    head: (n) =>
      `import { formatDate } from "@angular/common";\nimport { inject, Injectable, LOCALE_ID } from "@angular/core";\nimport { TranslateService } from "@ngx-translate/core";\n\n@Injectable({ providedIn: "root" })\nexport class ${pascal(n)}Service {\n  private readonly translate = inject(TranslateService);\n  private readonly localeId = inject(LOCALE_ID);\n`,
    member: (n, i) =>
      `\n  label${i}(when: Date, count: number): string {\n    if (count <= ${i}) return "";\n    const date = formatDate(when, "mediumDate", this.localeId);\n    const label = this.translate.instant("${n}.label${i}", { count });\n    return \`\${label} \${date}\`;\n  }\n`,
    tail: "}\n",
    keys: (n, i) => [`${n}.label${i}`],
  },
];

function renderFile(
  template: Template,
  name: string,
  targetLines: number,
  keys: Set<string>,
): string {
  let content = template.head(name);
  let index = 0;
  while (content.split("\n").length + template.tail.split("\n").length - 1 < targetLines) {
    content += template.member(name, index);
    template.keys(name, index++).forEach((key) => keys.add(key));
  }
  return content + template.tail;
}

/** Writes `fileCount` files of about `linesPerFile` lines under `root`, and `root/i18n/en.json`. */
export function generateRepo(root: string, fileCount: number, linesPerFile: number): void {
  rmSync(root, { recursive: true, force: true });
  const keys = new Set<string>();
  for (let file = 0; file < fileCount; file++) {
    const template = TEMPLATES[file % TEMPLATES.length]!;
    const name = `feature${Math.floor(file / TEMPLATES.length)}`;
    const path = join(root, "src", template.path(name));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, renderFile(template, name, linesPerFile, keys));
  }
  const translations = Object.fromEntries([...keys].map((key) => [key, key]));
  mkdirSync(join(root, "i18n"), { recursive: true });
  writeFileSync(join(root, "i18n", "en.json"), JSON.stringify(translations, null, 2));
}
