# تحدي سرعة البديهة — مشروع أندرويد (Capacitor + AdMob)

## البنية الحالية
```
reflex-game/
├── www/                 ← ملفات اللعبة (webDir في Capacitor)
│   ├── index.html
│   ├── css/main.css
│   ├── js/audio.js      ← مؤثرات صوتية Web Audio (بدون ملفات)
│   ├── js/ads.js        ← AdMob حقيقي + محاكاة fallback في المتصفح
│   ├── js/script.js     ← 3 أوضاع لعب
│   └── assets/
├── capacitor.config.ts  ← appId: com.reflexgame.app ، webDir: www
├── package.json         ← Capacitor 9.1.1 + @capacitor-community/admob 9.0.0
├── android/             ← (تُنشأ بـ npx cap add android — لم تُنفذ بعد)
└── README-ANDROID.md    ← هذا الملف
```

## ما تم إنجازه فعلياً
- [x] إنشاء `www/` ونقل اللعبة إليه (index.html/ css/ js/ assets/)
- [x] تحديث `www/js/ads.js` لاستخدام `@capacitor-community/admob` مع أرقام Google التجريبية الرسمية + fallback محاكاة في المتصفح
- [x] `capacitor.config.ts` + `package.json` بإصدارات رسمية (Capacitor 9 / AdMob 9)
- [ ] منصة أندرويد — `npx cap add android` (انظر الخطوة 1)
- [ ] إضافة APP_ID في AndroidManifest.xml (انظر الخطوة 2)
- [ ] توليد APK

> ملاحظة مهمة: التثبيت الأخير (`npm install`) تم في `C:\Users\anwar01\package.json` (الجذر) — لا داخل `reflex-game`. عند التنفيذ من داخل المجلد سيُثبّت محلياً بشكل صحيح. يُنصح بحذف تبعيات Capacitor من الجذر لاحقاً لتجنب الالتباس.

---

## الخطوات المتبقية لتوليد الـ APK

### المتطلبات
- Node.js 20+ و npm
- JDK 17+ (مطلوب لـ Capacitor 9 / Android Gradle)
- Android Studio (مع Android SDK + Platform Tools) — أو من سطر الأوامر: SDK command-line tools + `ANDROID_HOME`

### 1) إنشاء منصة أندرويد والمزامنة
```powershell
cd C:\Users\anwar01\reflex-game
npm install
npx cap add android
npx cap sync android
npx cap open android    # يفتح Android Studio (اختياري)
```

### 2) تفعيل AdMob (App ID)
افتح `android/app/src/main/AndroidManifest.xml` وأضف **داخل `<application>`**:

```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-3940256099942544~3347511713" />
```
هذا هو App ID التجريبي الرسمي من Google (للاختبار فقط).

**لاحقاً (حسابك الحقيقي):** سجّل تطبيقك في https://admob.google.com
→ Apps → Add app → احصل على **App ID** بصيغة `ca-app-pub-XXXX~YYYY` وضعها مكان الرقم أعلاه،
ثم استبدل في `www/js/ads.js`:
- `REWARDED_AD_ID` برقم وحدة المكافأة الحقيقية
- `INTERSTITIAL_AD_ID` برقم وحدة البيني الحقيقية

(تعليمات عربية مفصّلة داخل `www/js/ads.js` في الأعلى.)

### 3) بناء Debug APK (للتثبيت على هاتفك)
```powershell
cd C:\Users\anwar01\reflex-game\android
.\gradlew assembleDebug
```
الناتج:
```
android/app/build/outputs/apk/debug/app-debug.apk
```
انسخه إلى الهاتف وثبّته (فعّل "تثبيت من مصادر غير معروفة" إن لزم).

بديل من الجذر:
```powershell
cd C:\Users\anwar01\reflex-game
npm run cap:sync
npm run cap:run   # يبني + يثبّت على جهاز/محاكي موصول
```

### 4) بناء Release APK/AAB موقع (لنشر Google Play)
1. أنشئ keystore:
   ```powershell
   keytool -genkeypair -v -keystore reflex-game-release.keystore -alias reflexgame -keyalg RSA -keysize 2048 -validity 10000
   ```
   (احفظ كلمة المرور في مكان آمن — بدونها لا يمكنك تحديث التطبيق أبداً)
2. في `android/app/build.gradle` أضف signingConfig + `signingConfig signingConfigs.release`
   (أو ارفع عبر Android Studio: Build → Generate Signed Bundle/APK)
3. البناء:
   ```powershell
   cd android
   .\gradlew assembleRelease   # APK موقع → app/build/outputs/apk/release/
   .\gradlew bundleRelease     # AAB لـ Google Play → app/build/outputs/bundle/release/
   ```

### 5) اختبار الإعلانات
- قبل النشر: استخدم جهاز اختبار حقيقي أو محاكي مع أرقام Google التجريبية (كما هو مهيأ).
- لا تضغط على إعلاناتك الحقيقية أبداً (ينتهك سياسات AdMob وقد يعلّق الحساب).
- أضف معرّف جهازك كـ Test Device في AdMob عند الانتقال للحساب الحقيقي.

---

## أوضاع اللعب (داخل www)
1. **تحدي الألوان (Stroop):** كلمة عربية بلون مختلف — اضغط لون الخط الصحيح.
2. **الهدف السريع:** دوائر خضراء (اضغط) وحمراء (تجنّب).
3. **اختبار رد الفعل:** أحمر → أخضر فجأة؛ يُقاس بـ ms.

النقاط، الصعوبة المتدرجة 1–5، أعلى نتيجة `localStorage`، مؤثرات صوتية برمجية، ووضع ليلي — كلها تعمل داخل `www/js/script.js` + `audio.js`.
