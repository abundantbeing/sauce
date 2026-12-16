export const ORIGINS = [
  {
    key: 'ermera', country: 'Timor-Leste', pt: 'Timor-Leste', farm: 'Ermera Lau cooperative', farmPt: 'Cooperativa Ermera Lau',
    region: 'Ermera', altitude: 1560, process: 'washed', processPt: 'lavado',
    notes: ['cane sugar', 'cedar', 'orange peel'], notesPt: 'açúcar de cana, cedro, casca de laranja',
    roasted: '2026-11-24', price: 13.5, level: 2,
    curve: { charge: 202, tp: [1.1, 94], yellow: 4.4, fc: [8.4, 197], drop: [10.8, 207] },
    paper: { bg: '#89C4E3', bg2: '#9FD1EC', bg3: '#B4DDF3', floor: '#73B1D1', ink: '#081D28', ink2: '#19313D', ink3: '#26414F', soft: '#4E8FAF', accent: '#033D55', accentInk: '#862410', onAccent: '#EBF7FF' },
    tin: '#13719D',
  },
  {
    key: 'hora-lume', country: 'Ethiopia', pt: 'Etiópia', farm: 'Hora Lume cooperative', farmPt: 'Cooperativa Hora Lume',
    region: 'Guji', altitude: 2140, process: 'washed', processPt: 'lavado',
    notes: ['jasmine', 'white peach', 'black tea'], notesPt: 'jasmim, pêssego branco, chá preto',
    roasted: '2026-11-24', price: 15.5, level: 1,
    curve: { charge: 200, tp: [1.15, 92], yellow: 4.6, fc: [8.6, 196], drop: [10.4, 204] },
    paper: { bg: '#EBC277', bg2: '#F5D293', bg3: '#FDE1AD', floor: '#D9AF5F', ink: '#251801', ink2: '#3B2B0A', ink3: '#4C3A16', soft: '#B78C34', accent: '#493402', accentInk: '#1E3F9A', onAccent: '#FCF4E6' },
    tin: '#C68102',
  },
  {
    key: 'golondrina', country: 'Colombia', pt: 'Colômbia', farm: 'Finca La Golondrina', farmPt: 'Finca La Golondrina',
    region: 'Huila', altitude: 1780, process: 'honey', processPt: 'honey',
    notes: ['panela', 'red apple', 'cocoa nib'], notesPt: 'panela, maçã vermelha, nibs de cacau',
    roasted: '2026-11-27', price: 14, level: 2,
    curve: { charge: 204, tp: [1.1, 95], yellow: 4.3, fc: [8.3, 197], drop: [10.9, 208] },
    paper: { bg: '#ED9B82', bg2: '#F4AD97', bg3: '#F9BEAB', floor: '#DB876D', ink: '#2D1209', ink2: '#44241A', ink3: '#573226', soft: '#B8644A', accent: '#5B1600', accentInk: '#0C4352', onAccent: '#FFF2EE' },
    tin: '#D15227',
  },
  {
    key: 'tres-pombas', country: 'Brazil', pt: 'Brasil', farm: 'Sítio Três Pombas', farmPt: 'Sítio Três Pombas',
    region: 'Mantiqueira de Minas', altitude: 1250, process: 'natural', processPt: 'natural',
    notes: ['hazelnut', 'milk chocolate', 'dried fig'], notesPt: 'avelã, chocolate de leite, figo seco',
    roasted: '2026-11-24', price: 12.5, level: 3,
    curve: { charge: 206, tp: [1.05, 97], yellow: 4.1, fc: [8.0, 198], drop: [11.4, 213] },
    paper: { bg: '#B8C687', bg2: '#C7D39E', bg3: '#D5DFB3', floor: '#A5B371', ink: '#191D07', ink2: '#2C3117', ink3: '#3B4124', soft: '#84914D', accent: '#353D03', accentInk: '#8A1D2C', onAccent: '#F4F7E8' },
    tin: '#6B7F09',
  },
  {
    key: 'mukami', country: 'Kenya', pt: 'Quénia', farm: 'Mukami Hill factory', farmPt: 'Fábrica Mukami Hill',
    region: 'Nyeri', altitude: 1820, process: 'washed', processPt: 'lavado',
    notes: ['blackcurrant', 'pink grapefruit', 'tomato leaf'], notesPt: 'cassis, toranja rosa, folha de tomate',
    roasted: '2026-11-27', price: 17, level: 1,
    curve: { charge: 200, tp: [1.2, 91], yellow: 4.7, fc: [8.8, 195], drop: [10.5, 203] },
    paper: { bg: '#E39DB7', bg2: '#EAAFC4', bg3: '#F0C0D1', floor: '#D089A3', ink: '#28131C', ink2: '#3E2530', ink3: '#503340', soft: '#AA6782', accent: '#591239', accentInk: '#174A2E', onAccent: '#FFF1F6' },
    tin: '#B23C69',
  },
];
export const HOURS = [
  null,
  null,
  [9 * 60, 18 * 60],
  [9 * 60, 18 * 60],
  [9 * 60, 18 * 60],
  [9 * 60, 18 * 60],
  [10 * 60, 19 * 60],
];
HOURS[0] = [10 * 60, 14 * 60];
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const FLIGHTS = [11 * 60, 15 * 60];
export const ROAST_DAYS = [2, 5];
export function beanTemp(c, t) {
  const [tpT, tpC] = c.tp, [dT, dC] = c.drop;
  if (t <= tpT) { const u = t / tpT; const e = 1 - Math.pow(1 - u, 2.2); return c.charge - (c.charge - tpC) * e; }
  const k = 0.2, u = Math.min(t, dT) - tpT, span = dT - tpT;
  return tpC + (dC - tpC) * (1 - Math.exp(-k * u)) / (1 - Math.exp(-k * span));
}
export function rateOfRise(c, t) { return (beanTemp(c, t + 0.05) - beanTemp(c, t - 0.05)) / 0.1; }

export function stageAt(c, t) {
  const bt = beanTemp(c, t);
  if (t < c.tp[0]) return 'Charge: the drum pulls the heat out of the green beans';
  if (bt < 150) return 'Drying: water leaves the bean';
  if (t < c.fc[0]) return 'Browning: sugars and amino acids turn to colour and aroma';
  if (t < c.drop[0] - 0.02) return 'First crack: the beans pop and open';
  return 'Drop: out of the drum and onto the cooling tray';
}
export function beanColour(bt) {
  const stops = [[90, [124, 140, 84]], [140, [168, 160, 98]], [160, [196, 170, 102]], [180, [170, 116, 64]], [195, [124, 76, 42]], [205, [96, 58, 34]], [215, [74, 44, 28]]];
  if (bt <= stops[0][0]) return `rgb(${stops[0][1].join(',')})`;
  for (let i = 1; i < stops.length; i++) {
    if (bt <= stops[i][0]) {
      const [a, ca] = stops[i - 1], [b, cb] = stops[i], u = (bt - a) / (b - a);
      return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * u)).join(',')})`;
    }
  }
  return `rgb(${stops[stops.length - 1][1].join(',')})`;
}

export const euro = v => '€' + v.toFixed(2).replace('.', ',');
export function lisbonNow(d = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Lisbon', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' })
    .formatToParts(d).map(p => [p.type, p.value]));
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { day, minutes: +parts.hour * 60 + +parts.minute, date: `${parts.year}-${parts.month}-${parts.day}` };
}

export const hhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
