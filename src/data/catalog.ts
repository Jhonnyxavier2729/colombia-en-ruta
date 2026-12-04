import marketCatalog from '../marketCatalog.json';
import { getCardPrice, priceBand } from '../marketQuotes.mjs';
import { photos } from '../photoCredits';

export type Tour = (typeof marketCatalog.tours)[number];
export type Operator = (typeof marketCatalog.operators)[number];
export type Region = (typeof marketCatalog.regions)[number];
export type Price = ReturnType<typeof getCardPrice>;
export type TourPhotoId = keyof typeof photos;
export type Filters = { regionId: string; category: string; operatorId: string; priceBand: string };

export const { operators, tours, regions } = marketCatalog;
export const allFilters: Filters = { regionId: '', category: '', operatorId: '', priceBand: '' };
export const categories = [...new Set(tours.map(({ category }) => category))];

/** Each category owns one tone of the site palette; the name maps to a CSS custom property set. */
const categoryTones: Record<string, string> = {
  Naturaleza: 'palma',
  'Café y descanso': 'cereza',
  'Pueblos y paisaje': 'balcon',
  'Alta montaña': 'guadua',
  'Playa y mar': 'balcon',
};

export function toneFor(category: string): string {
  return categoryTones[category] ?? 'palma';
}

export function operatorFor(tour: Tour): Operator {
  const operator = operators.find(({ id }) => id === tour.operatorId);
  if (!operator) throw new Error('Tour has no listed operator: ' + tour.id);
  return operator;
}

export function toursIn(regionId: string): Tour[] {
  return tours.filter((tour) => tour.regionId === regionId);
}

export function matchesFilters(tour: Tour, filters: Filters): boolean {
  return (!filters.regionId || tour.regionId === filters.regionId)
    && (!filters.category || tour.category === filters.category)
    && (!filters.operatorId || tour.operatorId === filters.operatorId)
    && (!filters.priceBand || priceBand(tour.price) === filters.priceBand);
}

export function findTour(id: string): Tour | undefined {
  return tours.find((tour) => tour.id === id);
}

export const cardLinkId = (tourId: string) => 'contactar-' + tourId;

/**
 * Popularity of a tour's destination: its Google Maps rating, shrunk towards a
 * typical 4.5 when it has few reviews (a Bayesian average), so a 4.9 with 165
 * reviews does not outrank a 4.8 with 26,000.
 */
const PRIOR_RATING = 4.5;
const PRIOR_WEIGHT = 500;
export function popularityScore(tour: Tour): number {
  const { value, count } = tour.rating;
  return (value * count + PRIOR_RATING * PRIOR_WEIGHT) / (count + PRIOR_WEIGHT);
}

export const popularTours: Tour[] = [...tours].sort((a, b) => popularityScore(b) - popularityScore(a));

/** Regions ordered by their most popular destination, each with that tour. */
export const popularRegions = regions
  .map((region) => ({ region, topTour: popularTours.find((tour) => tour.regionId === region.id)! }))
  .sort((a, b) => popularityScore(b.topTour) - popularityScore(a.topTour));
