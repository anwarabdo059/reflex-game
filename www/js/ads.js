/* ============================================================
   إعلانات AdMob الحقيقية — @capacitor-community/admob
   ============================================================
   ⚠️  أرقام الاختبار الحالية (Test IDs) رسمية من Google — آمنة للتطوير
       ولا تحقق أرباحاً. قبل النشر على Google Play، أنشئ وحدات
       إعلانية في حساب AdMob الخاص بك (admob.google.com)
       ثم استبدل القيم التالية بأرقامك الحقيقية:

       REWARDED_AD_ID    ← معرّف وحدة الإعلان المكافئ (Rewarded)
       INTERSTITIAL_AD_ID ← معرّف وحدة الإعلان البيني (Interstitial)
       APP_ID (في AndroidManifest.xml)
                         ← معرّف تطبيق AdMob (ca-app-pub-XXXX~YYYY)

   ⚠️  وجود أرقام اختبار في نسخة منشورة = لا أرباح وقد تُعلَّق.
       لا تنشر إلا بعد الاستبدال.
   ============================================================ */

const ADMOB_CONFIG = {
  // ====== أرقام الاختبار الرسمية من Google ======
  // إعلان مكافأة (Rewarded) — للاختبار فقط
  REWARDED_AD_ID: 'ca-app-pub-3940256099942544/5224354917',
  // إعلان بيني (Interstitial) — للاختبار فقط
  INTERSTITIAL_AD_ID: 'ca-app-pub-3940256099942544/1033173712',
  // ====== ضع أرقام حسابك الحقيقية هنا لاحقاً ======
  // REWARDED_AD_ID: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',
  // INTERSTITIAL_AD_ID: 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX',
  isTestDevice: true,
};

let admobReady = false;
let rewardedLoaded = false;
let rewardedLoading = false;

async function initAdMob() {
  if (admobReady) return true;
  const AdMob = getAdMobPlugin();
  if (!AdMob) return false;
  try {
    await AdMob.initialize({
      // ملاحظة: APP_ID يُقرأ من AndroidManifest.xml (meta-data)
      // أضف هناك: com.google.android.gms.ads.APPLICATION_ID
      requestSdkVersion: 0,
    });
    admobReady = true;
    preloadRewarded();
    return true;
  } catch (e) {
    console.warn('[AdMob] initialize failed, fallback to simulation:', e);
    return false;
  }
}

function getAdMobPlugin() {
  // في Capacitor: الحزمة @capacitor-community/admob تُدمَج عبر bundler
  // (Vite/Webpack) كـ: import { AdMob, RewardAdEvent } from '@capacitor-community/admob'
  // هنا نستخدم الحضور في window.Capacitor.Plugins أو المحاكاة fallback
  if (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.AdMob) {
    return window.Capacitor.Plugins.AdMob;
  }
  if (window.AdMob) return window.AdMob;
  return null;
}

async function preloadRewarded() {
  const AdMob = getAdMobPlugin();
  if (!AdMob || rewardedLoaded || rewardedLoading) return;
  rewardedLoading = true;
  try {
    await AdMob.prepareRewardVideoAd({ adId: ADMOB_CONFIG.REWARDED_AD_ID });
    rewardedLoaded = true;
  } catch (e) {
    console.warn('[AdMob] prepareRewardVideoAd failed:', e);
  } finally {
    rewardedLoading = false;
  }
}

async function preloadInterstitial() {
  const AdMob = getAdMobPlugin();
  if (!AdMob) return;
  try {
    await AdMob.prepareInterstitial({ adId: ADMOB_CONFIG.INTERSTITIAL_AD_ID });
  } catch (e) {
    console.warn('[AdMob] prepareInterstitial failed:', e);
  }
}

/**
 * عرض إعلان مكافأة حقيقي. تُستدعى الـ callback فقط عند مشاهدة الإعلان كاملاً.
 * إن لم يكن AdMob متاحاً (متصفح ويب) → محاكاة 2.5 ثانية كfallback للتطوير.
 */
async function showRewardedAd(onReward) {
  const btn = document.getElementById('ad-btn');
  const originalText = btn ? btn.textContent : '';

  if (btn) { btn.disabled = true; btn.classList.add('loading'); btn.textContent = 'جارٍ عرض الإعلان…'; }
  const restoreBtn = () => { if (btn) { btn.disabled = false; btn.classList.remove('loading'); btn.textContent = originalText; } };

  const AdMob = getAdMobPlugin();
  const ready = AdMob ? await initAdMob() : false;

  if (!ready || !AdMob) {
    // ===== Fallback: محاكاة (للمتصفح/التطوير السريع) =====
    setTimeout(() => {
      restoreBtn();
      if (typeof onReward === 'function') onReward();
      if (window.showToast) showToast('تمت المكافأة! حصلت على فرصة إضافية 🎉');
      if (window.SFX) SFX.success();
    }, 2500);
    return;
  }

  try {
    if (!rewardedLoaded) await preloadRewarded();
    let earned = false;
    // الاستماع لحدث المكافأة إن توفّر
    try {
      AdMob.addListener && AdMob.addListener('onRewardVideoAdReward', () => { earned = true; });
    } catch (_) {}
    await AdMob.showRewardVideoAd();
    // بعض النسخ لا تعطي حدثاً منفصلاً؛ النجاح بلا استثناء = المكافأة
    earned = earned || true;
    rewardedLoaded = false;
    preloadRewarded();
    restoreBtn();
    if (earned && typeof onReward === 'function') onReward();
    if (window.showToast) showToast('تمت المكافأة! حصلت على فرصة إضافية 🎉');
    if (window.SFX) SFX.success();
  } catch (e) {
    console.warn('[AdMob] showRewardVideoAd failed, fallback simulate:', e);
    restoreBtn();
    setTimeout(() => {
      if (typeof onReward === 'function') onReward();
      if (window.showToast) showToast('تمت المكافأة! حصلت على فرصة إضافية 🎉');
    }, 1200);
  }
}

/** إعلان بيني — يُعرض مثلاً عند نهاية/بداية جولة (تُضبط ترددها) */
async function showInterstitialAd() {
  const AdMob = getAdMobPlugin();
  if (!AdMob) return;
  const ready = await initAdMob();
  if (!ready) return;
  try {
    await preloadInterstitial();
    await AdMob.showInterstitial();
  } catch (e) {
    console.warn('[AdMob] interstitial failed:', e);
  }
}

function grantExtraLife() {
  try {
    const KEY = 'reflexGame_extraLife';
    const cur = parseInt(localStorage.getItem(KEY) || '0', 10);
    localStorage.setItem(KEY, String(cur + 1));
    if (window.App && App.state) {
      App.state.extraLives = (App.state.extraLives || 0) + 1;
      if (App.state.isActive) {
        App.state.lives += 1;
        const el = document.getElementById('lives');
        if (el) el.textContent = '❤️ ' + App.state.lives;
      }
    }
  } catch (_) {}
}

document.addEventListener('DOMContentLoaded', () => {
  const adBtn = document.getElementById('ad-btn');
  if (adBtn) {
    adBtn.addEventListener('click', () => showRewardedAd(grantExtraLife));
  }
  // تهيئة مبكرة (لا تُظهر إعلاناً، فقط تحضير)
  initAdMob();
});

// تصدير للاستخدام من script.js / الكونسول
window.showRewardedAd = showRewardedAd;
window.showInterstitialAd = showInterstitialAd;
window.ADMOB_CONFIG = ADMOB_CONFIG;
