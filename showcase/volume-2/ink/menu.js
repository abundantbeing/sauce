export function phoneMenu(button, sheet) {
  const words = button.querySelector('span');

  function set(open) {
    button.setAttribute('aria-expanded', open);
    words.textContent = open ? 'Close menu' : 'Open menu';
    document.body.classList.toggle('menu-open', open);
  }

  button.hidden = false;
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'));
  sheet.addEventListener('click', (event) => { if (event.target.closest('a')) set(false); });
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
    set(false);
    button.focus();
  });
  matchMedia('(min-width: 681px)').addEventListener('change', () => set(false));
  set(false);
}
