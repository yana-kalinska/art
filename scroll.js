const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const layers = [...document.querySelectorAll('[data-depth]')].map((element) => ({
  element,
  section: element.closest('section'),
  speed: Number(element.dataset.depth),
}));
let frame = 0;

function renderDepth() {
  frame = 0;
  if (motionPreference.matches) return;

  const offsets = layers.map(({ section, speed }) => {
    const bounds = section.getBoundingClientRect();
    if (bounds.bottom < 0 || bounds.top > innerHeight) return null;

    const distance = section.classList.contains('hero')
      ? -bounds.top
      : innerHeight / 2 - bounds.top - bounds.height / 2;
    const limit = section.classList.contains('hero') ? bounds.height * .1 : 100;
    return Math.max(-limit, Math.min(limit, distance * speed));
  });

  layers.forEach(({ element }, index) => {
    if (offsets[index] !== null) {
      element.style.setProperty('--offset', `${offsets[index]}px`);
    }
  });
}

function scheduleDepth() {
  if (!motionPreference.matches && !frame) frame = requestAnimationFrame(renderDepth);
}

addEventListener('scroll', scheduleDepth, { passive: true });
addEventListener('resize', scheduleDepth);
motionPreference.addEventListener('change', scheduleDepth);
scheduleDepth();
