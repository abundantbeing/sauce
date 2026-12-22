import { board } from './ink/board.js';
import { closing, wordmark } from './ink/closing.js';
import { phoneMenu } from './ink/menu.js';
import { motionSwitch } from './ink/motion.js';
import { plate } from './ink/plate.js';
import { rail } from './ink/rail.js';

document.documentElement.classList.add('ready');
phoneMenu(document.querySelector('.menu'), document.querySelector('#chapters'));
rail(document.querySelector('.sbar'));
const motion = motionSwitch(document.querySelector('.motion'));
plate(document.querySelector('.cover'), board, motion);

const logo = document.querySelector('.imprint img');
logo.decode().then(() => {
  const word = wordmark(logo);
  plate(document.querySelector('.closing'), (size) => closing(size, word), motion);
});

const phone = document.querySelector('#phone'), frame = phone.querySelector('iframe'), full = document.querySelector('#full');

const fit = () => phone.style.setProperty('--scale', Math.min(1, (innerHeight - 96) / 868).toFixed(3));

for (const button of document.querySelectorAll('[data-phone]')) {
  button.hidden = false;
  button.addEventListener('click', () => {
    fit();
    frame.src = `sites/${button.dataset.phone}/`;
    full.href = frame.src;
    phone.showModal();
  });
}
document.querySelector('#shut').addEventListener('click', () => phone.close());
phone.addEventListener('click', (event) => { if (event.target === phone) phone.close(); });
phone.addEventListener('close', () => { frame.src = 'about:blank'; });
addEventListener('resize', fit);
frame.addEventListener('load', () => { frame.contentDocument.documentElement.style.scrollbarWidth = 'none'; });
