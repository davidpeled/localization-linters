// expect: localization/translation-key-exists
import { useTranslation } from "react-i18next";

export function Discount() {
  const { t } = useTranslation();
  // Not in en.json or fr.json: users would see "cart.discount".
  return <p>{t("cart.discount")}</p>;
}
