import { useState } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { FiClock, FiCompass, FiExternalLink, FiMapPin, FiUsers } from 'react-icons/fi';
import { FaWhatsapp } from 'react-icons/fa';
import catalog from './catalog.json';
import { buildQuoteUrl, formatCop, rateForGroup } from './quotes.mjs';
import { photos } from './photoCredits';
import RouteExplorer from './RouteExplorer';

export type Tour = (typeof catalog.tours)[number];
type TourPhoto = keyof typeof photos;
const { agency, tours } = catalog;
const categories = ['Todas', 'Naturaleza', 'Café y descanso'];
const navigation = [
  ['#experiencias', 'Experiencias'],
  ['#explorar', 'Mapa de rutas'],
  ['#cotizar', 'Cotizar'],
];

function Brand() {
  return (
    <a className="brand" href="#inicio">
      <img src="/mark.svg" alt="" width="42" height="42" />
      <span>Pereira <strong>en ruta</strong></span>
    </a>
  );
}

function Header() {
  return (
    <header className="masthead" id="inicio">
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <div className="shell masthead-inner">
        <Brand />
        <nav aria-label="Navegación principal">
          {navigation.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <a className="header-cta button button-outline" href="#cotizar">
          <FaWhatsapp aria-hidden="true" /> Consultar viaje
        </a>
      </div>
    </header>
  );
}

function Hero() {
  const reduced = useReducedMotion();
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="shell hero-grid">
        <motion.div
          className="hero-copy"
          initial={reduced ? false : { opacity: 0.72, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0, 0, 1] }}
        >
          <p className="eyebrow hero-eyebrow"><FiMapPin aria-hidden="true" /> Pereira, Risaralda</p>
          <h1 id="hero-title">El Eje Cafetero<br /> <em>desde Pereira</em></h1>
          <p className="hero-intro">
            Camina junto al río Otún, descubre el bosque andino o cambia de ritmo entre cafetales y aguas termales.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="#experiencias">Ver experiencias</a>
            <a className="button button-subtle" href="#explorar"><FiCompass aria-hidden="true" /> Explorar el mapa</a>
          </div>
          <p className="hero-note">Vitrina independiente <span aria-hidden="true">·</span> Tours operados por {agency.name}</p>
        </motion.div>
        <figure className="hero-media">
          <img src="/images/otun.jpg" alt={photos.frailes.alt} fetchPriority="high" width="960" height="1080" />
          <div className="hero-photo-meta">
            <span className="photo-tag"><FiMapPin aria-hidden="true" /> Santuario Otún Quimbaya</span>
            <figcaption>Imagen de referencia de la región</figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}

function TourCard({ tour, selected, onSelect }: { tour: Tour; selected: boolean; onSelect: () => void }) {
  const image = photos[tour.id as TourPhoto];
  return (
    <motion.article className="tour-card" initial={{ opacity: 0.78 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
      <figure className="tour-photo">
        <img src={tour.image} alt={image.alt} loading="lazy" />
        <span className="category-tag">{tour.category}</span>
        <figcaption>{image.caption}</figcaption>
      </figure>
      <div className="tour-card-body">
        <p className="tour-place"><FiMapPin aria-hidden="true" /> {tour.location}</p>
        <h3>{tour.title}</h3>
        <p className="tour-description">{tour.description}</p>
        <ul className="tour-metadata" aria-label="Duración y capacidad">
          <li><FiClock aria-hidden="true" /> {tour.durationHours} horas</li>
          <li><FiUsers aria-hidden="true" /> Hasta {tour.capacity} personas</li>
        </ul>
        <div className="tour-price">
          <span>Desde</span>
          <strong>{formatCop(rateForGroup(tour.rates, 5))} <small>COP</small></strong>
          <span>Por persona · grupos de 5 a {tour.capacity}</span>
        </div>
        <div className="tour-actions">
          <a className={selected ? 'button button-dark' : 'button button-card'} href="#explorar" onClick={onSelect}>
            Ver itinerario<span className="sr-only">: {tour.title}</span>
          </a>
          <a className="source-link" href={tour.sourceUrl} target="_blank" rel="noopener noreferrer" aria-label={`Ficha oficial: ${tour.title} (se abre en una pestaña nueva)`}><FiExternalLink aria-hidden="true" /></a>
        </div>
      </div>
    </motion.article>
  );
}

function Catalog({ selected, onSelect }: { selected: Tour; onSelect: (tour: Tour) => void }) {
  const [category, setCategory] = useState(categories[0]);
  const shown = category === categories[0] ? tours : tours.filter((tour) => tour.category === category);
  return (
    <section className="catalog shell section-space" id="experiencias" aria-labelledby="catalog-title">
      <div className="section-heading catalog-heading">
        <div>
          <p className="eyebrow"><span className="short-rule" /> Salidas desde Pereira</p>
          <h2 id="catalog-title">Tres planes, un punto de partida</h2>
        </div>
        <p>Compara los recorridos y sus tarifas publicadas. Confirma el precio final y los cupos con la agencia.</p>
      </div>
      <div className="filter-bar">
        <div className="filters" role="group" aria-label="Filtrar por tipo de experiencia">
          {categories.map((item) => (
            <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
          ))}
        </div>
        <span className="count" role="status">{shown.length} {shown.length === 1 ? 'experiencia' : 'experiencias'}</span>
      </div>
      <div className="tour-grid">
        {shown.map((tour) => <TourCard key={tour.id} tour={tour} selected={tour.id === selected.id} onSelect={() => onSelect(tour)} />)}
      </div>
    </section>
  );
}

function Quote({ tour, onSelect }: { tour: Tour; onSelect: (tour: Tour) => void }) {
  const [travelers, setTravelers] = useState(2);
  const [date, setDate] = useState('');
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Bogota' }).format();
  const dateValid = date === '' || date >= today;
  const quoteHref = dateValid ? buildQuoteUrl(tour.title, travelers, date) : undefined;
  const rate = rateForGroup(tour.rates, travelers);

  function updateDate(value: string) {
    if (!value || /^\d{4}-\d{2}-\d{2}$/.test(value)) setDate(value);
  }

  return (
    <section className="quote-section section-space" id="cotizar" aria-labelledby="quote-title">
      <div className="shell quote-grid">
        <div className="quote-intro">
          <p className="eyebrow"><span className="short-rule" /> Contacto directo</p>
          <h2 id="quote-title">Cotiza con {agency.name}</h2>
          <p>Elige el plan y el tamaño de tu grupo. Abriremos un borrador en el WhatsApp oficial de la agencia; tú decides si lo envías.</p>
          <div className="quote-contact">
            <a href={agency.contactUrl} target="_blank" rel="noopener noreferrer"><FaWhatsapp aria-hidden="true" /> {agency.displayPhone} <span className="sr-only">(contacto oficial, pestaña nueva)</span></a>
            <a href={agency.directoryUrl} target="_blank" rel="noopener noreferrer">RNT {agency.rnt} <span className="sr-only">(directorio turístico, pestaña nueva)</span><FiExternalLink aria-hidden="true" /></a>
          </div>
        </div>
        <div className="quote-panel">
          <div className="quote-fields" role="group" aria-label="Datos para cotizar">
            <div className="field field-tour">
              <label htmlFor="quote-tour">Experiencia</label>
              <select id="quote-tour" value={tour.id} onChange={(event) => {
                const next = tours.find((item) => item.id === event.target.value);
                if (next) onSelect(next);
              }}>
                {tours.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="quote-travelers">Personas</label>
              <select id="quote-travelers" value={travelers} onChange={(event) => setTravelers(Number(event.target.value))}>
                {Array.from({ length: tour.capacity }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>{count} {count === 1 ? 'persona' : 'personas'}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="quote-date">Fecha tentativa <small>(opcional)</small></label>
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
          {!dateValid && <p className="field-error" id="date-error" role="alert">Elige una fecha de hoy en adelante.</p>}
          <div className="quote-rate" aria-live="polite">
            <span>Tarifa publicada para {travelers} {travelers === 1 ? 'persona' : 'personas'}</span>
            <strong>{formatCop(rate)} <small>COP / persona</small></strong>
          </div>
          {quoteHref ? (
            <a className="button button-primary quote-submit" href={quoteHref} target="_blank" rel="noopener noreferrer"><FaWhatsapp aria-hidden="true" /> Cotizar por WhatsApp<span className="sr-only"> (se abre en una pestaña nueva)</span></a>
          ) : (
            <button type="button" className="button button-primary quote-submit" disabled><FaWhatsapp aria-hidden="true" /> Cotizar por WhatsApp</button>
          )}
          <p className="quote-disclaimer">Tarifas de referencia. La agencia confirma precio y cupos. No se realizan pagos ni reservas en esta página.</p>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-inner">
        <div className="footer-top">
          <div>
            <Brand />
            <p>Vitrina independiente. No somos {agency.name} ni representamos a la agencia.</p>
          </div>
          <div className="footer-links">
            <a href={agency.contactUrl} target="_blank" rel="noopener noreferrer">Sitio de la agencia <span className="sr-only">(pestaña nueva)</span><FiExternalLink aria-hidden="true" /></a>
            <a href="#experiencias">Ver el catálogo</a>
          </div>
        </div>
        <details className="credits">
          <summary>Fuentes y créditos fotográficos</summary>
          <p>Tarifas y recorridos consultados en las fichas de {agency.name} el <time dateTime={agency.checkedAt}>29 de noviembre de 2026</time>. Fotos de referencia; no corresponden a todas las paradas ni garantizan avistamientos.</p>
          <ul className="credits-tours">
            {tours.map((tour) => <li key={tour.id}><a href={tour.sourceUrl}>{tour.title}</a></li>)}
          </ul>
          <ul>
            {Object.entries(photos).map(([id, photo]) => <li key={id}><a href={photo.source}>{photo.caption}</a> — {photo.author}, <a href={photo.licenseUrl}>{photo.license}</a>. Encuadre adaptado en pantalla.</li>)}
          </ul>
          <p>Tipografías: <a href="/licenses/bricolage-grotesque-ofl.txt">Bricolage Grotesque</a> e <a href="/licenses/instrument-sans-ofl.txt">Instrument Sans</a>, ambas bajo SIL Open Font License.</p>
        </details>
        <p className="footer-bottom">Pereira, Colombia · Escapadas del Eje Cafetero</p>
      </div>
    </footer>
  );
}

export default function App() {
  const [tour, setTour] = useState(tours[0]);
  return (
    <MotionConfig reducedMotion="user">
      <Header />
      <main id="contenido">
        <Hero />
        <Catalog selected={tour} onSelect={setTour} />
        <RouteExplorer tour={tour} tours={tours} onSelect={setTour} />
        <Quote tour={tour} onSelect={setTour} />
      </main>
      <Footer />
    </MotionConfig>
  );
}
