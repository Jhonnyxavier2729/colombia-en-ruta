import assert from 'node:assert/strict';
import { test } from 'node:test';
import catalog from '../src/marketCatalog.json' with { type: 'json' };
import shape from '../src/data/colombiaShape.json' with { type: 'json' };
import uiEs from '../src/i18n/ui.es.json' with { type: 'json' };
import uiEn from '../src/i18n/ui.en.json' with { type: 'json' };
import uiPt from '../src/i18n/ui.pt.json' with { type: 'json' };
import contentEn from '../src/i18n/content.en.json' with { type: 'json' };
import contentPt from '../src/i18n/content.pt.json' with { type: 'json' };

const inColombia = ({ lat, lon }) => lat > -4.5 && lat < 13.5 && lon > -82 && lon < -66.5;

test('every tour belongs to a region with coordinates inside Colombia', () => {
  const regionIds = new Set(catalog.regions.map((region) => region.id));
  for (const region of catalog.regions) {
    assert.ok(inColombia(region), region.id);
    assert.ok(catalog.tours.some((tour) => tour.regionId === region.id), 'Region without tours: ' + region.id);
    assert.ok(catalog.tours.some((tour) => tour.image === region.image), 'Region photo is not a catalog photo: ' + region.id);
  }
  for (const tour of catalog.tours) assert.ok(regionIds.has(tour.regionId), tour.id);
});

test('the map outline is a closed, simplified Colombia ring', () => {
  assert.ok(shape.rings.length >= 1);
  const [ring] = shape.rings;
  assert.ok(ring.length > 200 && ring.length < 2000);
  for (const [lon, lat] of ring) assert.ok(inColombia({ lon, lat }));
});

test('every UI string exists in Spanish, English and Portuguese', () => {
  const keys = Object.keys(uiEs).sort();
  for (const [lang, ui] of Object.entries({ en: uiEn, pt: uiPt })) {
    assert.deepEqual(Object.keys(ui).sort(), keys, lang);
    for (const key of keys) {
      if (key === 'quote.draftLanguage') continue; // empty on purpose in Spanish
      assert.ok(ui[key].trim(), `${lang}: ${key}`);
      const vars = (text) => (text.match(/\{\w+\}/g) ?? []).sort();
      assert.deepEqual(vars(ui[key]), vars(uiEs[key]), `${lang}: placeholders in ${key}`);
    }
  }
});

test('every tour, region, category and photo is translated', () => {
  for (const [lang, content] of Object.entries({ en: contentEn, pt: contentPt })) {
    for (const tour of catalog.tours) {
      const text = content.tours[tour.id];
      assert.ok(text?.title && text.location && text.description && text.duration, `${lang}: ${tour.id}`);
      if (tour.priceNote) assert.ok(text.priceNote, `${lang}: priceNote ${tour.id}`);
      if (text.stops) assert.equal(text.stops.length, tour.stops.length, `${lang}: stops ${tour.id}`);
      assert.ok(content.categories[tour.category], `${lang}: ${tour.category}`);
      assert.ok(content.photos[tour.id]?.caption && content.photos[tour.id]?.alt, `${lang}: photo ${tour.id}`);
    }
    for (const region of catalog.regions) assert.ok(content.regions[region.id]?.name && content.regions[region.id]?.blurb, `${lang}: ${region.id}`);
  }
});

test('every tour has a sourced Google Maps rating for its destination', () => {
  for (const tour of catalog.tours) {
    const { rating } = tour;
    assert.ok(rating, `${tour.id} has a rating`);
    assert.equal(rating.source, 'Google Maps');
    assert.ok(rating.value >= 1 && rating.value <= 5 && Number.isInteger(rating.value * 10), `${tour.id} rating value`);
    assert.ok(Number.isInteger(rating.count) && rating.count > 0, `${tour.id} review count`);
    assert.match(rating.url, /^https:\/\/www\.google\.com\/maps\//);
    assert.ok(rating.place.length > 2, `${tour.id} place name`);
    assert.match(rating.checkedAt, /^\d{4}-\d{2}-\d{2}$/);
  }
});
