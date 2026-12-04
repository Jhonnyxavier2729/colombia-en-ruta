import { useState } from 'react';
import Catalog from './components/Catalog';
import Footer from './components/Footer';
import Header from './components/Header';
import MapHero from './components/MapHero';
import Quote from './components/Quote';
import RouteExplorer from './components/RouteExplorer';
import { allFilters, matchesFilters, tours, type Tour } from './data/catalog';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { useReveal } from './hooks/useReveal';
import { I18nProvider } from './i18n/I18n';

const DEFAULT_MAX_GROUP = 12;
const bogotaDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' });
const bogotaToday = () => bogotaDate.format();

export default function App() {
  const [tour, setTour] = useState<Tour>(tours[0]);
  const [filters, setFilters] = useState(allFilters);
  const [travelers, setTravelers] = useState(2);
  const [date, setDate] = useState('');
  const [cardRequest, setCardRequest] = useState<{ tourId: string } | null>(null);
  const today = bogotaToday();
  const dateValid = date === '' || date >= today;
  useReveal(!usePrefersReducedMotion());

  function selectTour(next: Tour) {
    setTour(next);
    setTravelers((count) => Math.min(count, next.capacity ?? DEFAULT_MAX_GROUP));
  }

  function revealCard() {
    if (!matchesFilters(tour, filters)) setFilters(allFilters);
    setCardRequest({ tourId: tour.id });
  }

  return (
    <I18nProvider>
      <Header />
      <main id="contenido">
        <MapHero onPickRegion={(regionId) => setFilters({ ...allFilters, regionId })} />
        <Catalog selected={tour} onSelect={selectTour} filters={filters} onFilter={setFilters} travelers={travelers} date={dateValid ? date : ''} reveal={cardRequest} />
        <RouteExplorer tour={tour} onSelect={selectTour} />
        <Quote tour={tour} onSelect={selectTour} travelers={travelers} onTravelers={setTravelers} date={date} onDate={setDate} dateValid={dateValid} today={today} onReveal={revealCard} />
      </main>
      <Footer />
    </I18nProvider>
  );
}
