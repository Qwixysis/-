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
  'screen-password-2',
  'slide-9'
];
let currentScreenIdx = 0;
let isTransitioning = false;

function getStatusForScreen(id) {
  if (id === 'screen-welcome' || id === 'screen-password') return 'Сюрприз для Маши';
  if (['slide-1', 'slide-2', 'slide-3', 'slide-4', 'slide-5'].includes(id)) return 'Поздравление с днём рождения';
  if (id === 'slide-6') return 'Приятные воспоминания';
  if (id === 'slide-7' || id === 'slide-8' || id === 'screen-password-2') return '???';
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

    if (newId === 'screen-password-2') {
      document.body.classList.add('pink-theme', 'error-theme');
    } else if (newId === 'slide-8' || newId === 'slide-9') {
      document.body.classList.remove('error-theme');
      document.body.classList.add('pink-theme');
    } else {
      document.body.classList.remove('pink-theme', 'error-theme');
    }

    const counter = document.getElementById('slideCounter');
    const createdDateEl = document.querySelector('.created-date');
    if (createdDateEl) {
      if (newId === 'screen-password-2' || newId === 'slide-9') {
        createdDateEl.classList.add('hidden');
      } else {
        createdDateEl.classList.remove('hidden');
      }
    }

    if (newId === 'screen-password-2') {
      counter.textContent = 'что произошло?/9';
      counter.classList.add('visible');
    } else if (newId.startsWith('slide-')) {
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
  btn.addEventListener('click', () => {
    if (screens[currentScreenIdx] === 'slide-6' && !allMemoriesViewed()) return;
    goToScreen(currentScreenIdx + 1);
  });
});
document.querySelectorAll('[data-prev]').forEach(btn => {
  btn.addEventListener('click', () => goToScreen(currentScreenIdx - 1));
});

// --- 4. Password Gate Logic (PIN 1: 2404, PIN 2: 2025) ---
const pinGates = {
  'screen-password': {
    code: '2404',
    entered: '',
    wrap: document.getElementById('pinCircles'),
    circles: document.querySelectorAll('#pinCircles .pin-circle'),
    feedback: document.getElementById('pinFeedback'),
    nextIdx: 2,
    isLove: false
  },
  'screen-password-2': {
    code: '2026',
    entered: '',
    wrap: document.getElementById('pinCircles2'),
    circles: document.querySelectorAll('#pinCircles2 .pin-circle'),
    feedback: document.getElementById('pinFeedback2'),
    nextIdx: 11,
    isLove: true
  }
};

function renderPin(gate, popIndex = -1) {
  gate.circles.forEach((circle, idx) => {
    circle.classList.remove('pop');
    if (idx < gate.entered.length) {
      circle.textContent = gate.entered[idx];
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
  const screenId = screens[currentScreenIdx];
  const gate = pinGates[screenId];
  if (!gate) return;

  if (key === 'clear') {
    gate.entered = '';
    gate.feedback.textContent = '';
    renderPin(gate);
    return;
  }
  if (key === 'back') {
    gate.entered = gate.entered.slice(0, -1);
    gate.feedback.textContent = '';
    renderPin(gate);
    return;
  }
  if (/^\d$/.test(key) && gate.entered.length < 4) {
    gate.entered += key;
    renderPin(gate, gate.entered.length - 1);

    if (gate.entered.length === 4) {
      if (gate.entered === gate.code) {
        gate.feedback.textContent = 'Верно!';
        launchConfetti(gate.isLove);
        setTimeout(() => {
          gate.entered = '';
          renderPin(gate);
          gate.feedback.textContent = '';
          goToScreen(gate.nextIdx);
        }, 420);
      } else {
        gate.feedback.textContent = 'Неправильно, попробуй ещё раз';
        gate.wrap.classList.remove('shake');
        void gate.wrap.offsetWidth;
        gate.wrap.classList.add('shake');
        setTimeout(() => {
          gate.entered = '';
          renderPin(gate);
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

document.getElementById('keypad2').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-key]');
  if (!btn) return;
  handlePinKey(btn.dataset.key);
});

window.addEventListener('keydown', (e) => {
  const screenId = screens[currentScreenIdx];
  if (pinGates[screenId]) {
    if (/^\d$/.test(e.key)) handlePinKey(e.key);
    else if (e.key === 'Backspace') handlePinKey('back');
    else if (e.key === 'Escape') handlePinKey('clear');
  } else if (screenId.startsWith('slide-')) {
    if (e.key === 'ArrowRight' && !(screenId === 'slide-6' && !allMemoriesViewed())) goToScreen(currentScreenIdx + 1);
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
const viewedMemories = new Set([0]);
const slide6NextBtn = document.querySelector('#slide-6 [data-next]');

function allMemoriesViewed() {
  return viewedMemories.size >= memories.length;
}

function updateSlide6NextBtn() {
  if (!slide6NextBtn) return;
  if (allMemoriesViewed()) {
    slide6NextBtn.disabled = false;
    slide6NextBtn.textContent = 'Дальше →';
  } else {
    slide6NextBtn.disabled = true;
    slide6NextBtn.textContent = `Посмотри все (${viewedMemories.size}/${memories.length})`;
  }
}

function renderMemory(direction = 0) {
  const inner = document.getElementById('memoryContent');
  const tag = document.getElementById('memoryTag');
  const text = document.getElementById('memoryText');
  const dotsWrap = document.getElementById('memoryDots');

  if (direction !== 0) {
    inner.style.opacity = '0';
    inner.style.transform = `translateX(${direction * -26}px)`;
  }

  viewedMemories.add(memIdx);
  updateSlide6NextBtn();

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
