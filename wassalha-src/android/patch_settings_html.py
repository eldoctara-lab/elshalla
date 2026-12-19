p = 'assets/index.html'
s = open(p, encoding='utf-8').read()

# settings + profile screens before the closing </div> of #app
anchor = '''</div>
<div id="toast" class="toast hidden"></div>'''
screens = '''  <section id="settings" class="screen">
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
      <div class="nearhead"><div class="nh-txt"><b>الأجهزة الموثوقة</b><small>اللي قبلتها ومش بتسأل عليها تاني</small></div></div>
      <ul class="trusted" id="trustedList"></ul>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>النقل</b><small>عدد الاتصالات وسرعة الحد</small></div></div>
      <div class="setrow"><span>عدد الاتصالات</span>
        <span class="seg" id="segWorkers">
          <button data-w="4">4</button><button data-w="6">6</button><button data-w="8">8</button>
        </span>
      </div>
      <div class="setrow"><span>حد السرعة (م.ب/ث، 0 = مفتوح)</span>
        <input id="limitInput" class="input small" type="number" min="0" max="100" inputmode="numeric">
      </div>
      <div class="setrow"><span>إشعار النقل</span>
        <button class="toggle on" id="notifBtn" aria-label="إشعار النقل"><i></i></button>
      </div>
      <div class="setrow"><span>مكان الحفظ</span><span class="dim" id="saveDir">—</span></div>
    </div>

    <div class="card near">
      <div class="nearhead"><div class="nh-txt"><b>التطبيق</b><small id="aboutVer">—</small></div></div>
      <button class="btn ghost small2" id="checkUpd">اتأكد من التحديث</button>
      <button class="btn ghost small2" id="clearTemp">امسح الملفات المؤقتة</button>
      <p class="hint">من تطوير Dr Mohamed Hamada</p>
    </div>
  </section>

''' + anchor
assert anchor in s
s = s.replace(anchor, screens, 1)

# home: settings tile (replace the "code" tile's neighbour row) -> add a small gear button in the top bar
s = s.replace('''    <header class="topbar">''', '''    <header class="topbar">''', 1)
open(p, 'w', encoding='utf-8').write(s)
print('settings screen html added')
