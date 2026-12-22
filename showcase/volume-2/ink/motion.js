export function motionSwitch(button) {
  const preference = matchMedia('(prefers-reduced-motion: reduce)'), caption = button.querySelector('span'), watchers = [];
  const motion = { still: preference.matches, watch: (tell) => watchers.push(tell) };

  function set(still) {
    motion.still = still;
    button.classList.toggle('still', still);
    caption.textContent = still ? 'Play motion' : 'Pause motion';
    for (const tell of watchers) tell();
  }

  button.hidden = false;
  button.addEventListener('click', () => set(!motion.still));
  preference.addEventListener('change', () => set(preference.matches));
  set(motion.still);
  return motion;
}
