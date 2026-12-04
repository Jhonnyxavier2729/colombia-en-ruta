import assert from 'node:assert/strict';
import { test } from 'node:test';
import catalog from '../src/marketCatalog.json' with { type: 'json' };
import { buildQuoteUrl, formatCop, getCardPrice, getQuotePrice, PRICE_BANDS, priceBand } from '../src/marketQuotes.mjs';

const officialPhones = {
  cattleya: '573134979071',
  parceros: '573115459809',
  territorio: '573113737459',
  sendero: '573013130648',
  'cartagena-tours': '573019719967',
  'colombia-de-lujo': '573103968381',
  'chez-boaz': '573247387957',
  'awm-johnnycay': '573337694175',
};

const publishedTiers = {
  frailes: [620000, 450000, 350000, 320000, 280000],
  pastora: [750000, 480000, 380000, 350000, 320000],
  'cafe-termales': [770000, 520000, 460000, 400000, 370000],
  'laguna-otun': [1620000, 960000, 750000, 610000],
};

test('each tour has its own operator source and opens that operator’s WhatsApp', () => {
  const operators = new Map(catalog.operators.map((operator) => [operator.id, operator]));
  assert.equal(operators.size, Object.keys(officialPhones).length);
  assert.equal(catalog.tours.length, 10);
  assert.equal(new Set(catalog.tours.map((tour) => tour.id)).size, 10);
  for (const tour of catalog.tours) {
    const operator = operators.get(tour.operatorId);
    assert.ok(operator);
    assert.equal(operator.phone, officialPhones[tour.operatorId]);
    assert.equal(new URL(operator.contactSourceUrl).protocol, 'https:');
    assert.equal(new URL(tour.sourceUrl).protocol, 'https:');
    assert.match(tour.mapQuery, /Colombia/);
    const map = new URL(tour.mapEmbedUrl);
    assert.equal(map.origin, 'https://www.google.com');
    assert.equal(map.pathname, '/maps/embed');
    assert.ok(map.searchParams.has('pb'));
    assert.ok(['2026-11-29', '2026-12-04'].includes(tour.checkedAt));
    const url = new URL(buildQuoteUrl(operator, tour.title, 2, '2026-12-14'));
    assert.equal(url.origin, 'https://wa.me');
    assert.equal(url.pathname, '/' + officialPhones[tour.operatorId]);
    assert.equal(
      url.searchParams.get('text'),
      `Hola, ${operator.name}. Quisiera cotizar «${tour.title}» para 2 personas. La fecha tentativa es el 2026-12-14. ¿Podrían confirmarme la disponibilidad y la tarifa?`,
    );
  }
});

test('the published group tiers are used only within each tour’s capacity', () => {
  for (const [id, rates] of Object.entries(publishedTiers)) {
    const { price, capacity } = catalog.tours.find((tour) => tour.id === id);
    assert.equal(capacity, id === 'laguna-otun' ? 12 : 10);
    assert.deepEqual(price.rates, rates);
    assert.deepEqual(getCardPrice(price), {
      kind: 'from', amount: rates.at(-1), minGroup: rates.length, surcharge: null,
    });
    for (let travelers = 1; travelers <= capacity; travelers++) {
      assert.deepEqual(getQuotePrice(price, travelers, capacity), {
        kind: 'exact', amount: rates[Math.min(travelers, rates.length) - 1], minGroup: null, surcharge: null,
      });
    }
    if (capacity < 12) assert.equal(getQuotePrice(price, capacity + 1, capacity).kind, 'ask');
  }
  assert.match(formatCop(610000), /610\.000/);
});

test('request-only prices and starting rate restrictions do not imply a final rate', () => {
  const parceros = catalog.tours.find((tour) => tour.operatorId === 'parceros');
  const territorio = catalog.tours.find((tour) => tour.operatorId === 'territorio');
  assert.deepEqual(getCardPrice(parceros.price), { kind: 'ask', amount: null, minGroup: null, surcharge: null });
  assert.deepEqual(getQuotePrice(parceros.price, 5), getCardPrice(parceros.price));
  assert.deepEqual(getCardPrice(territorio.price), { kind: 'from', amount: 439000, minGroup: 4, surcharge: 49000 });
  assert.deepEqual(getQuotePrice(territorio.price, 3), { kind: 'ask', amount: null, minGroup: 4, surcharge: null });
  assert.deepEqual(getQuotePrice(territorio.price, 4), getCardPrice(territorio.price));
  assert.equal(parceros.capacity, undefined);
  assert.equal(territorio.capacity, undefined);
});

test('invalid operator, group, date and price inputs fail closed', () => {
  const valid = catalog.operators[0];
  for (const operator of [undefined, {}, { ...valid, phone: '123' }, { ...valid, phone: valid.phone + '?a=b' }, { ...valid, name: ' ' }]) {
    assert.throws(() => buildQuoteUrl(operator, 'Cascada Los Frailes', 2), TypeError);
  }
  for (const travelers of [0, 13, 1.5, NaN, '2']) {
    assert.throws(() => getQuotePrice({ kind: 'ask' }, travelers), RangeError);
    assert.throws(() => buildQuoteUrl(valid, 'Cascada Los Frailes', travelers), RangeError);
  }
  for (const date of ['2026-02-29', '2026-13-01', '2026-12-00', '12/14/2026', null]) {
    assert.throws(() => buildQuoteUrl(valid, 'Cascada Los Frailes', 1, date), RangeError);
  }
  assert.throws(() => getCardPrice({ kind: 'tiers', rates: Array(4) }), RangeError);
  assert.throws(() => getCardPrice({ kind: 'from', amount: -1, minGroup: 4 }), RangeError);
  assert.throws(() => getCardPrice({ kind: 'other' }), TypeError);
  const draft = new URL(buildQuoteUrl(valid, 'Cascada Los Frailes', 1)).searchParams.get('text');
  assert.match(draft, /para 1 persona\./);
  assert.doesNotMatch(draft, /fecha|COP|280\.000/);
});

test('starting rates without a group minimum stay "from" prices for every group size', () => {
  const published = { 'rosario-4-islas': 180000, 'guatape-penol': 135000, 'playa-cristal': 160000, 'johnny-cay-acuario': 85000 };
  for (const [id, amount] of Object.entries(published)) {
    const { price } = catalog.tours.find((tour) => tour.id === id);
    const card = { kind: 'from', amount, minGroup: null, surcharge: null };
    assert.deepEqual(getCardPrice(price), card);
    for (const travelers of [1, 6, 12]) assert.deepEqual(getQuotePrice(price, travelers), card);
  }
  assert.throws(() => getCardPrice({ kind: 'from', amount: 1000, minGroup: 0 }), RangeError);
});

test('price bands sort every tour by its lowest published rate per person', () => {
  assert.equal(priceBand({ kind: 'from', amount: 200000 }), 'low');
  assert.equal(priceBand({ kind: 'from', amount: 200001 }), 'mid');
  assert.equal(priceBand({ kind: 'from', amount: 400000 }), 'mid');
  assert.equal(priceBand({ kind: 'from', amount: 400001 }), 'high');
  assert.equal(priceBand({ kind: 'ask' }), 'ask');
  const ids = new Set([...PRICE_BANDS.map((band) => band.id), 'ask']);
  for (const tour of catalog.tours) assert.ok(ids.has(priceBand(tour.price)), tour.id);
});
