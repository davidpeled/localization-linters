/**
 * Generates a synthetic localized app with a given number of files and lines per file: React components,
 * Angular templates and services, and a translation file holding every key they use, so every rule has
 * work to do and the clean files report nothing.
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
      `import { useTranslation } from "react-i18next";\n\nexport function ${pascal(n)}({ when, count }: { when: Date; count: number }) {\n  const { t, i18n } = useTranslation();\n  const date = new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium" });\n  return (\n    <section>\n`,
    member: (n, i) =>
      `      <p title={t("${n}.hint${i}")}>{t("${n}.label${i}", { count })} {date.format(when)}</p>\n`,
    tail: "    </section>\n  );\n}\n",
    keys: (n, i) => [`${n}.hint${i}`, `${n}.label${i}`],
  },
  {
    path: (n) => `angular/${n}/${n}.component.html`,
    head: () => "<section>\n",
    member: (n, i) =>
      `  <p [title]="'${n}.hint${i}' | translate">{{ '${n}.label${i}' | translate }} {{ when | date: 'shortDate' }}</p>\n`,
    tail: "</section>\n",
    keys: (n, i) => [`${n}.hint${i}`, `${n}.label${i}`],
  },
  {
    path: (n) => `angular/${n}/${n}.service.ts`,
    head: (n) =>
      `import { formatDate } from "@angular/common";\nimport { inject, Injectable, LOCALE_ID } from "@angular/core";\nimport { TranslateService } from "@ngx-translate/core";\n\n@Injectable({ providedIn: "root" })\nexport class ${pascal(n)}Service {\n  private readonly translate = inject(TranslateService);\n  private readonly localeId = inject(LOCALE_ID);\n`,
    member: (n, i) =>
      `\n  label${i}(when: Date): string {\n    const date = formatDate(when, "mediumDate", this.localeId);\n    return \`\${this.translate.instant("${n}.label${i}")} \${date}\`;\n  }\n`,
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
