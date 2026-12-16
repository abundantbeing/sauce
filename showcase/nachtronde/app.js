import { initNav, fitText, autoContrast } from './kit/nav.js';
import { initRail } from './kit/rail.js';
import { reveal, scrub } from './kit/sauce-motion.js';
import { ROUNDS } from './data.js';
import { $, $$, fonts } from './js/core.js';
import { initFinish } from './js/finish.js';

function countdown() {
  const now = Date.now();
  const next = ROUNDS.findIndex((r) => new Date(r.iso).getTime() + 90 * 60000 > now);
  let html, short;
  if (next < 0) { html = 'The 2027 series is over. <b>2028</b> dates soon'; short = 'Series over'; }
  else {
    const r = ROUNDS[next], ms = new Date(r.iso).getTime() - now;
    const days = Math.ceil(ms / 86400000);
    if (ms <= 0) { html = `Round ${next + 1} <b>racing now</b>, ${r.place}`; short = 'Racing now'; }
    else if (days <= 1) { html = `Round ${next + 1} <b>tonight</b>, elite at ${r.lights}`; short = 'Tonight'; }
    else { html = `Round ${next + 1} in <b>${days}</b> days, ${r.short}`; short = `Round ${next + 1} in ${days} days`; }
  }
  $$('[data-count-text]').forEach((el) => { el.innerHTML = html; });
  $$('[data-count-short]').forEach((el) => { el.textContent = short; });
}
countdown();
setInterval(countdown, 60 * 60 * 1000);

const header = $('[data-nav]');
initNav({ root: header, desktop: '(min-width: 760px)' });
$$('.sheet__nav li').forEach((li, i) => li.style.setProperty('--i', i));
const contrastHdr = autoContrast(header);
const contrastTab = autoContrast($('[data-nav-tab]'));
const BIB = '<svg viewBox="0 0 22 18" aria-hidden="true"><rect x="1" y="1" width="20" height="16" rx="1.5" fill="currentColor"/><circle cx="4.5" cy="4" r="1.3" style="fill:var(--bg)"/><circle cx="17.5" cy="4" r="1.3" style="fill:var(--bg)"/><path d="M9 7.5 L11.5 5.8 V13.5 M9.5 13.5 H13.5" fill="none" style="stroke:var(--bg)" stroke-width="1.8" stroke-linecap="square"/></svg>';
initRail({ skin: 'floodlit', follow: 'spring', marker: BIB });
reveal();
fonts.then(() => { fitText($('[data-fit]'), { min: 48, max: 520 }); contrastHdr && contrastHdr.update(); contrastTab && contrastTab.update(); });
addEventListener('resize', () => { contrastHdr && contrastHdr.update(); contrastTab && contrastTab.update(); });

$$('.lane').forEach((el) => { if (!el.closest('.rnight')) scrub(el, { start: 0.95, end: 0.4 }); });

if ($('.hero')) import('./js/home.js');
const wrap = $('[data-ticket-wrap]');
if (wrap) import('./js/ticket.js').then((m) => m.initTicket(wrap));
if ($('.first, .tickets--page')) import('./js/pages.js').then((m) => m.initPages());
initFinish();
