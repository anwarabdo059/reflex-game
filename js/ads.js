/* ============================================================
   محاكاة الإعلان — جاهزة لربط AdMob لاحقاً
   الواجهة: showRewardedAd(callback)
   استبدل جسم الدالة بتنفيذ AdMob الحقيقي (Capacitor / Cordova)
   عند النشر في متجر Google Play.
   ============================================================ */

function showRewardedAd(onReward) {
  const btn = document.getElementById('ad-btn');
  if (!btn) return;

  // وضع التحميل على الزر (للمحاكاة فقط — ~2.5 ثانية)
  const originalText = btn.textContent;
  btn.disabled = true;
  btn.classList.add('loading');
  btn.textContent = 'جارٍ عرض الإعلان…';

  // محاكاة عرض إعلاني لمدة 2.5 ثانية
  setTimeout(() => {
    btn.disabled = false;
    btn.classList.remove('loading');
    btn.textContent = originalText;

    // مكافأة اللاعب بفرصة إضافية
    if (typeof onReward === 'function') onReward();

    // عرض رسالة شكر (toast)
    showToast('تمت المكافأة! حصلت على فرصة إضافية 🎉');
    if (window.SFX) SFX.success();
  }, 2500);
}

// زر الإعلان يربط الدالة على القائمة الرئيسية
document.addEventListener('DOMContentLoaded', () => {
  const adBtn = document.getElementById('ad-btn');
  if (adBtn) {
    adBtn.addEventListener('click', () => showRewardedAd(() => {
      // عند الحصول على مكافأة: يمكن التوسّع هنا (نقاط إضافية، إعادة محاولة...)
      grantExtraLife();
    }));
  }
});

/**
 * منح اللاعب فرصة إضافية — تُستدعى بعد مشاهدة الإعلان.
 * تُخزَّن في localStorage وتنعكس في الحالة الحالية إن كانت اللعبة جارية.
 */
function grantExtraLife() {
  try {
    const KEY = 'reflexGame_extraLife';
    const cur = parseInt(localStorage.getItem(KEY) || '0', 10);
    const next = cur + 1;
    localStorage.setItem(KEY, String(next));

    // إن كانت الجولة الحالية نشطة، تفعيل الفرصة الإضافية فوراً
    if (typeof App !== 'undefined' && App && App.state && App.state.lives !== undefined) {
      App.state.lives += 1;
      updateLivesUI();
    }
  } catch (_) {
    // localStorage غير متاح — تجاهل بأمان
  }
}

// 헬per: تحديث واجهة الأرواح إن وُجد عنصرها
function updateLivesUI() {
  const el = document.getElementById('lives');
  const count = (typeof App !== 'undefined' && App && App.state) ? App.state.lives : null;
  if (el && count !== null) {
    el.textContent = 'قلوب: ' + count;
  }
}
