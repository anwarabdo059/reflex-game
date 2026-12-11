/**
 * مؤثرات صوتية برمجية (Web Audio API) — بدون أي ملفات خارجية
 * كل الأصوات مولّدة عبر مذبذبات oscillators، لذا تعمل مباشرة في المتصفحات الحديثة
 * بعد أول تفاعل لمسي (Requirement of AudioContext في أندرويد).
 */
const SFX = (() => {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let initialized = false;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.5;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    initialized = true;
    return ctx;
  }

  // صوت قصير (نغمة واحدة) مع إعدادات كسب (gain envelope)
  function tone({
    frequency = 440,
    frequencyEnd = null,
    duration = 0.15,
    type = 'sine',
    volume = 0.3,
    startAt = 0,
  } = {}) {
    if (!ensureContext() || muted) return;
    const t0 = ctx.currentTime + startAt;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (frequencyEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(frequencyEnd, 1), t0 + duration);
    }

    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.05);
  }

  // صوت خطأ (buzz منخفض)
  function error() {
    tone({ frequency: 160, frequencyEnd: 110, duration: 0.18, type: 'sawtooth', volume: 0.25 });
    tone({ frequency: 120, frequencyEnd: 90, duration: 0.22, type: 'square', volume: 0.18, startAt: 0.03 });
  }

  // صوت نجاح (نغمة صاعدة)
  function success() {
    tone({ frequency: 660, duration: 0.12, type: 'sine', volume: 0.25 });
    tone({ frequency: 880, duration: 0.15, type: 'sine', volume: 0.3, startAt: 0.08 });
  }

  // صوت ضغطة خفيفة
  function tap() {
    tone({ frequency: 500, duration: 0.07, type: 'sine', volume: 0.2 });
  }

  // تنبيه سريع (بداية لعبة)
  function alertBeep() {
    tone({ frequency: 880, duration: 0.12, type: 'square', volume: 0.2 });
  }

  // لحن نهاية اللعبة (ثلاث نغمات هابطة)
  function gameOver() {
    tone({ frequency: 523, duration: 0.15, type: 'triangle', volume: 0.3 });
    tone({ frequency: 392, duration: 0.15, type: 'triangle', volume: 0.3, startAt: 0.16 });
    tone({ frequency: 262, duration: 0.3, type: 'triangle', volume: 0.35, startAt: 0.32 });
  }

  return {
    init: ensureContext,
    tone,
    error,
    success,
    tap,
    alertBeep,
    gameOver,
    toggleMute() {
      muted = !muted;
      if (masterGain) masterGain.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted: () => muted,
    isInitialized: () => initialized,
  };
})();

// السماح بتشغيل AudioContext بعد أول لمسة في أندرويد
document.addEventListener('touchstart', () => SFX.init(), { once: true, passive: true });
document.addEventListener('click', () => SFX.init(), { once: true, passive: true });
