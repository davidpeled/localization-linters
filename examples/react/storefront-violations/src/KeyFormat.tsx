// expect: localization/translation-key-exists, localization/translation-key-format
import { useTranslation } from "react-i18next";

export function SaveButton() {
  const { t } = useTranslation();
  // The English text used as the key: fixing a typo in it orphans every translation.
  return <button type="submit">{t("Save changes")}</button>;
}
