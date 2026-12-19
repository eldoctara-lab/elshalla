/* ============ مين الجاسوس؟ ============ */
"use strict";
Shalla.register({
  id: "bakas",
  name: "مين الجاسوس؟",
  emoji: "🕵️",
  players: "٣-١٢",
  tag: "كلمة سرية للكل… إلا الجاسوس",
  bg: "linear-gradient(150deg,#a21caf,#4c1d95)",
  start(root, U) {
    const BANK = {"أكلات مصرية 🍲": ["كشري", "فول", "طعمية", "ملوخية", "محشي", "كوارع", "حواوشي", "فتة", "مسقعة", "بامية", "كفتة", "فطير مشلتت", "أم علي", "كنافة", "بسبوسة", "رز بلبن", "قلقاس", "ممبار", "كبدة إسكندراني", "سجق", "بطاطس محمرة", "مكرونة بشاميل", "رقاق", "شاورما", "سمك مشوي", "جمبري", "عيش بلدي", "جبنة قديمة", "بصارة", "عدس"], "أماكن 📍": ["المطار", "المستشفى", "السينما", "الجامعة", "السوق", "المول", "المطعم", "الجيم", "البنك", "محطة المترو", "النادي", "المسجد", "الكنيسة", "الشاطئ", "الحديقة", "المكتبة", "الفندق", "محطة البنزين", "السوبر ماركت", "المحكمة", "قسم الشرطة", "المسرح", "الملعب", "المزرعة", "الكافيه", "المصنع", "المدرسة", "الصيدلية", "الحلاق", "مدينة الملاهي"], "أفلام ومسلسلات 🎬": ["الفيل الأزرق", "الكبير أوي", "رأفت الهجان", "اللمبي", "أرض الخوف", "إسماعيلية رايح جاي", "صعيدي في الجامعة الأمريكية", "الإرهاب والكباب", "يوميات ونيس", "ليالي الحلمية", "تيتانيك", "الأسد الملك", "سبايدر مان", "باتمان", "هاري بوتر", "شيرك", "توم وجيري", "فروزن", "حرب النجوم", "الجوكر", "المصارع", "عمارة يعقوبيان", "الأرض", "باب الحديد", "الجزيرة", "هيبتا", "البريء", "زوجتي والكلب", "عسكر في المعسكر", "بوشكاش"], "حيوانات 🐾": ["أسد", "فيل", "زرافة", "قرد", "جمل", "حصان", "حمار", "قطة", "كلب", "أرنب", "ثعبان", "تمساح", "دلفين", "حوت", "قرش", "بطريق", "نسر", "عصفور", "ببغاء", "بومة", "خروف", "بقرة", "جاموسة", "ديك", "بطة", "فأر", "دب", "ذئب", "نمر", "كنغر"], "مهن 👷": ["دكتور", "مهندس", "مدرس", "نجار", "سباك", "كهربائي", "طيار", "شرطي", "طباخ", "محامي", "قاضي", "صحفي", "مصور", "ممثل", "سواق ميكروباص", "جزار", "خباز", "حلاق", "ميكانيكي", "مبرمج", "صيدلي", "محاسب", "مزارع", "صياد", "رسام", "مغني", "لاعب كورة", "ضابط", "مضيفة طيران", "عامل نضافة"], "رياضة ⚽": ["كورة قدم", "كورة سلة", "كورة طايرة", "تنس", "سباحة", "جري", "ملاكمة", "مصارعة", "جودو", "كاراتيه", "رفع أثقال", "إسكواش", "تنس طاولة", "جمباز", "ركوب خيل", "ركوب دراجات", "رماية", "غطس", "تزلج", "شطرنج", "بلياردو", "كريكيت", "هوكي", "ريجبي", "بولينج", "جولف", "باركور", "رمي الرمح", "سباق سيارات", "يوجا"], "حاجات في البيت 🏠": ["تلاجة", "غسالة", "بوتجاز", "تلفزيون", "مروحة", "تكييف", "سرير", "دولاب", "كنبة", "سجادة", "ستارة", "مرايا", "مكنسة", "كوباية", "طبق", "معلقة", "شوكة", "سكينة", "حلة", "طاسة", "مفتاح", "باب", "شباك", "سلم", "أسانسير", "فرن", "مكواة", "سخان", "تليفون", "ساعة حيط"], "بلاد وأماكن مشهورة 🌍": ["الأهرامات", "برج إيفل", "تمثال الحرية", "سور الصين", "برج خليفة", "الكعبة", "الكولوسيوم", "نهر النيل", "شرم الشيخ", "الإسكندرية", "الأقصر", "أسوان", "باريس", "لندن", "نيويورك", "دبي", "إسطنبول", "روما", "طوكيو", "القاهرة", "المغرب", "السعودية", "تركيا", "إيطاليا", "اليابان", "البرازيل", "ألمانيا", "أمريكا", "الهند", "سويسرا"], "مواصلات 🚌": ["ميكروباص", "مترو", "توك توك", "تاكسي", "أتوبيس", "قطر", "طيارة", "سفينة", "مركب", "دراجة", "موتوسيكل", "عربية نقل", "إسعاف", "عربية مطافي", "كارو", "حنطور", "ترام", "أوبر", "عبّارة", "هليكوبتر", "سكوتر", "عربية شرطة", "لودر", "جرار", "قطر سريع", "قارب صيد", "صاروخ", "بالون طيار", "عجلة", "أتوبيس مدرسة"], "منوعات 🎲": ["موبايل", "لابتوب", "سماعة", "شاحن", "كورة", "مفتاح", "كتاب", "قلم", "شنطة", "نضارة", "ساعة", "خاتم", "عطر", "فرشة أسنان", "صابون", "منشفة", "مظلة", "شمعة", "كشاف", "بالون", "تورتة", "هدية", "حفلة", "فرح", "عزومة", "رحلة", "شاطئ", "خيمة", "نار", "قهوة"]};
    window.ShallaData = window.ShallaData || {}; ShallaData.BAKAS_BANK = BANK;
    const CATS = Object.keys(BANK);
    const { h, esc } = U;
    let n = 3, cat = CATS[0], mix = false, timerMin = 3, nB = 1, bset = [];
    let totals = [], round = 0;
    let word = "", wcat = "", bakas = 0, order = [], votes = [];

    U.modeChoice(root, { id: "bakas", title: "مين الجاسوس؟", emoji: "🕵️", onSame() {
    U.playerCountScreen(root, {
      title: "مين الجاسوس؟", emoji: "🕵️", min: 3, max: 12, def: 4,
      cta: "اختاروا الفئة 🗂️",
      note: "كلنا بنعرف الكلمة السرية إلا واحد هو «الجاسوس». بنسأل بعض أسئلة عن الكلمة، وبعدين نصوّت ونطلّع الجاسوس. لو اتكشف يقدر يخمّن الكلمة ويكسب.",
      onStart(cnt) { n = cnt; totals = Array(n).fill(0); pickCat(); }
    });
    } });
    const nm = i => U.pname(i);
    function scr(inner) {
      const el = h(`<div class="scr">${U.backbar("مين الجاسوس؟")}${inner}</div>`);
      root.appendChild(el); U.wireHome(el); U.show(root, el); return el;
    }
    function pickCat() {
      const el = scr(`<div class="logo">🗂️</div><h2>اختاروا الفئة</h2>
        <div data-cats style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div>
        <p class="sub" style="margin-top:10px">عدد الجواسيس</p>
        <div data-b style="display:flex;gap:8px"></div>
        <p class="sub" style="margin-top:10px">مدة الأسئلة</p>
        <div data-t style="display:flex;gap:8px"></div>`);
      const g = el.querySelector("[data-cats]");
      const mk = (label, fn) => { const b = h(`<button class="opt" style="padding:14px 6px">${label}</button>`); b.onclick = fn; return b; };
      g.appendChild(mk("🎲 كله ع بعضه", () => { mix = true; cat = null; el.remove(); begin(); }));
      CATS.forEach(c => g.appendChild(mk(c, () => { mix = false; cat = c; el.remove(); begin(); })));
      const maxB = Math.max(1, Math.floor(n / 3));
      if (nB > maxB) nB = maxB;
      const bb = el.querySelector("[data-b]");
      for (let k = 1; k <= maxB; k++) { const b = h(`<button class="opt" style="flex:1;${k === nB ? "outline:2px solid #22d3ee" : ""}">${k} ${k === 1 ? "جاسوس" : "جواسيس"}</button>`); b.onclick = () => { nB = k; bb.querySelectorAll("button").forEach(x => x.style.outline = "none"); b.style.outline = "2px solid #22d3ee"; }; bb.appendChild(b); }
      const t = el.querySelector("[data-t]");
      [2, 3, 5].forEach(m => { const b = h(`<button class="opt" style="flex:1;${m === timerMin ? "outline:2px solid #22d3ee" : ""}">${m} دقايق</button>`); b.onclick = () => { timerMin = m; t.querySelectorAll("button").forEach(x => x.style.outline = "none"); b.style.outline = "2px solid #22d3ee"; }; t.appendChild(b); });
    }
    function begin() { round++; deal(); }
    function pickWord() {
      wcat = mix ? U.pick(CATS) : cat;
      const w = U.pick(BANK[wcat]);
      return w;
    }
    function deal() {
      word = pickWord();
      bset = U.shuffle([...Array(n).keys()]).slice(0, nB);
      order = [...Array(n).keys()];
      showTurn(0);
    }
    function showTurn(k) {
      if (k >= n) { talk(); return; }
      const p = order[k];
      const isB = bset.includes(p);
      const inner = isB
        ? `<div class="logo">🕵️</div><h2 style="margin:4px 0">إنت برّة!</h2><p class="sub" style="margin:0">إنت الجاسوس${nB > 1 ? " (فيه " + nB + " جواسيس)" : ""}. الفئة: ${esc(wcat)}</p>`
        : `<div class="logo">🔒</div><p class="sub" style="margin:0">الكلمة السرية</p><h2 style="margin:4px 0;font-size:34px">${esc(word)}</h2><p class="sub" style="margin:0">الفئة: ${esc(wcat)}</p>`;
      const el = scr(`<h2>ادّي الموبايل لـ ${esc(nm(p))} 📱</h2><p class="sub">الجولة ${round} · ${esc(nm(p))} يخربش بإصبعه عشان يشوف دوره، والباقي ميبصّش</p>
        <div data-box style="position:relative;height:210px;margin:10px 0;border-radius:18px;overflow:hidden;border:1.5px solid rgba(0,229,255,.35);background:#0b0b1f;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center">${inner}
          <canvas data-cv style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas></div>
        <button class="btn" data-ok disabled style="opacity:.4">فهمت، خبّي 🙈</button>`);
      const box = el.querySelector("[data-box]"), cv = el.querySelector("[data-cv]"), ok = el.querySelector("[data-ok]");
      const W = box.clientWidth || 320, H = 210; cv.width = W; cv.height = H;
      const g = cv.getContext("2d");
      const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#7c3aed"); gr.addColorStop(1, "#db2777");
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 20px Cairo, sans-serif"; g.textAlign = "center"; g.fillText("خربش هنا بإصبعك 👆", W / 2, H / 2);
      g.globalCompositeOperation = "destination-out";
      let down = false, moves = 0, revealed = false;
      const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
      const scratch = e => { const [x, y] = pos(e); g.beginPath(); g.arc(x, y, 22, 0, 7); g.fill(); if (++moves % 8 === 0) check(); };
      const check = () => {
        if (revealed) return;
        const d = g.getImageData(0, 0, W, H).data; let c = 0, t = 0;
        for (let i = 3; i < d.length; i += 4 * 40) { t++; if (d[i] < 40) c++; }
        if (c / t > 0.45) { revealed = true; g.clearRect(0, 0, W, H); ok.disabled = false; ok.style.opacity = 1; }
      };
      cv.addEventListener("pointerdown", e => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} scratch(e); });
      cv.addEventListener("pointermove", e => { if (down) scratch(e); });
      cv.addEventListener("pointerup", () => { down = false; check(); });
      cv.addEventListener("pointercancel", () => { down = false; });
      ok.onclick = () => { el.remove(); showTurn(k + 1); };
    }
    function talk() {
      const starter = Math.floor(Math.random() * n);
      let left = timerMin * 60, iv = null;
      const el = scr(`<div class="logo">🗣️</div><h2>مرحلة الأسئلة</h2>
        <p class="sub">الفئة: ${esc(wcat)}. ${esc(nm(starter))} يبدأ: اسأل أي حد سؤال عن الكلمة من غير ما تقولها. اللي بيتسأل يرد، وبعدين يسأل هو واحد تاني.</p>
        <div class="card"><div class="word" data-t style="font-size:44px"></div></div>
        <button class="btn">نصّوت دلوقتي 🗳️</button>`);
      const t = el.querySelector("[data-t]");
      const draw = () => { const m = Math.floor(left / 60), s = left % 60; t.textContent = m + ":" + String(s).padStart(2, "0"); };
      draw();
      const done = () => { clearInterval(iv); el.remove(); vote(); };
      iv = setInterval(() => { left--; draw(); if (left <= 0) { try { U.sfx && U.sfx("buzz"); } catch (e) {} done(); } }, 1000);
      el.querySelector(".btn").onclick = done;
      el.querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", () => clearInterval(iv)));
    }
    function vote() { votes = Array(n).fill(0); voteTurn(0); }
    function voteTurn(k) {
      if (k >= n) { tally(); return; }
      const el = scr(`<div class="logo">🗳️</div><h2>${esc(nm(k))}، صوّت</h2><p class="sub">مين تشك إنه الجاسوس؟ (في سرية)</p><div data-o></div>`);
      const box = el.querySelector("[data-o]");
      for (let i = 0; i < n; i++) {
        if (i === k) continue;
        const b = h(`<button class="opt" style="margin:6px 0;width:100%">${esc(nm(i))}</button>`);
        b.onclick = () => { votes[i]++; el.remove(); voteTurn(k + 1); };
        box.appendChild(b);
      }
    }
    function tally() {
      const order2 = votes.map((v, i) => [i, v]).sort((x, y) => y[1] - x[1]);
      const cut = order2[nB] ? order2[nB][1] : -1;
      const caught = bset.filter(i => votes[i] > cut && order2.slice(0, nB).some(x => x[0] === i));
      const rows = votes.map((v, i) => `<div class="score-row${bset.includes(i) ? " winner" : ""}"><span>${esc(nm(i))}</span><span>${v} صوت</span></div>`).join("");
      const names = bset.map(i => nm(i)).join(" و ");
      const el = scr(`<div class="logo">${caught.length ? "🎯" : "😈"}</div><h2>${caught.length === bset.length ? "اتكشفوا كلهم!" : caught.length ? "اتكشف " + caught.length + " من " + bset.length : "الجاسوس عدّاها!"}</h2>${rows}<p class="sub">${bset.length > 1 ? "الجواسيس كانوا: " : "الجاسوس كان "}${esc(names)}</p><button class="btn">كمّل</button>`);
      el.querySelector(".btn").onclick = () => { el.remove(); results = { caught, msgs: [] }; bset.filter(i => !caught.includes(i)).forEach(i => { totals[i] += 3; results.msgs.push(nm(i) + " اتخفى وكسب ٣ نقط."); }); guessNext(0); };
    }
    let results = null;
    function guessNext(k) {
      if (k >= results.caught.length) { finish(); return; }
      const who = results.caught[k];
      const el = scr(`<div class="logo">🕵️</div><h2>ادّي الموبايل لـ ${esc(nm(who))} (جاسوس)</h2><p class="sub">لو خمّنت الكلمة صح تكسب برضه</p><button class="btn">أنا ${esc(nm(who))}، وريني الاختيارات</button>`);
      el.querySelector(".btn").onclick = () => {
        el.remove();
        const pool = U.shuffle(BANK[wcat].filter(x => x !== word)).slice(0, 11);
        const opts = U.shuffle([word, ...pool]);
        const e2 = scr(`<h2>الكلمة كانت إيه؟</h2><div data-o style="display:grid;grid-template-columns:1fr 1fr;gap:8px"></div>`);
        opts.forEach(o => { const b = h(`<button class="opt" style="padding:14px 6px">${esc(o)}</button>`); b.onclick = () => {
          e2.remove();
          if (o === word) { totals[who] += 2; results.msgs.push(nm(who) + " اتكشف بس خمّن الكلمة صح وكسب ٢ نقطة!"); }
          else { for (let i = 0; i < n; i++) if (!bset.includes(i)) totals[i] += 1; results.msgs.push(nm(who) + " خمّن «" + o + "» وغلط. الباقي كسبوا نقطة."); }
          guessNext(k + 1); }; e2.querySelector("[data-o]").appendChild(b); });
      };
    }
    function finish() {
      const msg = results.msgs.join(" ");
      const rows = totals.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).map(([i, v]) => `<div class="score-row"><span>${esc(nm(i))}</span><span>${U.pts(v)}</span></div>`).join("");
      const el = scr(`<div class="logo">🏁</div><h2>نتيجة الجولة ${round}</h2><div class="card"><div class="word" style="font-size:26px">الكلمة: ${esc(word)}</div></div><p class="sub">${esc(msg)}</p>${rows}
        <button class="btn" data-again>جولة تانية 🔁</button><button class="btn ghost" data-end>خلصنا، مين الفايز؟ 🏆</button>`);
      el.querySelector("[data-again]").onclick = () => { el.remove(); round++; deal(); };
      el.querySelector("[data-end]").onclick = () => { el.remove(); final(); };
    }
    function final() {
      const mx = Math.max(...totals);
      const winners = totals.map((v, i) => v === mx ? nm(i) : null).filter(Boolean);
      const rows = totals.map((v, i) => [i, v]).sort((a, b) => b[1] - a[1]).map(([i, v]) => `<div class="score-row${v === mx ? " winner" : ""}"><span>${esc(nm(i))}</span><span>${U.pts(v)}</span></div>`).join("");
      const el = scr(`<div class="logo">🏆</div><h2>${esc(winners.join(" و "))} ${winners.length > 1 ? "كسبوا" : "كسب"}!</h2>${rows}<button class="btn" data-n>لعبة جديدة 🔁</button><button class="btn ghost" data-h>🏠 رجوع للشلة</button>`);
      el.querySelector("[data-n]").onclick = () => { U.goHome(); location.hash = "bakas"; };
      el.querySelector("[data-h]").onclick = () => U.goHome();
      U.celebrate(root);
    }
  }
});
