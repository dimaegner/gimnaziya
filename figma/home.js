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
