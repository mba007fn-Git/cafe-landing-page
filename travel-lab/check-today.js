#!/usr/bin/env node
/* Checks travel-lab/today.json before it is published: same rules as the page, and nothing but plain values. */
const fs = require('fs'), path = require('path'), { MONEY, CITY } = require('./today.js');
const raw = fs.readFileSync(process.argv[2] || path.join(__dirname, 'today.json'), 'utf8'), bad = [], say = x => bad.push(x);
const KIND = ['sun', 'sunn', 'fair', 'fairn', 'part', 'partn', 'cloud', 'fog', 'rain', 'sleet', 'snow', 'storm'];
const day = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && !isNaN(Date.parse(x)), deg = x => Number.isInteger(x) && x >= -70 && x <= 60;
const only = (o, keys, where) => { for (const k of Object.keys(o || {})) if (!keys.includes(k)) say(where + ': unexpected ' + k); };
let d; try { d = JSON.parse(raw); } catch { console.log('not JSON'); process.exit(1); }
if (raw.length > 20000) say('too long');
only(d, ['v', 'made', 'fx', 'wx'], 'file'); if (d.v !== 1) say('v'); if (!(Math.abs(Date.now() - Date.parse(d.made)) < 864e5)) say('made ' + d.made);
only(d.fx, ['date', 'rates'], 'fx'); if (!day(d.fx?.date)) say('fx date'); only(d.fx?.rates, Object.keys(MONEY), 'rates');
for (const k in MONEY) { const r = d.fx?.rates?.[k]; if (!(typeof r === 'number' && r > MONEY[k] / 5 && r < MONEY[k] * 5)) say(k + ' ' + r); }
only(d.wx, Object.keys(CITY), 'wx');
for (const k in CITY) {
  const c = d.wx?.[k]; if (!c) { say(k + ' missing'); continue; }
  only(c, ['from', 'h', 'days'], k); if (isNaN(Date.parse(c.from))) say(k + ' from');
  if (!(c.h?.length >= 24 && c.h.every(x => x.length === 2 && deg(x[0]) && KIND.includes(x[1])))) say(k + ' hours');
  if (!(c.days?.length === 3 && c.days.every((x, i) => { only(x, ['d', 'hi', 'lo', 'k', 'mm'], k); return day(x.d) && (!i || Date.parse(x.d) - Date.parse(c.days[i - 1].d) === 864e5) && deg(x.hi) && deg(x.lo) && x.hi >= x.lo && KIND.includes(x.k) && typeof x.mm === 'number' && x.mm >= 0 && x.mm < 2000; }))) say(k + ' days');
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
console.log('ok', d.fx.date, Object.keys(d.wx).length, 'cities');
