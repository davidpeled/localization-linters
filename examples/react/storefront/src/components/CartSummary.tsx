import { Trans, useTranslation } from "react-i18next";
import { formatOrderDate, formatPrice, sortByName } from "../utils/formatters";

interface Line {
  name: string;
  imageUrl: string;
  priceCents: number;
}

export function CartSummary({ lines, placedAt }: { lines: Line[]; placedAt: Date }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const totalCents = lines.reduce((sum, line) => sum + line.priceCents, 0);

  return (
    <section>
      <h2>{t("cart.title")}</h2>
      <p>{t("cart.items", { count: lines.length })}</p>
      <ul>
        {sortByName(lines, locale).map((line) => (
          <li key={line.name}>
            <img src={line.imageUrl} alt={t("product.imageAlt", { name: line.name })} />
            {line.name}: {formatPrice(line.priceCents, "EUR", locale)}
          </li>
        ))}
      </ul>
      <p>{t("cart.total", { amount: formatPrice(totalCents, "EUR", locale) })}</p>
      <p>{t("cart.placedOn", { date: formatOrderDate(placedAt, locale) })}</p>
      <p>
        <Trans i18nKey="cart.terms">
          By ordering you accept the <a href="/terms">terms of sale</a>.
        </Trans>
      </p>
      <button type="submit" title={t("cart.checkoutHint")}>
        {t("cart.checkout")}
      </button>
    </section>
  );
}
