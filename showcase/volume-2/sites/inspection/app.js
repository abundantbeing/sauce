const $ = (q) => document.querySelector(q);
const COUNT = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things', 'Five things', 'Six things', 'Seven things', 'Eight things', 'Nine things', 'Ten things'];
const checks = [...document.querySelectorAll('.cabin')].map((node) => ({ node, name: node.dataset.name, proof: node.dataset.proof, days: node.dataset.days === '' ? null : +node.dataset.days, lasts: +node.dataset.lasts, who: node.dataset.who, fresh: false }));
const slider = $('#day'), word = $('#word');
let picked = null;

const today = new Date(2026, 11, 22);
const dateOf = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
const long = (n) => dateOf(n).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).replace(',', '');
const short = (n) => dateOf(n).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
const ago = (n) => (n === 1 ? 'yesterday' : n === 2 ? 'two days ago' : `${n} days ago`);
const at = () => +slider.value;
const out = (c) => c.days == null || c.days < at();

function why(c) {
  if (c.days == null) return `has no proof yet. Needs ${c.proof}.`;
  if (c.days < 0) return `ran out ${ago(-c.days)}. Needs ${c.proof}.`;
  return at() ? `runs out on ${short(c.days)}. Book it before then.` : `runs out on ${short(c.days)}.`;
}

function render() {
  const missing = checks.filter(out).sort((a, b) => (a.days ?? -999) - (b.days ?? -999)), yes = !missing.length, now = at() === 0;
  const answer = yes ? 'Yes' : 'No';
  if (word.textContent !== answer) { word.textContent = answer; word.classList.remove('is-new'); requestAnimationFrame(() => word.classList.add('is-new')); }
  document.body.classList.toggle('is-yes', yes);
  document.body.classList.toggle('is-no', !yes);
  $('meta[name="theme-color"]').content = yes ? '#2fc47c' : '#ff5733';
  $('#ask').textContent = `Would the big wheel pass if they came ${now ? 'today' : `on ${short(at())}`}?`;
  $('#date').textContent = `${long(at())}${now ? ', today' : ''}`;
  const next = checks.filter((c) => !out(c)).sort((a, b) => a.days - b.days)[0];
  $('#because').textContent = yes ? `All 24 are proved. The next to run out is the ${next.name.toLowerCase()}, on ${short(next.days)}.` : `${COUNT[missing.length] || `${missing.length} things`} ${now ? `${missing.length === 1 ? 'keeps' : 'keep'} it standing still.` : `would keep it standing still.`}`;
  const shown = missing.slice(0, 3);
  $('#fix').innerHTML = shown.map((c) => `<li><span><b>${c.name}</b> ${why(c)}</span>${c.days == null || c.days < 0 ? `<button type="button" data-prove="${checks.indexOf(c)}">Add the ${c.proof.includes('film') ? 'film' : 'photo'}</button>` : ''}</li>`).join('') + (missing.length > 3 ? `<li><span>and ${missing.length - 3} more by then, the dark cabins on the wheel</span></li>` : '');
  for (const c of checks) {
    const left = c.days == null ? 0 : Math.max(0, c.days - at());
    c.node.classList.toggle('is-out', out(c));
    c.node.classList.toggle('is-picked', c === picked);
    c.node.style.setProperty('--left', Math.min(100, 12 + (left / 60) * 88).toFixed(0));
    c.node.setAttribute('aria-label', `${c.name}, ${out(c) ? 'not proved' : `proved until ${short(c.days)}`}`);
  }
  $('#about').textContent = picked ? `${picked.name}: ${picked.days == null ? 'nothing yet' : picked.fresh ? `${picked.proof}, added just now` : picked.proof}. ${picked.days == null ? `Waiting for ${picked.who}.` : picked.days < 0 ? `It ran out ${ago(-picked.days)}.` : `From ${picked.who}, good until ${short(picked.days)}.`}` : 'Touch a cabin to see its check. A pale roof is running out.';
}

function pick(c) { picked = picked === c ? null : c; render(); }
for (const c of checks) {
  c.node.addEventListener('click', () => pick(c));
  c.node.addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); pick(c); } });
}
$('#fix').addEventListener('click', (event) => {
  const button = event.target.closest('[data-prove]');
  if (!button) return;
  const c = checks[button.dataset.prove];
  c.days = c.lasts;
  c.fresh = true;
  picked = c;
  render();
  ($('#fix button') || slider).focus({ preventScroll: true });
});
slider.addEventListener('input', render);
render();
