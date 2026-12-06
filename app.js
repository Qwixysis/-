// --- 1. Live Kyiv Clock ---
function updateKyivClock() {
  const el = document.getElementById('kyivClock');
  if (!el) return;
  try {
    const now = new Date();
    const timeStr = new Intl.DateTimeFormat('ru-RU', {
      timeZone: 'Europe/Kyiv',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(now);
    el.textContent = '🕒 ' + timeStr;
  } catch (e) {
    const now = new Date();
    el.textContent = '🕒 ' + now.toLocaleTimeString('ru-RU');
  }
}
updateKyivClock();
setInterval(updateKyivClock, 1000);

// --- 2. Audio Player (подключает файл music.mp3) ---
const MUSIC_SRC = 'music.mp3';
const bgMusic = document.getElementById('bgMusic');
const musicToggle = document.getElementById('musicToggle');
const musicLabel = document.getElementById('musicLabel');
let isPlaying = false;

if (bgMusic && !bgMusic.getAttribute('src')) {
  bgMusic.src = MUSIC_SRC;
}

function startMusic() {
  if (!bgMusic || isPlaying) return;
  bgMusic.volume = 0.6;
  const playPromise = bgMusic.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise.then(() => {
      isPlaying = true;
      musicLabel.textContent = 'Blinding Lights ⏸';
    }).catch(() => {
      isPlaying = false;
      musicLabel.textContent = 'Blinding Lights ▶';
    });
  }
}

function stopMusic() {
  if (!bgMusic) return;
  bgMusic.pause();
  isPlaying = false;
  musicLabel.textContent = 'Blinding Lights ▶';
}

musicToggle.addEventListener('click', () => {
  if (isPlaying) stopMusic();
  else startMusic();
});

// Автоматическое включение музыки при заходе на сайт (+ запуск при первом касании, если браузер блокирует автоплей)
window.addEventListener('DOMContentLoaded', () => {
  startMusic();
});
['pointerdown', 'touchstart', 'keydown'].forEach(evt => {
  document.addEventListener(evt, function autoPlayOnFirstGesture() {
    if (!isPlaying) startMusic();
    document.removeEventListener(evt, autoPlayOnFirstGesture);
  }, { once: true, passive: true });
});

// --- 3. Screen & Slide Navigation ---
const screens = [
  'screen-welcome',
  'screen-password',
  'slide-1',
  'slide-2',
  'slide-3',
  'slide-4',
  'slide-5',
  'slide-6',
  'slide-7',
  'slide-8',
  'slide-9'
];
let currentScreenIdx = 0;
let isTransitioning = false;

function getStatusForScreen(id) {
  if (id === 'screen-welcome' || id === 'screen-password') return 'Сюрприз для Маши';
  if (['slide-1', 'slide-2', 'slide-3', 'slide-4', 'slide-5'].includes(id)) return 'Поздравление с днём рождения';
  if (id === 'slide-6') return 'Приятные воспоминания';
  if (id === 'slide-7' || id === 'slide-8') return '???';
  if (id === 'slide-9') return 'Признание';
  return '';
}

function launchConfetti(isLove) {
  if (typeof window.confetti !== 'function') return;
  window.confetti({
    particleCount: isLove ? 65 : 45,
    spread: 65,
    origin: { y: 0.65 },
    colors: isLove
      ? ['#ff5c8a', '#ff85a1', '#ffc2d4', '#ffffff']
      : ['#4aa8ff', '#90d5ff', '#ffffff', '#ffd166']
  });
}

function goToScreen(newIdx) {
  if (isTransitioning || newIdx < 0 || newIdx >= screens.length || newIdx === currentScreenIdx) return;
  isTransitioning = true;

  const oldEl = document.getElementById(screens[currentScreenIdx]);
  const newId = screens[newIdx];
  const newEl = document.getElementById(newId);

  oldEl.classList.remove('active');
  oldEl.classList.add('leaving');

  setTimeout(() => {
    oldEl.classList.remove('leaving');
    newEl.classList.add('active');
    currentScreenIdx = newIdx;

    document.getElementById('statusLabel').textContent = getStatusForScreen(newId);

    if (newId === 'slide-8' || newId === 'slide-9') {
      document.body.classList.add('pink-theme');
    } else {
      document.body.classList.remove('pink-theme');
    }

    const counter = document.getElementById('slideCounter');
    if (newId.startsWith('slide-')) {
      const slideNum = newId.split('-')[1];
      counter.textContent = slideNum + ' / 9';
      counter.classList.add('visible');
    } else {
      counter.classList.remove('visible');
    }

    isTransitioning = false;
  }, 240);
}

document.getElementById('startBtn').addEventListener('click', () => {
  startMusic();
  goToScreen(1);
});

document.querySelectorAll('[data-next]').forEach(btn => {
  btn.addEventListener('click', () => goToScreen(currentScreenIdx + 1));
});
document.querySelectorAll('[data-prev]').forEach(btn => {
  btn.addEventListener('click', () => goToScreen(currentScreenIdx - 1));
});

// --- 4. Password Gate Logic (PIN: 2404) ---
const CORRECT_PIN = '2404';
let enteredPin = '';
const circleEls = document.querySelectorAll('.pin-circle');
const pinCirclesWrap = document.getElementById('pinCircles');
const pinFeedback = document.getElementById('pinFeedback');

function renderPin(popIndex = -1) {
  circleEls.forEach((circle, idx) => {
    circle.classList.remove('pop');
    if (idx < enteredPin.length) {
      circle.textContent = enteredPin[idx];
      circle.classList.add('filled');
      if (idx === popIndex) {
        void circle.offsetWidth;
        circle.classList.add('pop');
      }
    } else {
      circle.textContent = '';
      circle.classList.remove('filled');
    }
  });
}

function handlePinKey(key) {
  if (screens[currentScreenIdx] !== 'screen-password') return;

  if (key === 'clear') {
    enteredPin = '';
    pinFeedback.textContent = '';
    renderPin();
    return;
  }
  if (key === 'back') {
    enteredPin = enteredPin.slice(0, -1);
    pinFeedback.textContent = '';
    renderPin();
    return;
  }
  if (/^\d$/.test(key) && enteredPin.length < 4) {
    enteredPin += key;
    renderPin(enteredPin.length - 1);

    if (enteredPin.length === 4) {
      if (enteredPin === CORRECT_PIN) {
        pinFeedback.textContent = 'Верно!';
        launchConfetti(false);
        setTimeout(() => {
          goToScreen(2);
        }, 420);
      } else {
        pinFeedback.textContent = 'Неправильно, попробуй ещё раз';
        pinCirclesWrap.classList.remove('shake');
        void pinCirclesWrap.offsetWidth;
        pinCirclesWrap.classList.add('shake');
        setTimeout(() => {
          enteredPin = '';
          renderPin();
        }, 500);
      }
    }
  }
}

document.getElementById('keypad').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-key]');
  if (!btn) return;
  handlePinKey(btn.dataset.key);
});

window.addEventListener('keydown', (e) => {
  if (screens[currentScreenIdx] === 'screen-password') {
    if (/^\d$/.test(e.key)) handlePinKey(e.key);
    else if (e.key === 'Backspace') handlePinKey('back');
    else if (e.key === 'Escape') handlePinKey('clear');
  } else if (screens[currentScreenIdx].startsWith('slide-')) {
    if (e.key === 'ArrowRight') goToScreen(currentScreenIdx + 1);
    if (e.key === 'ArrowLeft') goToScreen(currentScreenIdx - 1);
  }
});

document.getElementById('blurredSecret').addEventListener('click', function () {
  this.classList.toggle('revealed');
});

// --- 5. Slide 6 Swipeable Memories ---
const memories = [
  'Примерная дата начала нашего общения — 15 июня 2025 года. Представь: нам тогда было по 13 лет, а сейчас тебе уже 15!',
  'Первое «спокойной ночи» отправила ты — 6 июля 2025 года в 2:10 ночи. После этого было затишье по «спокойной ночи» на целых 2 месяца, почти 3!',
  'Первый стикер после «спокойной ночи» ты скинула 23 сентября 2025 года — офигеть можно!',
  'Осенью–зимой 2025 года у нас был пик общения за день — примерно 3–4 тысячи сообщений за сутки! А 29 декабря 2025 года — первое упоминание количества сообщений в нашем чате, а именно 16 800!',
  'Первое голосовое сообщение отправил я — 16 июня 2025 года (я тогда ещё был писклёй…).'
];
let memIdx = 0;

function renderMemory(direction = 0) {
  const inner = document.getElementById('memoryContent');
  const tag = document.getElementById('memoryTag');
  const text = document.getElementById('memoryText');
  const dotsWrap = document.getElementById('memoryDots');

  if (direction !== 0) {
    inner.style.opacity = '0';
    inner.style.transform = `translateX(${direction * -26}px)`;
  }

  setTimeout(() => {
    tag.textContent = `${memIdx + 1} / ${memories.length}`;
    text.textContent = memories[memIdx];

    dotsWrap.innerHTML = '';
    memories.forEach((_, idx) => {
      const d = document.createElement('span');
      d.className = 'swipe-dot' + (idx === memIdx ? ' active' : '');
      d.addEventListener('click', () => {
        const dir = idx > memIdx ? 1 : -1;
        memIdx = idx;
        renderMemory(dir);
      });
      dotsWrap.appendChild(d);
    });

    inner.style.opacity = '1';
    inner.style.transform = 'translateX(0)';
  }, direction === 0 ? 0 : 150);
}
renderMemory(0);

function stepMemory(delta) {
  const next = (memIdx + delta + memories.length) % memories.length;
  memIdx = next;
  renderMemory(delta);
}

document.getElementById('memPrev').addEventListener('click', () => stepMemory(-1));
document.getElementById('memNext').addEventListener('click', () => stepMemory(1));

const memBox = document.getElementById('memoryCardBox');
let startX = null;

memBox.addEventListener('touchstart', (e) => {
  startX = e.touches[0].clientX;
}, { passive: true });

memBox.addEventListener('touchend', (e) => {
  if (startX === null) return;
  const diff = e.changedTouches[0].clientX - startX;
  if (Math.abs(diff) > 35) {
    stepMemory(diff < 0 ? 1 : -1);
  }
  startX = null;
});

memBox.addEventListener('mousedown', (e) => {
  if (e.target.closest('button') || e.target.classList.contains('swipe-dot')) return;
  startX = e.clientX;
});

memBox.addEventListener('mouseup', (e) => {
  if (startX === null) return;
  const diff = e.clientX - startX;
  if (Math.abs(diff) > 35) {
    stepMemory(diff < 0 ? 1 : -1);
  }
  startX = null;
});

// --- 6. Slide 9 Confession Answer ---
const answerBox = document.getElementById('answerBox');
const answerText = document.getElementById('answerText');

document.getElementById('btnMutualYes').addEventListener('click', () => {
  launchConfetti(true);
  answerText.textContent = 'Правда?! Напиши мне об этом прямо сейчас ❤️';
  answerBox.classList.add('visible');
});

document.getElementById('btnMutualNo').addEventListener('click', () => {
  answerText.textContent = 'Спасибо за честность. Я правда всё понимаю и ценю нашу дружбу. С днём рождения ещё раз!';
  answerBox.classList.add('visible');
});
