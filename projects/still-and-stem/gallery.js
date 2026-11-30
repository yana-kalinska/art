const motion = matchMedia('(prefers-reduced-motion: reduce)');
const page = document.querySelector('.page');
const atmosphere = document.querySelector('.atmosphere');
const videos = [...atmosphere.querySelectorAll('video')];
const dissolveSeconds = 0.95;
let front = videos[0];
let incoming = null;
let loopFrame = 0;

for (const video of videos) {
  video.muted = true;
  video.src = atmosphere.dataset.video;
}

function mayPlay() {
  return !document.hidden && !motion.matches;
}

function promoteVideo() {
  incoming.classList.replace('is-incoming', 'is-front');
  incoming.style.removeProperty('opacity');
  front.classList.remove('is-front');
  front.pause();
  front.currentTime = 0;
  front = incoming;
  incoming = null;
}

function renderLoop() {
  loopFrame = 0;
  if (!mayPlay()) return;

  if (incoming) {
    const progress = Math.min(incoming.currentTime / dissolveSeconds, 1);
    incoming.style.opacity = String(progress * progress * (3 - 2 * progress));
    if (progress >= 1) promoteVideo();
  } else if (!front.paused && front.duration - front.currentTime <= dissolveSeconds) {
    const standby = videos.find(video => video !== front);
    if (standby.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      incoming = standby;
      incoming.style.opacity = '0';
      incoming.classList.add('is-incoming');
      standby.play().catch(() => {
        if (incoming !== standby) return;
        standby.classList.remove('is-incoming');
        standby.style.removeProperty('opacity');
        incoming = null;
        if (front.ended && mayPlay()) resumeVideo();
      });
    }
  }

  drawLens();
  if (!front.paused || incoming) loopFrame = requestAnimationFrame(renderLoop);
}

function resumeVideo() {
  if (!mayPlay()) {
    videos.forEach(video => video.pause());
    cancelAnimationFrame(loopFrame);
    loopFrame = 0;
    return;
  }
  if (!incoming || !front.ended) {
    front.play().then(() => {
      if (mayPlay() && !loopFrame) loopFrame = requestAnimationFrame(renderLoop);
    }).catch(() => {});
  }
  if (incoming) {
    incoming.play().then(() => {
      if (mayPlay() && !loopFrame) loopFrame = requestAnimationFrame(renderLoop);
    }).catch(() => {});
  }
}

for (const video of videos) {
  video.addEventListener('ended', () => {
    if (video === front && !incoming) resumeVideo();
  });
}
document.addEventListener('visibilitychange', resumeVideo);
motion.addEventListener('change', resumeVideo);
resumeVideo();

const intro = document.querySelector('.hero-intro');
if (!motion.matches) {
  intro.classList.add('is-waiting');
  const reveal = () => intro.classList.remove('is-waiting');
  const fallback = setTimeout(reveal, 1400);
  videos[0].addEventListener('playing', () => {
    clearTimeout(fallback);
    setTimeout(reveal, 350);
  }, { once: true });
  motion.addEventListener('change', reveal, { once: true });
}

const menu = document.querySelector('.bouquets');
const choices = [...menu.querySelectorAll('.bouquet-link')];
const portraits = [...document.querySelectorAll('.portrait')];
const caption = document.querySelector('figcaption');
let shown = -1;

function show(index) {
  if (index === shown) return;
  if (shown >= 0) {
    choices[shown].classList.remove('is-preview');
    portraits[shown].classList.remove('is-current');
    portraits[shown].setAttribute('aria-hidden', 'true');
  }

  shown = index;
  page.classList.toggle('has-preview', index >= 0);
  intro.inert = index >= 0;
  const previousName = caption.querySelector('.bouquet-name:last-child');
  if (previousName) {
    previousName.getAnimations().forEach(animation => animation.cancel());
    previousName.setAttribute('aria-hidden', 'true');
    if (motion.matches) previousName.remove();
    else previousName.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
      .finished.then(() => previousName.remove(), () => previousName.remove());
  }
  if (index < 0) return;

  choices[index].classList.add('is-preview');
  portraits[index].classList.add('is-current');
  portraits[index].removeAttribute('aria-hidden');
  const name = document.createElement('p');
  name.className = 'bouquet-name';
  name.textContent = choices[index].textContent;
  caption.append(name);
  if (!motion.matches) {
    name.animate([
      { opacity: 0, transform: 'translateY(.32em)', clipPath: 'inset(100% 0 0)' },
      { opacity: 1, transform: 'translateY(0)', clipPath: 'inset(0)' },
    ], { duration: 570, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

choices.forEach((choice, index) => {
  choice.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') show(index);
  });
  choice.addEventListener('focus', () => {
    if (choice.matches(':focus-visible')) show(index);
  });
  choice.addEventListener('click', event => {
    if (event.pointerType !== 'mouse') show(shown === index && event.pointerType ? -1 : index);
  });
});
menu.addEventListener('pointerleave', event => {
  if (event.pointerType === 'mouse') show(choices.indexOf(menu.querySelector('.bouquet-link:focus-visible')));
});
menu.addEventListener('focusout', event => {
  if (!menu.contains(event.relatedTarget)) show(-1);
});
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    show(-1);
    return;
  }
  const direction = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  const index = choices.indexOf(document.activeElement);
  choices[(index + direction + choices.length) % choices.length].focus();
});
document.addEventListener('pointerdown', event => {
  if (!menu.contains(event.target) && !event.target.closest('.order-button')) show(-1);
});

const order = document.querySelector('.order-dialog');
const bouquet = document.querySelector('#order-bouquet');
const message = document.querySelector('#order-message');
const status = document.querySelector('.copy-status');
for (const choice of choices) bouquet.add(new Option(choice.textContent, choice.textContent));

function updateMessage() {
  status.textContent = '';
  message.value = bouquet.value
    ? `Hello Still & Stem! I’d like to order the ${bouquet.value} bouquet. Could you share availability and pricing?`
    : 'Hello Still & Stem! I’d like to order a bouquet. Could you share your current availability and pricing?';
}

let orderPreview = '';
for (const button of document.querySelectorAll('.order-button')) {
  button.addEventListener('pointerdown', () => {
    orderPreview = choices[shown]?.textContent ?? '';
  });
  button.addEventListener('click', () => {
    bouquet.value = choices[shown]?.textContent ?? orderPreview;
    orderPreview = '';
    updateMessage();
    order.showModal();
  });
}
bouquet.addEventListener('change', updateMessage);
document.querySelector('.copy-button').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(message.value);
    status.textContent = 'Inquiry copied.';
  } catch {
    message.focus();
    message.select();
    status.textContent = 'Message selected. Use your device’s copy command.';
  }
});
document.querySelector('.privacy-link').addEventListener('click', () => {
  document.querySelector('.privacy-dialog').showModal();
});

const glassCursor = document.querySelector('.glass-cursor');
const lens = glassCursor.getContext('2d');
let lensPoint = null;
function drawLens() {
  if (!lensPoint || !lens || front.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  const diameter = glassCursor.getBoundingClientRect().width;
  if (!diameter) return;
  const zoom = glassCursor.width / diameter * 1.3;
  const center = glassCursor.width / 2;
  lens.setTransform(1, 0, 0, 1, 0, 0);
  lens.clearRect(0, 0, glassCursor.width, glassCursor.height);
  lens.setTransform(zoom, 0, 0, zoom, center - lensPoint.x * zoom, center - lensPoint.y * zoom);
  const drawVideo = video => {
    const rect = video.getBoundingClientRect();
    const ratio = Math.max(rect.width / video.videoWidth, rect.height / video.videoHeight);
    const width = video.videoWidth * ratio;
    const height = video.videoHeight * ratio;
    lens.drawImage(video, rect.left + (rect.width - width) / 2, rect.top + (rect.height - height) / 2, width, height);
  };
  lens.globalAlpha = 1;
  drawVideo(front);
  if (incoming && incoming.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    lens.globalAlpha = Number(incoming.style.opacity);
    drawVideo(incoming);
  }
}

const glassPointer = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)');
function hideGlassCursor() {
  lensPoint = null;
  document.body.classList.remove('glass-pointer');
  glassCursor.classList.remove('is-visible', 'is-targeting');
}
page.addEventListener('pointermove', event => {
  if (!glassPointer.matches || event.pointerType !== 'mouse') return;
  lensPoint = { x: event.clientX, y: event.clientY };
  glassCursor.style.setProperty('--cursor-x', `${event.clientX}px`);
  glassCursor.style.setProperty('--cursor-y', `${event.clientY}px`);
  glassCursor.classList.toggle('is-targeting', Boolean(event.target.closest('button')));
  glassCursor.classList.add('is-visible');
  drawLens();
  document.body.classList.add('glass-pointer');
});
page.addEventListener('pointerleave', hideGlassCursor);
document.addEventListener('keydown', hideGlassCursor);
window.addEventListener('blur', hideGlassCursor);
glassPointer.addEventListener('change', hideGlassCursor);
document.querySelectorAll('dialog').forEach(dialog => dialog.addEventListener('focusin', hideGlassCursor));
