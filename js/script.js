/* ============================================================
   reflex-game — js الرئيسي (التحكم، المنطق، واجهة المستخدم)
   يدعم 3 أوضاع لعب، نظام نقاط، صعوبة متصاعدة، صوت مبرمج،
   محاكاة إعلان، الوضع الليلي، والـ mobile-first.
   ============================================================ */

(() => {
  // ================ ثوابت اللعبة ================
  const COLORS = [
    { name: 'أحمر', class: 'red', value: '#ef4444' },
    { name: 'أخضر', class: 'green', value: '#22c55e' },
    { name: 'أزرق', class: 'blue', value: '#3b82f6' },
    { name: 'أصفر', class: 'yellow', value: '#f59e0b' },
    { name: 'برتقالي', class: 'orange', value: '#f97316' },
    { name: 'بنفسجي', class: 'purple', value: '#a855f7' },
  ];

  const DIFFICULTY_SETTINGS = {
    1: { time: 3.5,  targetDuration: 1.0, reactionDelay: 2.5, targetCount: 4 },
    2: { time: 3.0,  targetDuration: 0.85, reactionDelay: 2.0, targetCount: 5 },
    3: { time: 2.5,  targetDuration: 0.7, reactionDelay: 1.5, targetCount: 6 },
    4: { time: 2.0,  targetDuration: 0.6, reactionDelay: 1.2, targetCount: 7 },
    5: { time: 1.5,  targetDuration: 0.5, reactionDelay: 1.0, targetCount: 8 },
  };

  // ================ الحالة العامة (State) ================
  const State = {
    mode: null,          // 'stroop' | 'target' | 'reaction'
    isActive: false,
    isPaused: false,
    score: 0,
    highScore: 0,
    lives: 3,
    difficulty: 1,
    extraLives: 0,       // من الإعلانات
    timer: null,
    startTime: 0,
    roundStartTime: 0,
    currentWord: null,
    currentColor: null,
    targets: [],         // عناصر DOM للهدف السريع
    waitingForReaction: false,
    reactionStart: 0,
    bestReaction: Infinity,

    // العناصر
    display: null,
    scoreEl: null,
    highScoreEl: null,
    livesEl: null,
    nightToggle: null,
    toast: null,
    backBtn: null,
    retryBtn: null,
    adBtn: null,
    menuSection: null,
    gameContainer: null,
  };

  // ================ دوال مساعدة ================
  function $(id) { return document.getElementById(id); }
  function show(el) { el && el.classList.remove('hidden'); }
  function hide(el) { el && el.classList.add('hidden'); }

  function saveHighScore() {
    try {
      localStorage.setItem('reflexGame_highScore', String(State.highScore));
    } catch (_) {}
  }

  function loadHighScore() {
    try {
      const v = localStorage.getItem('reflexGame_highScore');
      if (v) State.highScore = parseInt(v, 10);
    } catch (_) {}
  }

  function loadExtraLives() {
    try {
      const v = localStorage.getItem('reflexGame_extraLife');
      State.extraLives = parseInt(v || '0', 10);
    } catch (_) {}
  }

  function saveExtraLives() {
    try {
      localStorage.setItem('reflexGame_extraLife', String(State.extraLives));
    } catch (_) {}
  }

  function showToast(msg, duration = 2500) {
    State.toast.textContent = msg;
    State.toast.classList.add('show');
    setTimeout(() => State.toast.classList.remove('show'), duration);
  }

  function updateUI() {
    State.scoreEl.textContent = `النقاط: ${State.score}`;
    State.highScoreEl.textContent = `أعلى نتيجة: ${State.highScore}`;
    State.livesEl.textContent = `❤️ ${State.lives}`;
  }

  function playSFX(name) {
    if (window.SFX && typeof window.SFX[name] === 'function') window.SFX[name]();
  }

  function getDifficultySettings() {
    return DIFFICULTY_SETTINGS[Math.min(State.difficulty, 5)];
  }

  // ================ التنقل بين الشاشات ================
  function showMenu() {
    State.mode = null;
    State.isActive = false;
    clearInterval(State.timer);
    hide(State.gameContainer);
    show(State.menuSection);
    State.adBtn.style.display = 'none';
    updateUI();
  }

  function startGame(mode) {
    State.mode = mode;
    State.isActive = true;
    State.isPaused = false;
    State.score = 0;
    State.lives = 3 + State.extraLives;
    State.difficulty = 1;
    State.bestReaction = Infinity;
    State.extraLives = 0;
    saveExtraLives();

    hide(State.menuSection);
    show(State.gameContainer);
    State.adBtn.style.display = 'block';
    State.display.innerHTML = '';
    State.display.className = 'game-active ' + mode;
    updateUI();

    if (mode === 'stroop') initStroop();
    else if (mode === 'target') initTarget();
    else if (mode === 'reaction') initReaction();
  }

  // ================ 1. تحدي الألوان (Stroop) ================
  function initStroop() {
    const settings = getDifficultySettings();
    State.display.innerHTML = `
      <div id="stroop-word" class="stroop-word"></div>
      <div id="stroop-timer" class="stroop-timer"></div>
      <div id="stroop-buttons" class="stroop-buttons"></div>
    `;

    const wordEl = State.display.querySelector('#stroop-word');
    const timerEl = State.display.querySelector('#stroop-timer');
    const btnContainer = State.display.querySelector('#stroop-buttons');

    // إنشاء أزرار الألوان
    COLORS.forEach(c => {
      const btn = document.createElement('button');
      btn.className = 'stroop-btn ' + c.class;
      btn.textContent = c.name;
      btn.style.background = c.value;
      btn.dataset.color = c.class;
      btn.addEventListener('click', () => handleStroopClick(c.class, wordEl, timerEl, btnContainer));
      btnContainer.appendChild(btn);
    });

    nextStroopRound(wordEl, timerEl);
  }

  function nextStroopRound(wordEl, timerEl) {
    if (!State.isActive) return;

    const settings = getDifficultySettings();

    // اختيار كلمة ولون مختلفين عشوائياً
    const wordIdx = Math.floor(Math.random() * COLORS.length);
    let colorIdx = Math.floor(Math.random() * COLORS.length);
    while (colorIdx === wordIdx) colorIdx = Math.floor(Math.random() * COLORS.length);

    State.currentWord = COLORS[wordIdx];
    State.currentColor = COLORS[colorIdx];

    wordEl.textContent = State.currentWord.name;
    wordEl.style.color = State.currentColor.value;
    wordEl.className = 'stroop-word';

    // مؤقت العد التنازلي
    let remaining = settings.time;
    State.roundStartTime = Date.now();

    clearInterval(State.timer);
    State.timer = setInterval(() => {
      if (!State.isActive || State.isPaused) return;
      remaining -= 0.1;
      timerEl.textContent = `⏱ ${remaining.toFixed(1)}ث`;
      timerEl.style.color = remaining <= 1.0 ? 'var(--red)' : 'var(--accent)';

      if (remaining <= 0) {
        clearInterval(State.timer);
        handleStroopTimeout();
      }
    }, 100);
  }

  function handleStroopClick(clickedColor, wordEl, timerEl, btnContainer) {
    if (!State.isActive || State.isPaused) return;

    const correct = (clickedColor === State.currentColor.class);
    const reactionTime = (Date.now() - State.roundStartTime) / 1000;

    clearInterval(State.timer);

    if (correct) {
      const basePoints = 10;
      const timeBonus = Math.max(0, Math.floor((getDifficultySettings().time - reactionTime) * 5));
      const diffBonus = State.difficulty * 5;
      const gained = basePoints + timeBonus + diffBonus;
      State.score += gained;

      wordEl.textContent = '✓';
      wordEl.style.color = 'var(--green)';
      playSFX('success');
      showToast(`+${gained} نقطة! (${reactionTime.toFixed(2)}ث)`);
    } else {
      State.lives--;
      wordEl.textContent = '✗';
      wordEl.style.color = 'var(--red)';
      playSFX('error');
      showToast(`خطأ! اللون الصحيح: ${State.currentColor.name}`);
      updateUI();
      if (State.lives <= 0) return gameOver();
    }

    // زيادة الصعوبة كل 5 نقاط
    const newDiff = Math.min(5, Math.floor(State.score / 50) + 1);
    if (newDiff > State.difficulty) {
      State.difficulty = newDiff;
      showToast(`🎉 مستوى الصعوبة: ${State.difficulty}!`);
    }

    setTimeout(() => nextStroopRound(wordEl, timerEl), 600);
  }

  function handleStroopTimeout() {
    if (!State.isActive) return;
    State.lives--;
    playSFX('error');
    showToast(`انتهى الوقت! اللون كان: ${State.currentColor.name}`);
    updateUI();
    if (State.lives <= 0) gameOver();
    else setTimeout(() => {
      const wordEl = State.display.querySelector('#stroop-word');
      const timerEl = State.display.querySelector('#stroop-timer');
      nextStroopRound(wordEl, timerEl);
    }, 800);
  }

  // ================ 2. الهدف السريع (Target) ================
  function initTarget() {
    const settings = getDifficultySettings();
    State.display.innerHTML = `
      <div id="target-hint">لمس الأخضر فقط — تجنب الأحمر!</div>
      <div id="target-score">النقاط: 0</div>
      <div id="target-stage" class="target-stage"></div>
    `;
    State.targets = [];
    spawnTargets();
  }

  function spawnTargets() {
    if (!State.isActive || State.isPaused) return;

    const stage = State.display.querySelector('#target-stage');
    const settings = getDifficultySettings();
    const count = settings.targetCount;

    // تنظيف الدورات السابقة
    State.targets.forEach(t => t.remove());
    State.targets = [];

    for (let i = 0; i < count; i++) {
      const isGreen = Math.random() < 0.6; // 60% أخضر، 40% أحمر
      const circle = document.createElement('div');
      circle.className = 'target-circle ' + (isGreen ? 'green' : 'red');
      circle.dataset.isGreen = isGreen;

      // أبعاد عشوائية
      const size = 45 + Math.random() * 30;
      circle.style.width = circle.style.height = `${size}px`;

      // مواضع عشوائية (داخل المرحلة مع هامش)
      const stageRect = stage.getBoundingClientRect();
      const maxX = stageRect.width - size - 10;
      const maxY = stageRect.height - size - 10;
      circle.style.left = `${10 + Math.random() * maxX}px`;
      circle.style.top = `${10 + Math.random() * maxY}px`;

      circle.addEventListener('click', () => handleTargetClick(circle, isGreen));
      stage.appendChild(circle);
      State.targets.push(circle);

      // إخفاء تلقائي بعد المدة المحددة
      setTimeout(() => {
        if (circle.parentNode && State.isActive) {
          circle.style.opacity = '0';
          circle.style.transform = 'scale(0.8)';
          setTimeout(() => circle.remove(), 200);
        }
      }, settings.targetDuration * 1000);
    }

    // جدولة الدفعة التالية
    const nextDelay = settings.targetDuration * 1000 + 300 + Math.random() * 400;
    State.timer = setTimeout(spawnTargets, nextDelay);
  }

  function handleTargetClick(circle, isGreen) {
    if (!State.isActive || State.isPaused) return;
    if (circle.dataset.clicked === 'true') return;
    circle.dataset.clicked = 'true';

    if (isGreen) {
      const gained = 10 * State.difficulty;
      State.score += gained;
      playSFX('success');
      circle.style.background = 'var(--green)';
      circle.style.boxShadow = '0 0 20px var(--green)';
      showToast(`+${gained} نقطة!`);
    } else {
      State.lives--;
      playSFX('error');
      circle.style.background = 'var(--red)';
      circle.style.boxShadow = '0 0 20px var(--red)';
      showToast('خطأ! دائرة حمراء');
      updateUI();
      if (State.lives <= 0) return gameOver();
    }

    // زيادة الصعوبة
    const newDiff = Math.min(5, Math.floor(State.score / 80) + 1);
    if (newDiff > State.difficulty) {
      State.difficulty = newDiff;
      showToast(`🎉 مستوى الصعوبة: ${State.difficulty}!`);
    }

    updateUI();
  }

  // ================ 3. اختبار رد الفعل (Reaction) ================
  function initReaction() {
    State.display.innerHTML = `
      <div id="reaction-stage" class="reaction-stage waiting"></div>
      <div id="reaction-result" class="hidden"></div>
      <div id="reaction-instructions">
        اضغط الشاشة عند تحول الخلفية إلى <span style="color:var(--green)">أخضر</span>.<br>
        لا تضغط أثناء اللون <span style="color:var(--red)">الأحمر</span>!
      </div>
    `;

    const stage = State.display.querySelector('#reaction-stage');
    const resultEl = State.display.querySelector('#reaction-result');

    stage.textContent = 'انتظر اللون الأخضر...';
    stage.classList.add('waiting');
    stage.classList.remove('ready');

    State.waitingForReaction = false;

    stage.addEventListener('click', () => handleReactionClick(stage, resultEl));
    scheduleNextReaction(stage, resultEl);
  }

  function scheduleNextReaction(stage, resultEl) {
    if (!State.isActive || State.isPaused) return;

    const settings = getDifficultySettings();
    const delay = settings.reactionDelay * 1000 + Math.random() * 1500;

    stage.textContent = 'انتظر...';
    stage.classList.add('waiting');
    stage.classList.remove('ready');
    State.waitingForReaction = false;

    State.timer = setTimeout(() => {
      if (!State.isActive) return;
      stage.textContent = 'اضغط الآن!';
      stage.classList.remove('waiting');
      stage.classList.add('ready');
      State.waitingForReaction = true;
      State.reactionStart = performance.now();
    }, delay);
  }

  function handleReactionClick(stage, resultEl) {
    if (!State.isActive || State.isPaused) return;

    if (!State.waitingForReaction) {
      // ضغط مبكر (أثناء الأحمر) — عقوبة
      State.lives--;
      playSFX('error');
      showToast('مبكر جداً! انتظر الأخضر');
      updateUI();
      if (State.lives <= 0) return gameOver();
      return;
    }

    // ضغط صحيح
    const ms = Math.round(performance.now() - State.reactionStart);
    State.waitingForReaction = false;
    clearTimeout(State.timer);

    const gained = Math.max(50, 200 - ms) * State.difficulty;
    State.score += gained;

    if (ms < State.bestReaction) State.bestReaction = ms;

    resultEl.textContent = `${ms} ms  |  +${gained} نقطة`;
    resultEl.classList.remove('hidden');
    playSFX('success');
    showToast(`سرعة رد الفعل: ${ms} ms`);

    // زيادة الصعوبة
    const newDiff = Math.min(5, Math.floor(State.score / 200) + 1);
    if (newDiff > State.difficulty) {
      State.difficulty = newDiff;
      showToast(`🎉 مستوى الصعوبة: ${State.difficulty}!`);
    }

    updateUI();

    setTimeout(() => {
      resultEl.classList.add('hidden');
      scheduleNextReaction(stage, resultEl);
    }, 1200);
  }

  // ================ نهاية اللعبة ================
  function gameOver() {
    State.isActive = false;
    clearInterval(State.timer);
    clearTimeout(State.timer);
    playSFX('gameOver');

    if (State.score > State.highScore) {
      State.highScore = State.score;
      saveHighScore();
      showToast(`🏆 رقم قياسي جديد: ${State.highScore}!`, 4000);
    } else {
      showToast(`انتهت اللعبة! النقاط: ${State.score}`, 3000);
    }

    updateUI();

    // إظهار زر إعادة المحاولة
    State.retryBtn.style.display = 'inline-flex';
  }

  // ================ الوضع الليلي / النهاري ================
  function toggleNightMode() {
    document.body.classList.toggle('night-mode');
    const isNight = document.body.classList.contains('night-mode');
    State.nightToggle.textContent = isNight ? 'الوضع النهاري' : 'الوضع الليلي';
    try {
      localStorage.setItem('reflexGame_nightMode', isNight ? '1' : '0');
    } catch (_) {}
  }

  function loadNightMode() {
    try {
      const v = localStorage.getItem('reflexGame_nightMode');
      if (v === '1') document.body.classList.add('night-mode');
    } catch (_) {}
  }

  // ================ زر الإعلان (مكافأة) ================
  function setupAdButton() {
    State.adBtn.addEventListener('click', () => {
      if (typeof window.showRewardedAd === 'function') {
        window.showRewardedAd(() => {
          State.extraLives++;
          saveExtraLives();
          if (State.isActive) {
            State.lives++;
            updateUI();
          }
          showToast('🎁 حصلت على قلب إضافي!');
          playSFX('success');
        });
      }
    });
  }

  // ================ التهيئة ================
  function init() {
    // العناصر
    State.display       = $('game-display');
    State.scoreEl       = $('score');
    State.highScoreEl   = $('high-score');
    State.livesEl       = $('lives');
    State.nightToggle   = $('night-mode-toggle');
    State.toast         = $('toast');
    State.backBtn       = $('back-btn');
    State.retryBtn      = $('retry-btn');
    State.adBtn         = $('ad-btn');
    State.menuSection   = $('menu');
    State.gameContainer = $('game-container');

    // الأحداث
    State.nightToggle.addEventListener('click', toggleNightMode);
    State.backBtn.addEventListener('click', showMenu);
    State.retryBtn.addEventListener('click', () => startGame(State.mode));

    // أزرار القائمة
    document.querySelectorAll('.game-mode[data-mode]').forEach(el => {
      el.addEventListener('click', () => startGame(el.dataset.mode));
    });

    // تحميل البيانات المحفوظة
    loadHighScore();
    loadExtraLives();
    loadNightMode();

    // تهيئة الصوت
    if (window.SFX) window.SFX.init();

    updateUI();
  }

  // ابدأ عند جاهزية DOM
  document.addEventListener('DOMContentLoaded', init);

  // تصدير للوصول من الكونسول / أدوات التطوير
  window.App = {
    State,
    startGame,
    showMenu,
    toggleNightMode,
  };
})();