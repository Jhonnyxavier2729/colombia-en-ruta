import { useEffect, useRef, useState } from 'react';
import { FiClock, FiExternalLink, FiInfo, FiMapPin, FiUsers } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import { buildQuoteUrl, getCardPrice } from '../marketQuotes.mjs';
import { cardLinkId, operatorFor, type Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';
import InfoTip from './InfoTip';
import Photo from './Photo';
import Rating from './Rating';
import { PriceAmount, PriceConditions } from './Price';

/** Description clamped to a fixed number of lines; the full text goes in a tooltip when cut. */
function Description({ text, label }: { text: string; label: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [cut, setCut] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => setCut(element.scrollHeight > element.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);
  const body = <p ref={ref} className="tour-description">{text}</p>;
  if (!cut) return body;
  return <InfoTip className="tour-description-tip" trigger={body} label={label}>{text}</InfoTip>;
}

export default function TourCard({ tour, selected, travelers, date, onSelect }: {
  tour: Tour;
  selected: boolean;
  travelers: number;
  date: string;
  onSelect: () => void;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const text = i18n.tour(tour);
  const image = i18n.photo(tour.id);
  const operator = operatorFor(tour);
  const price = getCardPrice(tour.price);
  const hasConditions = price.kind === 'ask' || price.minGroup !== null || price.surcharge !== null || Boolean(text.priceNote);
  return (
    <article className="tour-card" aria-labelledby={tour.id + '-heading'}>
      <figure className="tour-photo">
        <a
          id={cardLinkId(tour.id)}
          className="tour-media-link"
          // The draft stays in Spanish, the operator's language.
          href={buildQuoteUrl(operator, tour.title, travelers, date)}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('card.whatsappAria', { operator: operator.name, title: text.title })}
        >
          <Photo src={tour.image} alt={image.alt} loading="lazy" decoding="async" sizes="(max-width: 560px) 100vw, (max-width: 960px) 50vw, 400px" />
          <span className="category-tag">{text.category}</span>
          <span className="tour-chat"><FaWhatsapp aria-hidden="true" /> {t('card.whatsapp')}</span>
        </a>
        <figcaption>{image.caption}</figcaption>
      </figure>
      <div className="tour-card-body">
        <p className="tour-place" title={text.location}><FiMapPin aria-hidden="true" /> <span>{text.location}</span></p>
        <h3 id={tour.id + '-heading'}>{text.title}</h3>
        <Rating tour={tour} />
        <p className="tour-operator"><span>{t('card.operator')}</span> <b>{operator.name}</b></p>
        <Description text={text.description} label={t('card.more')} />
        <ul className="tour-metadata" aria-label={t('card.facts')}>
          <li><FiClock aria-hidden="true" /> {text.duration}</li>
          {tour.capacity && <li><FiUsers aria-hidden="true" /> {t('card.upTo', { count: tour.capacity })}</li>}
        </ul>
        <div className="tour-price">
          <PriceAmount price={price} />
          <span className="tour-conditions">
            {hasConditions && (
              <InfoTip trigger={<><FiInfo aria-hidden="true" /> {t('card.conditions')}</>}>
                <PriceConditions price={price} tour={tour} />
                {price.kind === 'ask' && <span>{t('card.noRate')}</span>}
              </InfoTip>
            )}
          </span>
        </div>
        <div className="tour-actions">
          <a className={selected ? 'button button-dark' : 'button button-card'} href="#explorar" onClick={onSelect}>
            {t('card.itinerary')}<span className="sr-only">: {text.title}</span>
          </a>
          <a className="source-link" href={tour.sourceUrl} target="_blank" rel="noopener noreferrer">
            {t('card.source')} <FiExternalLink aria-hidden="true" /><span className="sr-only">: {text.title} {t('newTab')}</span>
          </a>
        </div>
      </div>
    </article>
  );
}
