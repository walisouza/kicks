const minute = 60_000;
export const automaticOfferIntervalMinutes = 30;
export const automaticSlotGraceMinutes = 4;
const interval = automaticOfferIntervalMinutes * minute;
export const offerWindowStartHour = 9;
export const offerWindowEndHour = 23;
const openingMinute = offerWindowStartHour * 60;
const closingMinute = offerWindowEndHour * 60;
const localTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

function minutesSinceMidnight(now) {
  if (!Number.isFinite(now)) return NaN;
  const [hour, minutes] = localTime.format(now).split(':').map(Number);
  return hour * 60 + minutes;
}

export function isOfferWindowOpen(now = Date.now()) {
  const localMinute = minutesSinceMidnight(now);
  return localMinute >= openingMinute && localMinute < closingMinute;
}

export function automaticOffersEnabled() {
  return process.env.KICKS_AUTO_OFFERS === 'true';
}

export function currentSlot(startedAt, now = Date.now(), lastSentAt = null) {
  if (!isOfferWindowOpen(now)) return null;
  const lastSent = Date.parse(lastSentAt);
  if (now - lastSent < interval) return null;
  const started = Date.parse(startedAt);
  const opening = Math.floor(now / minute) * minute - (minutesSinceMidnight(now) - openingMinute) * minute;
  const lastSentMinute = Number.isFinite(lastSent) ? Math.floor(lastSent / minute) * minute : -Infinity;
  const start = Math.max(opening - interval, started, lastSentMinute);
  const elapsed = now - start;
  if (!(elapsed >= interval)) return null;

  const offset = Math.floor(elapsed / interval) * interval;
  if (elapsed - offset >= automaticSlotGraceMinutes * minute) return null;
  return new Date(start + offset).toISOString();
}
