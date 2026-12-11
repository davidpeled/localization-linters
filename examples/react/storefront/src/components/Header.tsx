import { useTranslation } from "react-i18next";
import { SUPPORTED_LANGUAGES } from "../i18n/i18n";

export function Header({ cartCount }: { cartCount: number }) {
  const { t, i18n } = useTranslation();
  return (
    <header>
      <h1>{t("header.title")}</h1>
      <nav aria-label={t("header.navLabel")}>
        <a href="/cart">
          {t("header.cart")} ({cartCount})
        </a>
      </nav>
      <label>
        {t("header.language")}
        <select
          value={i18n.language}
          onChange={(event) => void i18n.changeLanguage(event.target.value)}
        >
          {SUPPORTED_LANGUAGES.map((language) => (
            <option key={language} value={language}>
              {language.toUpperCase()}
            </option>
          ))}
        </select>
      </label>
    </header>
  );
}
