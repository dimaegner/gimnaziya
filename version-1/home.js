const menuItems = [...document.querySelectorAll('.menu details')];
for (const item of menuItems) {
  item.addEventListener('toggle', () => {
    if (item.open) for (const other of menuItems) if (other !== item) other.open = false;
  });
}
const search = document.querySelector('#search');
const searchToggle = document.querySelector('#search-toggle');
searchToggle.setAttribute('aria-label', 'Поиск по сайту');
searchToggle.addEventListener('click', () => {
  search.hidden = !search.hidden;
  searchToggle.setAttribute('aria-expanded', String(!search.hidden));
  if (!search.hidden) search.querySelector('input').focus();
});
const readingControls = document.querySelectorAll('.toggle-contrast');
const readingSettings = document.querySelector('#accessibility-settings');
const readingSize = document.querySelector('#reading-size');
const readingKey = 'gymnasium-reading-mode';
let readingMode = 'off';
try {
  const saved = localStorage.getItem(readingKey);
  if (saved === '125' || saved === '200') readingMode = saved;
} catch {}

function applyReadingMode() {
  const active = readingMode !== 'off';
  document.documentElement.classList.toggle('readable', active);
  document.documentElement.classList.toggle('large-text', readingMode === '200');
  readingSettings.hidden = !active;
  for (const button of readingControls) button.setAttribute('aria-pressed', String(active));
}

function saveReadingMode() {
  applyReadingMode();
  try { localStorage.setItem(readingKey, readingMode); } catch {}
}

if (readingMode !== 'off') readingSize.value = readingMode;
applyReadingMode();
for (const control of readingControls) {
  control.addEventListener('click', () => {
    readingMode = readingMode === 'off' ? readingSize.value : 'off';
    saveReadingMode();
    if (readingMode !== 'off') readingSize.focus();
  });
}
readingSize.addEventListener('change', () => {
  readingMode = readingSize.value;
  saveReadingMode();
});

const lifeRows = [...document.querySelectorAll('#life .life-row')];
let hoverTimer;
let hoverRow;
let pointerX;
let pointerY;

function activateLifeRow(selectedRow) {
  clearTimeout(hoverTimer);
  hoverRow = undefined;

  for (const row of lifeRows) {
    const active = row === selectedRow;
    row.classList.toggle('active', active);
    const button = row.querySelector('button');
    button.setAttribute('aria-pressed', String(active));
    button.querySelector('span').textContent = active ? '−' : '+';
  }
}

for (const row of lifeRows) {
  row.querySelector('button').addEventListener('click', () => activateLifeRow(row));
}

const life = document.querySelector('#life');
life.addEventListener('pointermove', (event) => {
  if (!matchMedia('(any-hover: hover)').matches || event.pointerType !== 'mouse') return;
  // A layout change can retarget the pointer without the user moving it.
  if (event.clientX === pointerX && event.clientY === pointerY) return;
  pointerX = event.clientX;
  pointerY = event.clientY;

  const row = event.target.closest('.life-row');
  if (row === hoverRow) return;
  clearTimeout(hoverTimer);
  hoverRow = row;
  if (row && !row.classList.contains('active')) {
    hoverTimer = setTimeout(() => activateLifeRow(row), 140);
  }
});
life.addEventListener('pointerleave', () => {
  clearTimeout(hoverTimer);
  hoverRow = undefined;
  pointerX = undefined;
  pointerY = undefined;
});


const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const headerPause = document.querySelector('#header-motion');
const portraitPause = document.querySelector('#portrait-motion');
const portraitImages = [...document.querySelectorAll('.memory-portraits img')];
const portraitSets = [
  portraitImages.map(img => [img.getAttribute('src'), img.alt]),
  [
    ['assets/memory-portrait-4.jpg', 'Акатьев Александр Иванович'],
    ['assets/memory-portrait-5.jpg', 'Докторова Вера Тимофеевна'],
    ['assets/memory-portrait-6.jpg', 'Екимов Юрий Григорьевич'],
  ],
];
let portraitsInView = false;
let portraitBatch = 0;
let portraitTimer;
let portraitChanging = false;

function motionPaused(button) {
  return button.getAttribute('aria-pressed') === 'true';
}

function bindMotionToggle(button, update) {
  button.addEventListener('click', () => {
    button.setAttribute('aria-pressed', String(!motionPaused(button)));
    update();
  });
}

bindMotionToggle(headerPause, () => {
  document.querySelector('.header-pattern').classList.toggle('motion-paused', motionPaused(headerPause));
});
bindMotionToggle(portraitPause, schedulePortraitChange);

function canChangePortraits() {
  return portraitsInView && !document.hidden && !motionPreference.matches && !motionPaused(portraitPause);
}

function schedulePortraitChange() {
  clearTimeout(portraitTimer);
  if (canChangePortraits() && !portraitChanging) portraitTimer = setTimeout(changePortraitBatch, 6500);
}

async function changePortraitBatch() {
  if (!canChangePortraits()) return;
  portraitChanging = true;
  const nextBatch = 1 - portraitBatch;
  try {
    const next = portraitSets[nextBatch];
    await Promise.all(next.map(([src]) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    }));
    if (!canChangePortraits()) return;
    await Promise.all(portraitImages.map(async (img, index) => {
      const exit = img.animate([{opacity: 1}, {opacity: 0}], {duration: 260, delay: index * 220, fill: 'forwards'});
      await exit.finished;
      [img.src, img.alt] = next[index];
      exit.cancel();
      await img.animate([{opacity: 0}, {opacity: 1}], {duration: 420, easing: 'ease-out'}).finished;
    }));
    portraitBatch = nextBatch;
  } catch {
    // Keep the visible portraits if the next set cannot be loaded.
  } finally {
    portraitChanging = false;
    schedulePortraitChange();
  }
}

function updateMotionPreference() {
  headerPause.hidden = motionPreference.matches;
  portraitPause.hidden = motionPreference.matches;
  schedulePortraitChange();
}

new IntersectionObserver(([entry]) => {
  portraitsInView = entry.isIntersecting;
  schedulePortraitChange();
}, {threshold: .25}).observe(document.querySelector('.memory-portraits'));
document.addEventListener('visibilitychange', schedulePortraitChange);
motionPreference.addEventListener('change', updateMotionPreference);
updateMotionPreference();
