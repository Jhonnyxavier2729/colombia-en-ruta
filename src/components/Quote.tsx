import { FiExternalLink, FiMapPin } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { formatCop, getQuotePrice } from '../marketQuotes.mjs';
import { operatorFor, type Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';
import { PriceAmount, PriceConditions } from './Price';
import Photo from './Photo';
import Rating from './Rating';
import TourSelect from './TourSelect';

const DEFAULT_MAX_GROUP = 12;

export default function Quote({ tour, onSelect, travelers, onTravelers, date, onDate, dateValid, today, onReveal }: {
  tour: Tour;
  onSelect: (tour: Tour) => void;
  travelers: number;
  onTravelers: (count: number) => void;
  date: string;
  onDate: (date: string) => void;
  dateValid: boolean;
  today: string;
  onReveal: () => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const price = getQuotePrice(tour.price, travelers, tour.capacity);
  const operator = operatorFor(tour);
  const groupSizes = Array.from({ length: tour.capacity ?? DEFAULT_MAX_GROUP }, (_, index) => index + 1);
  const people = (count: number) => i18n.count(count, 'quote.personOne', 'quote.personMany');

  function updateDate(value: string) {
    if (!value || /^\d{4}-\d{2}-\d{2}$/.test(value)) onDate(value);
  }

  const total = price.amount === null ? null : price.amount * travelers;
  const text = i18n.tour(tour);

  return (
    <section className="quote-section section-space" id="cotizar" aria-labelledby="quote-title">
      <div className="shell" data-reveal>
        <h2 id="quote-title">{t('quote.title')}</h2>
        <div className="quote-panel">
          <div className="quote-form">
            <h3 className="quote-panel-title">{t('quote.trip')}</h3>
            <div className="quote-fields" role="group" aria-label={t('quote.fields')}>
              <TourSelect id="quote-tour" label={t('quote.experience')} value={tour} onSelect={onSelect} className="field field-tour" />
              <div className="field">
                <label htmlFor="quote-travelers">{t('quote.people')}</label>
                <select id="quote-travelers" value={travelers} onChange={(event) => onTravelers(Number(event.target.value))}>
                  {groupSizes.map((count) => <option key={count} value={count}>{people(count)}</option>)}
                </select>
              </div>
              <div className="field">
                <label htmlFor="quote-date">{t('quote.date')} <small>{t('quote.optional')}</small></label>
                <input
                  id="quote-date"
                  type="date"
                  min={today}
                  value={date}
                  onInput={(event) => updateDate(event.currentTarget.value)}
                  onChange={(event) => updateDate(event.currentTarget.value)}
                  aria-invalid={!dateValid}
                  aria-describedby={dateValid ? undefined : 'date-error'}
                />
              </div>
            </div>
            {!dateValid && <p className="field-error" id="date-error" role="alert">{t('quote.dateError')}</p>}
            <div className="quote-preview">
              <Photo src={tour.image} alt={i18n.photo(tour.id).alt} loading="lazy" decoding="async" sizes="(max-width: 760px) 100vw, 360px" />
              <div className="quote-preview-text">
                <p className="tour-place"><FiMapPin aria-hidden="true" /> {text.location}</p>
                <p className="quote-preview-title">{text.title}</p>
                <Rating tour={tour} />
              </div>
            </div>
          </div>

          <div className="quote-summary" aria-live="polite">
            <h3 className="quote-panel-title">{t('quote.summary')}</h3>
            <dl className="quote-lines">
              <div><dt>{t('quote.operator')}</dt><dd>{operator.name}</dd></div>
              <div><dt>{t('quote.people')}</dt><dd>{people(travelers)}</dd></div>
            </dl>
            <div className="quote-rate">
              <PriceAmount price={price} />
              <PriceConditions price={price} tour={tour} />
              {price.kind === 'ask' && <span>{t('quote.noRate')}</span>}
            </div>
            {total !== null && (
              <p className="quote-total">
                <span>{t('quote.total', { people: people(travelers) })}</span>
                <strong>{price.kind === 'from' && t('price.from') + ' '}{formatCop(total)} COP</strong>
              </p>
            )}
            <button type="button" className="button button-primary quote-submit" disabled={!dateValid} onClick={onReveal}>
              <FaWhatsapp aria-hidden="true" /> {t('quote.submit', { operator: operator.name })}
            </button>
            <a className="quote-source" href={tour.sourceUrl} target="_blank" rel="noopener noreferrer">
              {t('quote.source')} <FiExternalLink aria-hidden="true" /><span className="sr-only"> {t('newTab')}</span>
            </a>
            <p className="quote-disclaimer">
              {t('quote.disclaimer')}
              {t('quote.draftLanguage') && <> {t('quote.draftLanguage')}</>}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
