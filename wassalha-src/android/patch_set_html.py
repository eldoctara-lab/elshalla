import re

# ---------------- index.html: full settings screen ----------------
p = 'assets/index.html'
s = open(p, encoding='utf-8').read()
start = s.index('  <section id="settings" class="screen">')
end = s.index('</div>\n<div id="toast" class="toast hidden"></div>')
new_settings = '''  <section id="settings" class="screen">
    <button class="back" data-go="home">‹ رجوع</button>
    <h2>الإعدادات</h2>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>الملف الشخصي</b><small>اسمك واسم جهازك اللي بيظهر لصاحبك</small></div></div>
      <div class="prof">
        <div class="avatar" id="profPhoto">؟</div>
        <button class="btn ghost small2" id="profPhotoBtn">صورة</button>
      </div>
      <input id="profName" class="input" placeholder="اسمك" autocomplete="off">
      <input id="profDevice" class="input" placeholder="اسم الجهاز" autocomplete="off" style="margin-top:8px">
      <button class="btn primary small2" id="profSave">حفظ</button>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>مكان الحفظ</b><small id="saveDir">التنزيلات / Wassalha</small></div></div>
      <button class="btn ghost small2" id="pickSaveDir">اختار مجلد</button>
      <button class="btn ghost small2" id="resetSaveDir">رجّع الافتراضي</button>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>الصلاحيات</b><small>كل صلاحية وحالتها</small></div></div>
      <ul class="plist" id="permList"></ul>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>الشبكة</b><small>شبكة التطبيق والاتصالات</small></div></div>
      <div class="setrow"><span>اسم الشبكة</span><span class="dim" id="hsSsid">مقفولة</span></div>
      <div class="setrow"><span>باسورد الشبكة</span><span class="dim" id="hsPass">—</span></div>
      <div class="setrow"><span>المنفذ</span><span class="dim" id="netPort">—</span></div>
      <div class="setrow"><span>عدد الاتصالات</span>
        <span class="seg" id="segWorkers">
          <button data-w="4">4</button><button data-w="6">6</button><button data-w="8">8</button>
        </span>
      </div>
      <div class="setrow"><span>حد السرعة (م.ب/ث، 0 = مفتوح)</span>
        <input id="limitInput" class="input small" type="number" min="0" max="100" inputmode="numeric">
      </div>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>النقل</b><small>التحقق والملفات المؤقتة</small></div></div>
      <div class="setrow"><span>استكمال تلقائي</span><span class="dim">شغال دايمًا</span></div>
      <div class="setrow"><span>فحص البصمة md5</span><span class="dim">شغال دايمًا</span></div>
      <div class="setrow"><span>حجم البلوك</span><span class="dim" id="chunkInfo">4 م.ب</span></div>
      <button class="btn ghost small2" id="clearTemp">امسح الملفات المؤقتة</button>
      <button class="btn ghost small2" id="clearParts">امسح الملفات الناقصة</button>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>الأمان</b><small>الكود والأجهزة الموثوقة</small></div></div>
      <div class="setrow"><span>صلاحية الكود</span>
        <span class="seg" id="segTtl">
          <button data-t="1">1</button><button data-t="5">5</button><button data-t="10">10</button>
        </span>
      </div>
      <button class="btn ghost small2" id="rotatePin">غيّر الكود دلوقتي</button>
      <ul class="trusted" id="trustedList"></ul>
      <button class="btn ghost small2" id="clearTrusted">امسح كل الأجهزة الموثوقة</button>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>المظهر</b><small>الألوان وحجم الخط</small></div></div>
      <div class="setrow"><span>الوضع</span>
        <span class="seg" id="segTheme">
          <button data-th="dark">غامق</button><button data-th="light">فاتح</button><button data-th="auto">تلقائي</button>
        </span>
      </div>
      <div class="setrow"><span>حجم الخط</span>
        <span class="seg" id="segFont">
          <button data-f="0.92">صغير</button><button data-f="1">عادي</button><button data-f="1.12">كبير</button>
        </span>
      </div>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>الإشعارات</b><small>إشعار النقل</small></div></div>
      <div class="setrow"><span>إشعار النقل</span>
        <button class="toggle on" id="notifBtn" aria-label="إشعار النقل"><i></i></button>
      </div>
      <div class="setrow"><span>صوت الإشعار</span>
        <button class="toggle on" id="soundBtn" aria-label="صوت الإشعار"><i></i></button>
      </div>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>إحصاءات</b><small>من أول ما ثبّتت التطبيق</small></div></div>
      <div class="setrow"><span>عدد النقلات</span><span class="dim" id="stFiles">0</span></div>
      <div class="setrow"><span>إجمالي البيانات</span><span class="dim" id="stBytes">0</span></div>
      <div class="setrow"><span>متوسط السرعة</span><span class="dim" id="stSpeed">—</span></div>
      <div class="setrow"><span>اتبعت / استقبلت</span><span class="dim" id="stSplit">—</span></div>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>سجل النقلات</b><small>آخر 12 عملية</small></div></div>
      <ul class="hist" id="setHist"></ul>
      <button class="btn ghost small2" id="clearHist2">امسح السجل</button>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>نسخة احتياطية</b><small>الإعدادات والأجهزة الموثوقة</small></div></div>
      <button class="btn ghost small2" id="backupOut">صدّر ملف</button>
      <button class="btn ghost small2" id="backupIn">استورد ملف</button>
      <input type="file" id="backupFile" accept="application/json,.json" style="display:none">
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>عن التطبيق</b><small id="aboutVer">—</small></div></div>
      <button class="btn ghost small2" id="checkUpd">اتأكد من التحديث</button>
      <button class="btn ghost small2" id="showPrivacy">سياسة الخصوصية</button>
      <button class="btn ghost small2" id="showTerms">شروط الاستخدام</button>
      <p class="hint">من تطوير Dr Mohamed Hamada</p>
    </div>

    <div class="card near danger">
      <div class="nearhead"><div class="nh-txt"><b>إعادة ضبط</b><small>بيمسح الإعدادات والأجهزة الموثوقة</small></div></div>
      <button class="btn ghost small2" id="resetApp">إعادة ضبط التطبيق</button>
    </div>
  </section>

'''
s = s[:start] + new_settings + s[end:]
open(p, 'w', encoding='utf-8').write(s)
print('settings html replaced')
