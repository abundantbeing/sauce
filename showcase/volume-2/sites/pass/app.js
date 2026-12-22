const $ = (q) => document.querySelector(q);
const waiting = [
  { flat: '3B', harm: 20, since: '12 minutes ago', what: 'Water is coming through the ceiling', short: 'water through the ceiling', words: 'It started above the cooker and now it is running down the light. I have put the big pan under it.', facts: 'Flat 4B above is away until Sunday. You hold their key.', answers: [['Shut the riser and go in with the key', 'Water off for six flats, about an hour'], ['Send the plumber on call', 'There in 40 minutes, \u20ac180'], ['Ring 4B first', 'Nothing is shut until they pick up']] },
  { flat: '4F', harm: 240, since: 'since seven this morning', what: 'No heating, and a baby of three weeks', short: 'no heating, a small baby', words: 'The radiators are cold in every room. We have one fan heater and we are all living in the bedroom.', facts: 'The boiler serves 4E and 4F. 4E has not written.', answers: [['Bring two heaters up now, engineer at four', 'Both heaters are in the cellar'], ['Engineer now, at the call-out price', 'There in an hour, \u20ac240'], ['Ask 4E whether theirs is cold too', 'Tells you if it is the boiler']] },
  { flat: '1A', harm: 420, since: 'an hour ago', what: 'The street door will not lock', short: 'the street door will not lock', words: 'The key turns all the way round and nothing happens. I noticed because it was open when I got home.', facts: 'It has to lock before dark, which is at 15:38.', answers: [['Locksmith before three', '\u20ac95, new cylinder, 30 keys to hand out'], ['Fit the spare cylinder yourself', 'It is in the drawer; the old keys still work'], ['Put a note on the door tonight', 'The house stays open']] },
  { flat: '2D', harm: 600, since: 'an hour and a half ago', what: 'The sockets in the kitchen are dead', short: 'dead sockets, a warm fridge', words: 'Lights are fine. The fridge is off and it is full, we have people coming on Wednesday.', facts: 'The kitchen ring has its own fuse in the hall.', answers: [['Talk them through the fuse by phone', 'Five minutes, works two times in three'], ['Send the electrician today', '\u20ac110'], ['Lend them the cellar fridge', 'Buys a day']] },
  { flat: '5C', harm: 2900, since: 'yesterday', what: 'A pigeon has moved in on the balcony', short: 'a pigeon on the balcony', words: 'She is sitting on two eggs in my geranium. I do not mind, but the neighbour does.', facts: 'Nobody may move a nest with eggs in it.', answers: [['Leave her, and tell the neighbour why', 'About four weeks'], ['Put a tray under the pot', 'Keeps 4C dry and quiet'], ['Ask the bird rescue', 'They answer on weekdays']] },
  { flat: '2A', harm: 4300, since: 'yesterday', what: 'The hall light goes off too soon', short: 'the hall light', words: 'I get as far as the second landing and then I am standing in the dark with the shopping.', facts: 'The timer is set to 60 seconds.', answers: [['Set it to three minutes', 'A dial in the meter cupboard'], ['Fit a sensor on each landing', '\u20ac320 for five'], ['Do both', 'The dial today, the sensors in spring']] },
  { flat: '5F', harm: 9000, since: 'on Friday', what: 'Could the bicycle room have a hook?', short: 'a hook for a bicycle', words: 'Only one, for a small bike. I can put it up myself if you say where.', facts: 'The left wall is brick, the right one is not.', answers: [['Yes, left wall, and thank you', 'Costs nothing'], ['Put up six while you are at it', '\u20ac42'], ['Ask at the house meeting', 'In February']] },
];
const LIFT = { flat: '3E', harm: 5, since: 'just now', what: 'The lift has stopped with two people in it', short: 'two people in the lift', words: 'We are between two and three. We are fine, but one of us has a train.', facts: 'Released by hand from the top floor in about four minutes.', answers: [['Go up and release them', 'You know how; the crank is behind the door'], ['Call the lift company', 'There in 25 minutes, free'], ['Talk to them while somebody else goes', 'The intercom works']] };
let open = waiting[0], answered = 0, last = null, timer = 0, arrived = false;

const soon = (m) => (m < 60 ? `breaks more in ${m} minutes` : m < 1500 ? `can wait ${Math.round(m / 60)} hours` : `can wait ${Math.round(m / 1440)} days`);
const sorted = () => [...waiting].sort((a, b) => a.harm - b.harm);

function render() {
  const rest = sorted().filter((r) => r !== open), panel = $('#open');
  document.body.classList.toggle('is-done', !open);
  $('meta[name="theme-color"]').content = open ? '#ffb9c6' : '#2a1240';
  $('#left').textContent = waiting.length;
  $('#lefts').textContent = 'waiting';
  $('#flat').textContent = open ? `Flat ${open.flat}, ${open.since}` : `${answered} answered since noon`;
  $('#what').textContent = open ? open.what : 'Nobody is waiting';
  $('#words').textContent = open ? open.words : 'The house was last this quiet on the third of November. Leave the phone on.';
  $('#facts').textContent = open ? open.facts : '';
  $('#answers').replaceChildren(...(open ? open.answers : []).map(([label, note], i) => {
    const button = document.createElement('button'), b = document.createElement('b'), span = document.createElement('span');
    button.type = 'button';
    b.textContent = label;
    span.textContent = note;
    button.append(b, span);
    button.addEventListener('click', () => answer(i));
    return button;
  }));
  $('#nh').textContent = rest.length ? 'After that, by what breaks first' : open ? 'Nothing after that' : '';
  $('#queue').replaceChildren(...rest.slice(0, 4).map((r) => {
    const li = document.createElement('li'), button = document.createElement('button'), small = document.createElement('small');
    button.type = 'button';
    button.textContent = `${r.flat}, ${r.short}`;
    small.textContent = soon(r.harm);
    button.addEventListener('click', () => turnTo(r));
    li.append(button, small);
    return li;
  }));
  const worse = open && rest[0] && rest[0].harm < open.harm && rest[0] === LIFT;
  $('#news').hidden = !worse;
  for (const win of document.querySelectorAll('.win')) {
    const r = waiting.find((x) => x.flat === win.dataset.flat);
    win.classList.toggle('is-lit', Boolean(r));
    win.classList.toggle('is-open', Boolean(r) && r === open);
    if (r) { win.setAttribute('tabindex', 0); win.setAttribute('role', 'button'); win.setAttribute('aria-label', `Flat ${r.flat}, ${r.short}`); } else for (const name of ['tabindex', 'role', 'aria-label']) win.removeAttribute(name);
  }
  panel.classList.remove('is-leaving');
}

function turnTo(next) {
  open = next;
  $('#open').classList.add('is-leaving');
  setTimeout(render, 160);
}

function answer(i) {
  if (!open || $('#open').classList.contains('is-leaving')) return;
  last = { request: open, label: open.answers[i][0] };
  waiting.splice(waiting.indexOf(open), 1);
  answered += 1;
  $('#undo span').textContent = `${last.request.flat}: ${last.label}`;
  $('#undo').hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { $('#undo').hidden = true; last = null; }, 10000);
  turnTo(sorted()[0] || null);
  if (answered === 2 && !arrived) setTimeout(() => { arrived = true; waiting.push(LIFT); render(); }, 4000);
}

$('#undo button').addEventListener('click', () => {
  if (!last) return;
  waiting.push(last.request);
  answered -= 1;
  $('#undo').hidden = true;
  turnTo(last.request);
  last = null;
});
$('#jump').addEventListener('click', () => turnTo(LIFT));
for (const win of document.querySelectorAll('.win')) {
  const go = () => { const r = waiting.find((x) => x.flat === win.dataset.flat); if (r) turnTo(r); };
  win.addEventListener('click', go);
  win.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); go(); } });
}
addEventListener('keydown', (event) => {
  if (event.target.closest('input, textarea') || event.metaKey || event.ctrlKey || event.altKey) return;
  if (['1', '2', '3'].includes(event.key)) answer(+event.key - 1);
  if (event.key.toLowerCase() === 'z' && last) $('#undo button').click();
});
render();
