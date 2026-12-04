import { useEffect, useRef, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';
import { allFilters, cardLinkId, categories, matchesFilters, operators, popularTours, regions, type Filters, type Tour } from '../data/catalog';
import { useI18n } from '../i18n/I18n';
import { formatCop, PRICE_BANDS } from '../marketQuotes.mjs';
import TourCard from './TourCard';

/** Cards per page, so the section keeps a fixed size. */
export const PAGE_SIZE = 6;

export default function Catalog({ selected, onSelect, filters, onFilter, travelers, date, reveal }: {
  selected: Tour;
  onSelect: (tour: Tour) => void;
  filters: Filters;
  onFilter: (filters: Filters) => void;
  travelers: number;
  date: string;
  /** Set by the quote panel to jump to (and focus) a tour's card. */
  reveal: { tourId: string } | null;
}) {
  const i18n = useI18n();
  const { t } = i18n;
  const shown = popularTours.filter((tour) => matchesFilters(tour, filters));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const [page, setPage] = useState(0);
  const current = Math.min(page, pages - 1);
  const visible = shown.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const sectionRef = useRef<HTMLElement>(null);
  const [focusId, setFocusId] = useState<string | null>(null);

  // New filters start again from the first page.
  useEffect(() => setPage(0), [filters]);

  // Open the page that holds the requested card, then focus it once rendered.
  useEffect(() => {
    if (!reveal) return;
    const position = shown.findIndex((tour) => tour.id === reveal.tourId);
    if (position >= 0) setPage(Math.floor(position / PAGE_SIZE));
    setFocusId(reveal.tourId);
  }, [reveal]);
  useEffect(() => {
    if (!focusId) return;
    const link = document.getElementById(cardLinkId(focusId));
    if (!link) return;
    link.focus({ preventScroll: true });
    link.scrollIntoView({ block: 'center' });
    setFocusId(null);
  }, [focusId, current]);

  const goTo = (next: number) => {
    setPage(next);
    sectionRef.current?.querySelector('.tour-grid')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  return (
    <section ref={sectionRef} className="catalog shell section-space" id="experiencias" aria-labelledby="catalog-title" data-reveal>
      <div className="section-heading">
        <h2 id="catalog-title">{t('catalog.title')}</h2>
      </div>
      <div className="filter-bar">
        <div className="filters" role="group" aria-label={t('filter.typeLabel')}>
          <button type="button" aria-pressed={!filters.category} onClick={() => onFilter({ ...filters, category: '' })}>{t('filter.all')}</button>
          {categories.map((category) => (
            <button key={category} type="button" aria-pressed={filters.category === category} onClick={() => onFilter({ ...filters, category })}>
              {i18n.category(category)}
            </button>
          ))}
        </div>
        <div className="filter-aside">
          <div className="field filter-select">
            <label htmlFor="filter-region">{t('filter.region')}</label>
            <select id="filter-region" value={filters.regionId} onChange={(event) => onFilter({ ...filters, regionId: event.target.value })}>
              <option value="">{t('filter.allRegions')}</option>
              {regions.map((region) => <option key={region.id} value={region.id}>{i18n.region(region).name}</option>)}
            </select>
          </div>
          <div className="field filter-select">
            <label htmlFor="filter-agency">{t('filter.agency')}</label>
            <select id="filter-agency" value={filters.operatorId} onChange={(event) => onFilter({ ...filters, operatorId: event.target.value })}>
              <option value="">{t('filter.allAgencies')}</option>
              {operators.map((operator) => <option key={operator.id} value={operator.id}>{operator.name}</option>)}
            </select>
          </div>
          <div className="field filter-select">
            <label htmlFor="filter-price">{t('filter.price')}</label>
            <select id="filter-price" value={filters.priceBand} onChange={(event) => onFilter({ ...filters, priceBand: event.target.value })}>
              <option value="">{t('filter.allPrices')}</option>
              {PRICE_BANDS.map((band) => (
                <option key={band.id} value={band.id}>
                  {band.min === 0
                    ? t('filter.priceUpTo', { max: formatCop(band.max) })
                    : band.max === Infinity
                      ? t('filter.priceOver', { min: formatCop(band.min - 1) })
                      : t('filter.priceRange', { min: formatCop(band.min - 1), max: formatCop(band.max) })}
                </option>
              ))}
              <option value="ask">{t('filter.priceAsk')}</option>
            </select>
          </div>
          <span className="count" role="status">{i18n.count(shown.length, 'catalog.countOne', 'catalog.countMany')}</span>
        </div>
      </div>
      <p className="rating-note"><span aria-hidden="true">★</span> {t('rating.note')}</p>
      {shown.length ? (
        <>
          <div className="tour-grid">
            {visible.map((tour) => (
              <TourCard key={tour.id} tour={tour} travelers={travelers} date={date} selected={tour.id === selected.id} onSelect={() => onSelect(tour)} />
            ))}
          </div>
          {pages > 1 && (
            <nav className="pager" aria-label={t('pager.label')}>
              <button type="button" className="pager-step" onClick={() => goTo(current - 1)} disabled={current === 0}>
                <FiChevronLeft aria-hidden="true" /> {t('pager.prev')}
              </button>
              <ol className="pager-pages">
                {Array.from({ length: pages }, (_, index) => (
                  <li key={index}>
                    <button type="button" aria-current={index === current ? 'page' : undefined} aria-label={t('pager.page', { page: index + 1 })} onClick={() => goTo(index)}>
                      {index + 1}
                    </button>
                  </li>
                ))}
              </ol>
              <span className="pager-range">{t('pager.range', { from: current * PAGE_SIZE + 1, to: current * PAGE_SIZE + visible.length, total: shown.length })}</span>
              <button type="button" className="pager-step" onClick={() => goTo(current + 1)} disabled={current === pages - 1}>
                {t('pager.next')} <FiChevronRight aria-hidden="true" />
              </button>
            </nav>
          )}
        </>
      ) : (
        <div className="catalog-empty">
          <p>{t('catalog.empty')}</p>
          <button className="button button-outline" type="button" onClick={() => onFilter(allFilters)}>{t('catalog.reset')}</button>
        </div>
      )}
    </section>
  );
}
