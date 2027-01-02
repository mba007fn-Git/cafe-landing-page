#!/usr/bin/env node
/* Writes travel-lab/today.json: one day's reference rates and the weather in ten capitals.
   Run by .github/workflows/travel-today.yml, so that readers' devices never contact the two sources.
   Rates: Banca d'Italia, read through frankfurter.dev. Weather: MET Norway (CC BY 4.0), shortened here. */
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || path.join(__dirname, 'today.json');
const repo = process.env.GITHUB_REPOSITORY, UA = repo ? `travel-lab-today/1.0 https://github.com/${repo}` : 'travel-weather-check/0.1';
/* rough size of each rate to one euro; anything more than five times off is a fault, not news */
const MONEY = { USD: 1.06, KRW: 1406, CNY: 7.06, JPY: 172, GBP: 0.83, VND: 27503, THB: 36, MMK: 2223, MYR: 4.42 };
const CITY = {
  seoul: [37.566, 126.978, 'Asia/Seoul'], beijing: [39.904, 116.407, 'Asia/Shanghai'], tokyo: [35.69, 139.692, 'Asia/Tokyo'],
  washington: [38.895, -77.036, 'America/New_York'], london: [51.507, -0.128, 'Europe/London'], madrid: [40.417, -3.703, 'Europe/Madrid'],
  hanoi: [21.028, 105.854, 'Asia/Ho_Chi_Minh'], bangkok: [13.756, 100.502, 'Asia/Bangkok'], naypyidaw: [19.763, 96.079, 'Asia/Yangon'], kualalumpur: [3.139, 101.687, 'Asia/Kuala_Lumpur']
};
const wait = ms => new Promise(r => setTimeout(r, ms));
async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  if (r.status === 203) console.log('warning: this product is being retired:', url.split('?')[0]);
  if (!r.ok) throw Error(`${r.status} from ${new URL(url).host}`);
  return r.json();
}
/* MET Norway symbol -> our nine pictures; n = night */
function kind(s) {
  const n = /_night$/.test(s) ? 'n' : '';
  if (/thunder/.test(s)) return 'storm';
  if (/sleet/.test(s)) return 'sleet';
  if (/snow/.test(s)) return 'snow';
  if (/rain/.test(s)) return 'rain';
  const k = { clearsky: 'sun', fair: 'fair', partlycloudy: 'part' }[s.split('_')[0]];
  if (k) return k + n;
  if (s === 'cloudy' || s === 'fog') return s === 'fog' ? 'fog' : 'cloud';
  throw Error('unknown symbol ' + s);
}
const local = (ms, tz) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(ms).map(x => [x.type, x.value])); return [`${p.year}-${p.month}-${p.day}`, +p.hour]; };
function city(j, tz, now = Date.now()) {
  const S = j.properties.timeseries.map(x => ({ ms: Date.parse(x.time), d: x.data })), hour = Math.floor(now / 36e5) * 36e5;
  /* the next 30 hours, one by one */
  const h = []; for (let t = hour; h.length < 30; t += 36e5) {
    const x = S.find(y => y.ms === t), c = x && (x.d.next_1_hours || x.d.next_6_hours); if (!c) break;
    h.push([Math.round(x.d.instant.details.air_temperature), kind(c.summary.symbol_code)]);
  }
  if (h.length < 24) throw Error('only ' + h.length + ' hours');
  /* whole local days after today */
  const today = local(now, tz)[0], days = {};
  S.forEach(x => {
    const [d, hr] = local(x.ms, tz); if (d <= today) return;
    const o = days[d] ||= { t: [], mm: 0, at: [] }, n6 = x.d.next_6_hours?.details, one = x.d.next_1_hours;
    o.t.push(x.d.instant.details.air_temperature);
    if (n6 && hr + 6 <= 24 && n6.air_temperature_max !== undefined) o.t.push(n6.air_temperature_max, n6.air_temperature_min);
    o.mm += (one ? one.details.precipitation_amount : n6?.precipitation_amount) || 0;
    if (x.d.next_12_hours) o.at.push([Math.abs(hr - 8), x.d.next_12_hours.summary.symbol_code]);
  });
  const list = Object.keys(days).sort().slice(0, 3).map(d => {
    const o = days[d]; if (!o.at.length) throw Error('no symbol for ' + d);
    return { d, hi: Math.round(Math.max(...o.t)), lo: Math.round(Math.min(...o.t)), k: kind(o.at.sort((a, b) => a[0] - b[0])[0][1].replace('_night', '_day')), mm: Math.round(o.mm * 10) / 10 };
  });
  if (list.length < 3) throw Error('only ' + list.length + ' days');
  return { from: new Date(hour).toISOString(), h, days: list };
}
async function main() {
  let old = {}; try { old = JSON.parse(fs.readFileSync(OUT, 'utf8')); } catch { }
  const out = { v: 1, made: new Date().toISOString().slice(0, 19) + 'Z', fx: old.fx || null, wx: { ...(old.wx || {}) } }; let good = 0;
  try {
    const r = await get(`https://api.frankfurter.dev/v2/rates?base=EUR&quotes=${Object.keys(MONEY)}&providers=BDI`), rates = {};
    for (const x of r) if (x.base === 'EUR' && Object.hasOwn(MONEY, x.quote)) rates[x.quote] = x.rate;
    const dates = [...new Set(r.map(x => x.date))];
    if (dates.length !== 1 || !/^\d{4}-\d\d-\d\d$/.test(dates[0])) throw Error('dates ' + dates);
    for (const k in MONEY) { if (!(rates[k] > MONEY[k] / 5 && rates[k] < MONEY[k] * 5)) throw Error(`${k} ${rates[k]}`); const o = old.fx?.rates?.[k]; if (o && Math.abs(rates[k] / o - 1) > .1) console.log('large move', k, o, rates[k]); }
    if (!old.fx || dates[0] >= old.fx.date) out.fx = { date: dates[0], rates }; good++;
  } catch (e) { console.log('rates kept from before:', e.message); }
  for (const k in CITY) {
    const [la, lo, tz] = CITY[k];
    try { out.wx[k] = city(await get(`https://api.met.no/weatherapi/locationforecast/2.0/complete?lat=${la}&lon=${lo}`), tz); good++; }
    catch (e) { console.log(k, 'kept from before:', e.message); }
    await wait(700);
  }
  if (!good) { console.log('nothing could be read'); process.exit(1); }
  fs.writeFileSync(OUT, JSON.stringify(out) + '\n'); console.log('written', good, 'of', Object.keys(CITY).length + 1, 'parts');
}
if (require.main === module) main(); else module.exports = { city, kind, MONEY, CITY };
