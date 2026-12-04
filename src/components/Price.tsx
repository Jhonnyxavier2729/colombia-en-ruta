import { formatCop } from '../marketQuotes.mjs';
import type { Price, Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';

export function PriceAmount({ price }: { price: Price }) {
  const { t } = useI18n();
  if (price.amount === null) return <strong>{t('price.ask')}</strong>;
  return (
    <>
      {price.kind === 'from' && <span>{t('price.from')}</span>}
      <strong>{formatCop(price.amount)} <small>{t('price.perPerson')}</small></strong>
    </>
  );
}

export function PriceConditions({ price, tour }: { price: Price; tour: Tour }) {
  const i18n = useI18n();
  const { t } = i18n;
  const note = i18n.tour(tour).priceNote;
  return (
    <>
      {price.minGroup !== null && (
        <span>{tour.price.kind === 'tiers'
          ? (tour.capacity ? t('price.groupsRange', { min: price.minGroup, max: tour.capacity }) : t('price.groupsMin', { min: price.minGroup }))
          : t('price.departureMin', { min: price.minGroup })}</span>
      )}
      {price.surcharge !== null && <span>{t('price.surcharge', { amount: formatCop(price.surcharge) })}</span>}
      {note && <span>{note}</span>}
    </>
  );
}
