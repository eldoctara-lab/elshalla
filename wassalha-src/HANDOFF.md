# ناولني (Wassalha) — HANDOFF

تطبيق نقل ملفات بين موبايل وموبايل على نفس الواي فاي (بدون نت)، ونسخة ويندوز.
applicationId ثابت: `eg.wassalha` — لا يتغير أبدًا، وإلا التحديث من داخل التطبيق يبوظ.

## اللي في الريبو

- `android/` — مشروع الأندرويد كامل: `src/eg/wassalha/*.java`، `assets/` (الواجهة HTML/CSS/JS)، `res/`، `libs/` (Start.io ads)، `AndroidManifest.xml`، `build.sh`.
- `windows/` — مشروع الإلكترون: `main.js` (العملية الرئيسية)، `preload.js`، `assets/` (نفس واجهة الأندرويد)، `installer.nsi`، `package.json`.
- `../wassalha/` — ملفات النشر: `Wassalha.apk` و `version.json` (دي اللي GitHub Pages بيقدمها).

**الـkeystore مش في الريبو** (سر). تفاصيله تحت.

## بناء الأندرويد

محتاج JDK + Android SDK (build-tools فيه `aapt2` و `d8` و `zipalign` و `apksigner`) + `android.jar` (API 34) + `ecj.jar`.

```bash
cd android
SDK=/path/to/sdk bash build.sh          # SDK لازم يكون فيه android-14 (build-tools) و android-34/android.jar
```

`build.sh` بيعمل: aapt2 compile → aapt2 link → ecj (javac) → d8 → zip + zipalign → apksigner.
الناتج: `build/Wassalha.apk`.

قبل كل نسخة جديدة غيّر في `AndroidManifest.xml`:
```
android:versionCode="N+1"
android:versionName="6.0.X"
```

اختبارات جافا (اختياري):
```bash
java -jar $SDK/ecj.jar -source 1.8 -target 1.8 -nowarn -cp build/classes -d /tmp/tcls test/*.java
java -cp /tmp/tcls:build/classes OfferTest && java -cp /tmp/tcls:build/classes P2pTest
```

## الـkeystore — مهم جدًا

التطبيق بيتحدّث من جوه نفسه، وبيرفض أي APK توقيعه مختلف. يعني **لازم نفس الـkeystore للأبد**.

- alias: `wassalha` · storepass/keypass: `wassalha2026` (موجودة في `build.sh`، والسكربت بيولّد keystore جديد لو مش موجود — متخليهوش يعمل كده في نسخة حقيقية).
- البصمة: SHA-256 `5afb3ae17032954f1a8c82aa2f2a2dfc15621cf15c0ab5fe32df33560398e575`.
- لو الـkeystore ضاع، أي نسخة جديدة لازم تتنزل يدويًا (التحديث الذاتي هيرفضها للأبد).
- اطلبه من محمد أو خزّنه في vault/مكان خاص. متحطّهوش في ريبو عام.

## بناء ويندوز

محتاج Node + Electron + makensis (NSIS) + 7z.

```bash
cd windows
npm install                       # electron + electron-builder deps
cp assets/* dist/Wassalha/resources/app/assets/    # لو dist موجود من نسخة سابقة
NSISDIR=/usr/share/nsis makensis -V2 installer.nsi # ~100 ثانية
7z a -t7z -mx=5 -mmt=4 -p123456 -mhe=on dist/Wassalha-X-win.7z ./dist/Wassalha
```
الناتج: `dist/Wassalha-Setup.exe` و `dist/Wassalha-X-win.7z` (باسورد 123456).

اختبار سريع للواجهة (سكرين شوتس):
```bash
xvfb-run -a node_modules/.bin/electron /tmp/wintest5.js
```

## النشر (كل نسخة)

1. **APK**: انسخه على `wassalha/Wassalha.apk` في الريبو، واعمل commit + push على `main`.
2. **tag** لكل نسخة عشان jsDelivr يخدم ملف ثابت مش بيتغير:
   `git tag wassalha-6.0.X && git push origin wassalha-6.0.X` (أو اعمل release بالـtag ده وارفع الـAPK كـasset — أبسط).
3. **release asset** (مرآة 2):
   `POST https://api.github.com/repos/eldoctara-lab/elshalla/releases` بـ`tag_name` ثم ارفع الـAPK:
   `POST https://uploads.github.com/repos/eldoctara-lab/elshalla/releases/<RID>/assets?name=Wassalha.apk`
4. **version.json** في `wassalha/version.json`:
```json
{
  "versionCode": N,
  "versionName": "6.0.X",
  "apk": "https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@wassalha-6.0.X/wassalha/Wassalha.apk",
  "mirrors": [
    "https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@wassalha-6.0.X/wassalha/Wassalha.apk",
    "https://github.com/eldoctara-lab/elshalla/releases/download/wassalha-6.0.X/Wassalha.apk",
    "https://eldoctara-lab.github.io/elshalla/wassalha/Wassalha.apk"
  ],
  "md5": "<md5 الـAPK>",
  "size": <bytes>,
  "winVersion": "6.0.X",
  "winUrl": "https://github.com/eldoctara-lab/elshalla/releases/tag/wassalha-win-6.0.X",
  "notes": "سطرين لمحمد"
}
```
5. ويندوز: release بـtag `wassalha-win-6.0.X` وارفع `Wassalha-Setup.exe` و `Wassalha-X-win.7z`.

**ترتيب المصادر في التطبيق**: بيقرا version.json من jsDelivr ثم raw.githubusercontent ثم GitHub Pages، وبياخد **أعلى versionCode** بينهم (لأن كاش `@main` عند jsDelivr ممكن يفضل قديم ~12 ساعة). وبعدين بينزّل من `mirrors` بالترتيب وبيتحقق من نفس الـmd5 قبل التثبيت. لو كلهم فشلوا الرسالة بتقول السبب: مفيش نت / السيرفر مش راد / الملف مش مطابق.

## التحقق (إلزامي قبل ما تقول خلصت)

```bash
curl -s "https://raw.githubusercontent.com/eldoctara-lab/elshalla/main/wassalha/version.json" | head -c 200
curl -sL -o /tmp/a.apk "https://cdn.jsdelivr.net/gh/eldoctara-lab/elshalla@wassalha-6.0.X/wassalha/Wassalha.apk"
md5sum /tmp/a.apk && stat -c%s /tmp/a.apk
$SDK/android-14/aapt2 dump badging /tmp/a.apk | head -1     # versionCode لازم يطابق
$SDK/android-14/apksigner verify --print-certs /tmp/a.apk   # البصمة لازم تفضل 5afb3ae1…
```
متقولش رقم md5 من غير ما تنزّل الملف فعلاً وتقيسه.

## التوكن

الدفع محتاج GitHub token لـ`eldoctara-lab` بصلاحية `repo` (و`contents:write`). التوكن مش في الريبو — لازم محمد يطلع واحد جديد من إعدادات GitHub بتاعته ويديه للوكيل، أو الوكيل يشتغل من خلال حسابه في المتصفح.

## نقط مهمة

- ممنوع تحط APK في رسالة للمستخدم — ابعت رقم النسخة والـmd5 واللينك.
- الإعلانات Start.io على الشاشة الرئيسية بس، وممنوع أي إعلان وسط النقل أو على شاشة الاستقبال.
- أي رسالة خطأ لازم تقول للمستخدم الخطوة الجاية.
- الشاشات: الرئيسية / الإرسال / الاستقبال / السجل / الإعدادات / التحديث — كلها في `assets/index.html` + `app.js` + `style.css`، والجافا بتوصلها بـ`@JavascriptInterface` عبر `window.on*`.
