# وصّلها — Wassalha (ملفات المصدر والبناء)

تطبيق أندرويد لنقل الملفات من موبايل لموبايل، من غير نت (سيرفر HTTP محلي + WebView).

## اللي جوه
- `src/eg/wassalha/Server.java` — سيرفر HTTP مكتوب Java عادي (بدون أي API أندرويد):
  بيخدم واجهة التطبيق من assets، وبيعمل مسار المشاركة (`/api/info`, `/api/progress`, `/f`, `/api/send`)
  مع دعم `Range` (استكمال النقل) و CORS.
- `src/eg/wassalha/MainActivity.java` — طبقة أندرويد: WebView، اختيار ملفات (SAF)، كاميرا،
  تنزيل بيكمّل من مكانه ويحفظ في التنزيلات/Wassalha عبر MediaStore.
- `assets/` — الواجهة (HTML/CSS/JS مصرية) + مولّد QR (`qrcode.js`) + قارئ QR (`jsQR.js`).
- `keystore.jks` — مفتاح التوقيع (alias: wassalha / pass: wassalha2026). **مهم جدًا للاحتفاظ به**:
  أي تحديث لازم يتوقّع بنفس المفتاح.
- `build/Wassalha.apk` — آخر نسخة مبنية وموقّعة.

## البناء من غير Android Studio
محتاج: JDK 11+، وأدوات أندرويد (build-tools + platform android.jar).
```bash
export SDK=/path/to/sdk     # فيه android-14 (build-tools 34) و android-34/android.jar
./build.sh
```
الخطوات اللي بيعملها السكربت: aapt2 compile → aapt2 link → ecj (javac) → d8 → zipalign → apksigner.
(استخدمت `ecj.jar` بدل `javac` لأن البيئة اللي اتبنى فيها مكان فيه JDK كامل؛ لو عندك JDK عادي استبدل السطر.)

## النشر
الـ APK والموقع على: https://eldoctara-lab.github.io/wassalha/
نسخة التطبيق الحالية: 1.0 (versionCode 1).

## الصور والأيقونة (مصدر واحد)
كل صور التطبيق بتتولد من ملف واحد: `artwork/icon-1024.png`
```bash
python3 make-artwork.py            # أو: python3 make-artwork.py path/to/new-icon.png
./build.sh
```
بيولّد: mipmap-mdpi/hdpi/xhdpi/xxhdpi/xxxhdpi (48/72/96/144/192) + ic_launcher_round +
ic_launcher_foreground (للأدابتيف) + assets/icon.png (شعار جوه التطبيق) + assets/splash.jpg (شاشة الفتح).
الاسم في مكان واحد: `assets/brand.js` (وللعرض: `res/values/strings.xml`).
