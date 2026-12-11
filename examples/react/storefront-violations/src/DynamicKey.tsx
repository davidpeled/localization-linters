// expect: localization/no-dynamic-translation-keys
import { useTranslation } from "react-i18next";

export function OrderStatus({ status }: { status: "pending" | "shipped" }) {
  const { t } = useTranslation();
  // Extraction tools and translation-key-exists cannot see this key.
  return <p>{t(`orders.status.${status}`)}</p>;
}
