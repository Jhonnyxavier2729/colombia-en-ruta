import catalog from './catalog.json' with { type: 'json' };

const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
});

/** @param {number} travelers */
function validateGroup(travelers) {
  if (!Number.isInteger(travelers) || travelers < 1 || travelers > 10) {
    throw new RangeError('Expected a group of 1 to 10 travelers.');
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

/**
 * Returns the published per-person rate, with the last tier used for groups of 5–10.
 * @param {readonly number[]} rates
 * @param {number} travelers
 */
export function rateForGroup(rates, travelers) {
  validateGroup(travelers);
  if (!Array.isArray(rates) || rates.length !== 5 || Array.from(rates).some((rate) => !Number.isInteger(rate) || rate <= 0)) {
    throw new RangeError('Expected five positive COP price tiers.');
  }
  return rates[Math.min(travelers, 5) - 1];
}

/** @param {number} amount */
export function formatCop(amount) {
  return cop.format(amount);
}

/**
 * Builds a draft only. WhatsApp requires the visitor to send the message.
 * @param {string} tourTitle
 * @param {number} travelers
 * @param {string} [date]
 */
export function buildQuoteUrl(tourTitle, travelers, date = '') {
  if (typeof tourTitle !== 'string' || !tourTitle.trim()) {
    throw new TypeError('Expected a tour title.');
  }
  validateGroup(travelers);
  validateDate(date);
  const group = travelers === 1 ? '1 persona' : `${travelers} personas`;
  const message = [
    `Hola, ${catalog.agency.name}. Quisiera cotizar «${tourTitle.trim()}» para ${group}.`,
    date ? `La fecha tentativa es el ${date}.` : '',
    '¿Podrían confirmarme la disponibilidad y la tarifa?',
  ].filter(Boolean).join(' ');

  const url = new URL(`https://wa.me/${catalog.agency.phone}`);
  url.search = new URLSearchParams({ text: message }).toString();
  return url.href;
}
