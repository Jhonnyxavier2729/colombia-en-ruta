const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/**
 * A "from" price may omit minGroup when the operator publishes a starting rate with no group minimum.
 * @typedef {{ kind: string, rates?: readonly number[], amount?: number, minGroup?: number, surcharge?: number }} ListedPrice
 * @typedef {{ kind: 'from' | 'exact' | 'ask', amount: number | null, minGroup: number | null, surcharge: number | null }} PriceQuote
 */

/** @param {number} travelers */
function validateGroup(travelers) {
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 12) {
    throw new RangeError('Expected a group of 1 to 12 travelers.');
  }
}

/** @param {string} date */
function validateDate(date) {
  if (date === '') return;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')) {
    throw new RangeError('Expected a date in YYYY-MM-DD format.');
  }
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new RangeError('Expected a valid calendar date.');
  }
}

/** @param {ListedPrice} price @returns {readonly number[]} */
function publishedTiers(price) {
  const rates = price.rates;
  if (!Array.isArray(rates) || rates.length < 1 || rates.length > 12 ||
      Array.from(rates).some((rate) => !Number.isInteger(rate) || rate <= 0)) {
    throw new RangeError('Expected positive COP price tiers.');
  }
  return rates;
}

/** @param {number | null} [minGroup] @returns {PriceQuote} */
function consultationPrice(minGroup = null) {
  return { kind: 'ask', amount: null, minGroup, surcharge: null };
}

/** @param {ListedPrice} price @returns {PriceQuote} */
export function getCardPrice(price) {
  if (price.kind === 'tiers') {
    const rates = publishedTiers(price);
    return { kind: 'from', amount: rates[rates.length - 1], minGroup: rates.length, surcharge: null };
  }
  if (price.kind === 'ask') return consultationPrice();
  if (price.kind !== 'from') throw new TypeError('Unknown published price type.');

  const { amount, minGroup = null, surcharge = null } = price;
  if (typeof amount !== 'number' || !Number.isInteger(amount) || amount <= 0 ||
      (minGroup !== null && (typeof minGroup !== 'number' || !Number.isInteger(minGroup) || minGroup < 1 || minGroup > 12)) ||
      (surcharge !== null && (!Number.isInteger(surcharge) || surcharge <= 0))) {
    throw new RangeError('Expected a valid starting rate, group minimum, and optional surcharge.');
  }
  return { kind: 'from', amount, minGroup, surcharge };
}

/**
 * Price filter bands, by the lowest published rate per person (COP).
 * `max` is inclusive; tours without a published rate fall in 'ask'.
 */
export const PRICE_BANDS = /** @type {const} */ ([
  { id: 'low', min: 0, max: 200000 },
  { id: 'mid', min: 200001, max: 400000 },
  { id: 'high', min: 400001, max: Infinity },
]);

/** @param {ListedPrice} price @returns {'low' | 'mid' | 'high' | 'ask'} */
export function priceBand(price) {
  const { amount } = getCardPrice(price);
  if (amount === null) return 'ask';
  return PRICE_BANDS.find((band) => amount >= band.min && amount <= band.max)?.id ?? 'high';
}

/** @param {ListedPrice} price @param {number} travelers @param {number} [capacity] @returns {PriceQuote} */
export function getQuotePrice(price, travelers, capacity) {
  validateGroup(travelers);
  const published = getCardPrice(price);
  if (capacity !== undefined) {
    validateGroup(capacity);
    if (travelers > capacity) return consultationPrice();
  }
  if (price.kind === 'tiers') {
    const rates = publishedTiers(price);
    return { kind: 'exact', amount: rates[Math.min(travelers, rates.length) - 1], minGroup: null, surcharge: null };
  }
  if (published.minGroup !== null && travelers < published.minGroup) return consultationPrice(published.minGroup);
  return published;
}

/** @param {number} amount */
export function formatCop(amount) {
  return cop.format(amount);
}

/**
 * Builds a draft only. The visitor chooses whether to send it.
 * @param {{ name: string, phone: string }} operator
 * @param {string} tourTitle
 * @param {number} travelers
 * @param {string} [date]
 */
export function buildQuoteUrl(operator, tourTitle, travelers, date = '') {
  if (!operator || typeof operator.name !== 'string' || !operator.name.trim() ||
      typeof operator.phone !== 'string' || !/^573\d{9}$/.test(operator.phone)) {
    throw new TypeError('Expected an operator with a valid Colombian mobile number.');
  }
  if (typeof tourTitle !== 'string' || !tourTitle.trim()) {
    throw new TypeError('Expected a tour title.');
  }
  validateGroup(travelers);
  validateDate(date);
  const group = travelers === 1 ? '1 persona' : `${travelers} personas`;
  const message = [
    `Hola, ${operator.name.trim()}. Quisiera cotizar «${tourTitle.trim()}» para ${group}.`,
    date ? `La fecha tentativa es el ${date}.` : '',
    '¿Podrían confirmarme la disponibilidad y la tarifa?',
  ].filter(Boolean).join(' ');

  const url = new URL(`https://wa.me/${operator.phone}`);
  url.search = new URLSearchParams({ text: message }).toString();
  return url.href;
}
