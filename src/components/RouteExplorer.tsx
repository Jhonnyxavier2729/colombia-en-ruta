import { FiArrowRight } from 'react-icons/fi';
import { type Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';
import Photo from './Photo';
import TourSelect from './TourSelect';

export default function RouteExplorer({ tour, onSelect }: { tour: Tour; onSelect: (tour: Tour) => void }) {
  const i18n = useI18n();
  const { t } = i18n;
  const text = i18n.tour(tour);
  const image = i18n.photo(tour.id);
  return (
    <section className="explorer section-space" id="explorar" aria-labelledby="explorer-title">
      <div className="shell" data-reveal>
        <div className="section-heading">
          <h2 id="explorer-title">{t('explorer.title')}</h2>
        </div>
        <div className="explorer-grid">
          <div className="explorer-view">
            <div className="map-frame">
              <iframe
                key={tour.id}
                src={tour.mapEmbedUrl}
                title={t('explorer.frame', { title: text.title })}
                loading="lazy"
                referrerPolicy="no-referrer"
                allowFullScreen
              />
            </div>
            <p className="map-note">{t('explorer.note')}</p>
          </div>
          <aside className="itinerary" aria-labelledby="itinerary-title">
            <figure className="itinerary-photo">
              <Photo src={tour.image} alt={image.alt} loading="lazy" decoding="async" sizes="(max-width: 960px) 100vw, 420px" />
              <figcaption>{image.caption}</figcaption>
            </figure>
            <div className="itinerary-copy">
              <TourSelect id="map-tour" label={t('explorer.select')} value={tour} onSelect={onSelect} className="field itinerary-field" />
              <h3 id="itinerary-title">{t('explorer.stops')}</h3>
              <ol className="route-stops">
                {text.stops.map((stop, index) => <li key={index + '-' + stop}>{stop}</li>)}
              </ol>
              <a className="button button-primary" href="#cotizar">{t('explorer.quote')} <FiArrowRight className="button-arrow" aria-hidden="true" /></a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
