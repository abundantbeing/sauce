const lapsFor = (elite) => ({ fixed: Math.round(elite * 0.4), amateur: Math.round(elite * 0.53), women: Math.round(elite * 0.67), elite });
const clock = (m) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

function schedule(lights) {
  const elite = mins(lights);
  const women = elite - 85, amateur = women - 55, fixed = amateur - 45;
  return { barriers: clock(fixed - 30), fixed: clock(fixed), amateur: clock(amateur), women: clock(women), elite: lights };
}

export const ROUNDS = [
  {
    id: 'round-1', date: 'Fri 4 June', short: '4 Jun', long: 'Friday 4 June 2027', iso: '2027-06-04T22:05:00+02:00',
    place: 'Kop van Zuid', street: 'Wilhelminakade', km: 1.8, laps: 30, lights: '22:05', sunset: '21:52',
    line: 'A long rectangle on the quay, the finish facing the river.',
    road: 'M54 200 L318 200 Q346 200 346 172 L346 104 Q346 78 320 78 L206 78 L176 52 L84 52 Q54 52 54 82 Z',
    finish: [260, 200, 'h'],
    labels: [[200, 234, 'Wilhelminakade'], [372, 140, 'Otto Reuchlinweg', 90], [130, 36, 'Landverhuizersplein']],
  },
  {
    id: 'round-2', date: 'Fri 18 June', short: '18 Jun', long: 'Friday 18 June 2027', iso: '2027-06-18T22:15:00+02:00',
    place: 'Katendrecht', street: 'Deliplein', km: 1.4, laps: 36, lights: '22:15', sunset: '22:00',
    line: 'Tight and twisting round the Deliplein: eight corners a lap.',
    road: 'M74 196 L168 196 L196 166 L276 166 L300 196 L330 196 Q350 196 350 176 L350 92 Q350 72 330 72 L252 72 L230 102 L152 102 L130 72 L84 72 Q60 72 60 96 L60 182 Q60 196 74 196 Z',
    finish: [316, 196, 'h'],
    labels: [[200, 232, 'Rechthuislaan'], [192, 138, 'Deliplein'], [190, 52, 'Veerlaan']],
  },
  {
    id: 'round-3', date: 'Fri 2 July', short: '2 Jul', long: 'Friday 2 July 2027', iso: '2027-07-02T22:15:00+02:00',
    place: 'Erasmusbrug', street: 'Boompjes', km: 2.4, laps: 24, lights: '22:15', sunset: '22:03',
    line: 'Out along the Boompjes and back under the bridge: the fastest loop of the year.',
    road: 'M44 178 L306 178 Q362 178 362 136 Q362 96 306 96 L154 96 L114 126 L66 126 Q38 126 38 152 Q38 178 44 178 Z',
    finish: [200, 178, 'h'],
    labels: [[190, 214, 'Boompjes'], [230, 76, 'Schiedamsedijk'], [70, 102, 'Willemsplein']],
  },
  {
    id: 'round-4', date: 'Fri 16 July', short: '16 Jul', long: 'Friday 16 July 2027', iso: '2027-07-16T22:10:00+02:00',
    place: 'Coolsingel', street: 'Coolsingel', km: 2.1, laps: 26, lights: '22:10', sunset: '21:55',
    line: 'Down the Coolsingel, along the Westblaak and back up past the town hall.',
    road: 'M96 214 L96 64 Q96 42 118 42 L174 42 Q196 42 196 64 L196 128 L328 128 Q350 128 350 150 L350 192 Q350 214 328 214 Z',
    finish: [96, 130, 'v'],
    labels: [[64, 140, 'Coolsingel', -90], [260, 240, 'Westblaak'], [146, 26, 'Stadhuisplein']],
  },
  {
    id: 'round-5', date: 'Fri 30 July', short: '30 Jul', long: 'Friday 30 July 2027', iso: '2027-07-30T21:50:00+02:00',
    place: 'Lloydkwartier', street: 'Lloydstraat', km: 1.2, laps: 42, lights: '21:50', sunset: '21:37',
    line: 'The shortest loop, round the old warehouses of the Lloydkwartier: 42 laps.',
    road: 'M124 192 L276 192 Q340 192 340 131 Q340 70 276 70 L124 70 Q60 70 60 131 Q60 192 124 192 Z',
    finish: [220, 192, 'h'],
    labels: [[200, 228, 'Lloydstraat'], [200, 50, 'Sint-Jobsweg'], [372, 131, 'Schiehaven', 90]],
  },
  {
    id: 'round-6', date: 'Fri 13 August', short: '13 Aug', long: 'Friday 13 August 2027', iso: '2027-08-13T21:25:00+02:00',
    place: 'Maashaven', street: 'Brielselaan', km: 1.6, laps: 34, lights: '21:25', sunset: '21:12',
    line: 'The finale, round the old harbour basin with the finish on the Brielselaan.',
    road: 'M62 202 L336 202 Q358 202 348 182 L272 64 Q260 46 242 56 L152 108 L74 138 Q54 146 54 166 L54 192 Q54 202 62 202 Z',
    finish: [200, 202, 'h'],
    labels: [[200, 236, 'Brielselaan'], [330, 108, 'Maashaven', 58], [40, 120, 'Pleinweg', -90]],
  },
];

for (const r of ROUNDS) { r.times = schedule(r.lights); r.lapsBy = lapsFor(r.laps); }

export const RACES = {
  elite: { name: 'Elite', entry: 32, licence: 'a racing licence', bibs: [1, 80], field: 80, prize: 2400 },
  women: { name: "Women's", entry: 24, licence: 'a racing licence', bibs: [101, 180], field: 80, prize: 2400 },
  amateur: { name: 'Amateurs', entry: 24, licence: 'a day licence, sold at sign-on', bibs: [201, 300], field: 100, prize: 600 },
  fixed: { name: 'Fixed-gear', entry: 20, licence: 'a track bike with one gear and no brakes', bibs: [301, 360], field: 60, prize: 900 },
};

export const ROUTE_1 = {
  corners: [
    { pt: [260, 200], name: 'The line', street: 'Wilhelminakade', note: 'The lap clock stands over the line. The bell rings here at the start of the last lap.' },
    { pt: [341, 195], name: 'The quay corner', street: 'Wilhelminakade into Otto Reuchlinweg', note: 'A square left-hander off the quay. Brake late here and you lose your place for a lap.' },
    { pt: [346, 138], name: 'The wind', street: 'Otto Reuchlinweg', note: 'The back straight runs into the wind off the Maas. The bunch shelters in single file.' },
    { pt: [191, 65], name: 'The kink', street: 'Landverhuizersplein', note: 'A flick left and right past the old terminal. The attacks of the elite race start here.' },
    { pt: [59, 57], name: 'Hotel corner', street: 'Landverhuizersplein', note: 'The slowest corner of the loop, under the hotel windows: the whole bunch sits up for a moment, then sprints out of it.' },
    { pt: [169, 200], name: 'The run-in', street: 'Wilhelminakade', note: '200 metres to the line between the grandstand and the fan zone. The sprint opens here.' },
  ],
  spots: {
    barriers: { name: 'Along the barriers', note: 'Free, anywhere on the loop. The quay corner is the closest you can get to the bunch.', from: [264, 200], to: [256, 200] },
    fanzone: { name: 'Fan zone', note: 'The last 200 metres before the line, with the big screen and the food stalls.', from: [169, 200], to: [236, 200] },
    stand: { name: 'Grandstand', note: 'Seats on the line, facing the lap clock and the podium.', from: [238, 200], to: [284, 200] },
  },
};

export const SPOTS = {
  barriers: { name: 'Along the barriers', price: 0, where: 'Anywhere on the loop' },
  fanzone: { name: 'Fan zone pass', price: 8, where: 'The last 200 metres before the line' },
  stand: { name: 'Grandstand seat', price: 18, where: 'On the line, facing the lap clock' },
};

export { clock, mins };
