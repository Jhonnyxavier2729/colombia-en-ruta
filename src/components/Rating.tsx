import type { CSSProperties } from 'react';
import type { Tour } from '../data/catalog';
import { languages, useI18n } from '../i18n/I18n';

/**
 * Google Maps rating of the tour's destination (not of the operator), linked
 * to the place so visitors can read the reviews themselves.
 */
export default function Rating({ tour, tone = 'light', link = true }: { tour: Tour; tone?: 'light' | 'dark'; link?: boolean }) {
  const { t, lang } = useI18n();
  const locale = languages.find(({ code }) => code === lang)?.htmlLang ?? 'es-CO';
  const { value, count, place, url } = tour.rating;
  const valueText = new Intl.NumberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value);
  const countText = new Intl.NumberFormat(locale).format(count);
  const content = (
    <>
      <span className="stars" style={{ '--rating': value } as CSSProperties} aria-hidden="true">★★★★★</span>
      <strong aria-hidden="true">{valueText}</strong>
      <span aria-hidden="true">({t('rating.reviews', { count: countText })})</span>
      {!link && <span className="sr-only">{t('rating.aria', { value: valueText, count: countText, place })}</span>}
    </>
  );
  if (!link) return <span className={'rating rating-' + tone}>{content}</span>;
  return (
    <a
      className={'rating rating-' + tone}
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('rating.aria', { value: valueText, count: countText, place })}
      title={t('rating.note')}
    >
      {content}
    </a>
  );
}
