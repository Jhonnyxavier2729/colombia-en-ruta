import assert from 'node:assert/strict';
import { test } from 'node:test';
import catalog from '../src/catalog.json' with { type: 'json' };
import { buildQuoteUrl, formatCop, rateForGroup } from '../src/quotes.mjs';

const expectedRates = {
  frailes: [620000, 450000, 350000, 320000, 280000],
  pastora: [750000, 480000, 380000, 350000, 320000],
  'cafe-termales': [770000, 520000, 460000, 400000, 370000],
};

test('the three sourced tours match the published group tiers in COP', () => {
  assert.equal(catalog.tours.length, Object.keys(expectedRates).length);
  for (const tour of catalog.tours) {
    assert.equal(tour.durationHours, 7);
    assert.equal(tour.capacity, 10);
    assert.match(tour.sourceUrl, /^https:\/\/www\.cattleyaser\.com\.co\/actividades\//);
    assert.deepEqual(tour.rates, expectedRates[tour.id]);
    for (let travelers = 1; travelers <= 10; travelers++) {
      assert.equal(rateForGroup(tour.rates, travelers), expectedRates[tour.id][Math.min(travelers, 5) - 1]);
    }
  }
  assert.match(formatCop(280000), /280\.000/);
});

test('WhatsApp opens only the official number with the selected tour, group and date', () => {
  assert.equal(
    buildQuoteUrl('Café y termales', 3, '2026-12-14'),
    'https://wa.me/573134979071?text=Hola%2C+Cattleya+SER.+Quisiera+cotizar+%C2%ABCaf%C3%A9+y+termales%C2%BB+para+3+personas.+La+fecha+tentativa+es+el+2026-12-14.+%C2%BFPodr%C3%ADan+confirmarme+la+disponibilidad+y+la+tarifa%3F',
  );
  const draftWithoutDate = new URL(buildQuoteUrl('Cascada Los Frailes', 1)).searchParams.get('text');
  assert.match(draftWithoutDate, /para 1 persona\./);
  assert.doesNotMatch(draftWithoutDate, /fecha|COP|280\.000/);
});

test('rejects invalid groups, rates, titles and dates', () => {
  for (const travelers of [0, 11, 1.5, NaN, '2']) {
    assert.throws(() => rateForGroup(expectedRates.frailes, travelers), RangeError);
    assert.throws(() => buildQuoteUrl('Tour La Pastora', travelers), RangeError);
  }
  assert.throws(() => rateForGroup([100], 1), RangeError);
  assert.throws(() => rateForGroup(null, 1), RangeError);
  assert.throws(() => rateForGroup(Array(5), 1), RangeError);
  assert.throws(() => rateForGroup([1, 2, 3, 4, -1], 1), RangeError);
  assert.throws(() => buildQuoteUrl('   ', 1), TypeError);
  for (const date of ['2026-02-29', '2026-13-01', '2026-12-00', '12/14/2026', '2026-12-14T00:00:00Z', null]) {
    assert.throws(() => buildQuoteUrl('Tour La Pastora', 1, date), RangeError);
  }
  assert.match(buildQuoteUrl('Tour La Pastora', 1, '2028-02-29'), /2028-02-29/);
});
