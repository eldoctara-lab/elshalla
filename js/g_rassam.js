/* ============ الرسّام الدخيل ============ */
"use strict";
Shalla.register({
  id: "rassam",
  name: "الرسّام الدخيل",
  emoji: "🎨",
  players: "٤-١٠",
  tag: "كلكم بترسموا… إلا واحد مش عارف بيرسم إيه",
  bg: "linear-gradient(150deg,#db2777,#831843)",
  start(root, U) {
    const D = ShallaData.RASSAM;
    let players = 4, impostor = 0, word = "", strokeCount = 0, totalStrokes = 0, pool = [];
    let canvas, ctx;
    U.playerCountScreen(root, {
      title: "الرسّام الدخيل", emoji: "🎨", min: 4, max: 10, def: 5,
      cta: "وزّع الكروت 🎨",
      options: { packs: true },
      note: "الكل بيعرف الكلمة اللي هتترسم… إلا واحد «الدخيل» مش عارفها. كل واحد بالدور يرسم خط واحد بس على نفس اللوحة (مرتين لكل واحد). بعدين تصويت: مين الدخيل؟ لو اتكشف يفضله فرصة يحزر الكلمة ويسرق الفوز.",
      onStart(n) {
        players = n;
        impostor = Math.floor(Math.random() * players);
        pool = U.packPool(D, "rassam");
        word = pool.pop();
        totalStrokes = players * 2;
        deal();
      }
    });
    function deal() {
      U.dealFlow(root, {
        title: "الرسّام الدخيل", players,
        makeCard(i) {
          if (i === impostor) return { secret: true, html: `<div class="big" style="color:#fda4af">🎨 إنت الدخيل!</div><div class="hint" style="font-size:17px;line-height:1.9">مفيش كلمة عندك.<br>ارسم خطوط شكلها طبيعي من اللي قبلك… ولو اتكشفت، حاول تحزر الكلمة.</div>` };
          return { secret: false, html: `<div class="hint">الكلمة اللي هتترسم 🤫</div><div class="word">${word}</div><div class="hint">ارسم خط واحد بس في كل دور!</div>` };
        },
        onDone: drawIntro
      });
    }
    function drawIntro() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("الرسّام الدخيل")}
        <div class="logo">🖌️</div>
        <h2>وقت الرسم!</h2>
        <p class="sub">كل واحد بالدور يرسم <b>خط واحد</b> على اللوحة (من غير ما يشيل صوابعه). ممنوع كلام عن الكلمة! ${players} لاعبين × خطين.</p>
        <button class="btn">ابدأوا الرسم ▶️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); drawTurn(); };
      U.show(root, scr);
    }
    function drawTurn() {
      if (strokeCount >= totalStrokes) return discuss();
      const p = strokeCount % players;
      const scr = U.h(`<div class="scr">
        ${U.backbar("الرسّام الدخيل")}
        <div class="center"><span class="pill">الخط ${strokeCount + 1} من ${totalStrokes}</span></div>
        <h2>${U.pname(p)} — ارسم خطك ✏️</h2>
        <canvas class="drawpad" width="640" height="480" style="width:100%;max-width:340px;border-radius:16px;background:#fff;touch-action:none"></canvas>
        <p class="sub">خط واحد بس! لو شلت صباعك خلاص. بعدها دوس «خلصت».</p>
        <button class="btn" disabled data-done>خلصت خطي — عدّي ⏭️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const cv = scr.querySelector("canvas");
      if (!canvas) {
        canvas = cv;
        ctx = canvas.getContext("2d");
        ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.strokeStyle = "#1e1b2e";
      } else {
        // انقل الرسمة للكانفس الجديد
        const newCtx = cv.getContext("2d");
        newCtx.drawImage(canvas, 0, 0);
        canvas = cv; ctx = newCtx;
        ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.strokeStyle = "#1e1b2e";
      }
      let drawing = false, used = false;
      const pos = e => {
        const r = canvas.getBoundingClientRect();
        const t = e.touches ? e.touches[0] : e;
        return [(t.clientX - r.left) * canvas.width / r.width, (t.clientY - r.top) * canvas.height / r.height];
      };
      const startD = e => { if (used) return; drawing = true; const [x, y] = pos(e); ctx.beginPath(); ctx.moveTo(x, y); e.preventDefault(); };
      const moveD = e => { if (!drawing) return; const [x, y] = pos(e); ctx.lineTo(x, y); ctx.stroke(); e.preventDefault(); };
      const endD = () => { if (drawing) { drawing = false; used = true; scr.querySelector("[data-done]").disabled = false; } };
      canvas.addEventListener("pointerdown", startD);
      canvas.addEventListener("pointermove", moveD);
      canvas.addEventListener("pointerup", endD);
      canvas.addEventListener("pointercancel", endD);
      scr.querySelector("[data-done]").onclick = () => { strokeCount++; scr.remove(); drawTurn(); };
      U.show(root, scr);
    }
    function discuss() {
      U.discussScreen(root, {
        title: "الرسّام الدخيل", emoji: "🔍", heading: "بصوا على اللوحة واتناقشوا!",
        tip: "مين خطوطه مالهاش علاقة؟ مين كان بيقلد من غير فهم؟ 😏",
        seconds: 60, cta: "خلصنا — صوّتوا 🗳️",
        onDone: vote
      });
    }
    function vote() {
      U.voteFlow(root, {
        title: "الرسّام الدخيل", players,
        prompt: "مين الرسّام الدخيل؟",
        onDone(votes) {
          const max = Math.max(...votes);
          const caught = votes[impostor] > 0 && votes[impostor] === max;
          if (caught) impostorGuess();
          else end(false);
        }
      });
    }
    function impostorGuess() {
      const others = U.shuffle(D.filter(w => w !== word)).slice(0, 2);
      const opts = U.shuffle([word, ...others]);
      const scr = U.h(`<div class="scr">
        ${U.backbar("الرسّام الدخيل")}
        <div class="logo">🚨</div>
        <h2>الدخيل اتكشف… هو ${U.pname(impostor)}!</h2>
        <p class="sub">فرصة أخيرة: لو حزر الكلمة يسرق الفوز 😈</p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      opts.forEach(w => {
        const b = U.h(`<button class="vote-btn">${w}</button>`);
        b.onclick = () => { [...list.children].forEach(x => x.disabled = true); scr.remove(); end(w === word, true); };
        list.appendChild(b);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }
    function end(impostorWon, wasCaught) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("الرسّام الدخيل")}
        ${impostorWon
          ? `<div class="logo">😈</div><h2>الدخيل سرق الفوز!</h2><h1 class="title">👑 ${U.pname(impostor)}</h1><p class="sub">${wasCaught ? "اتكشف… بس حزر الكلمة صح!" : "رسم معاكم ومحدش خد باله!"}<br>الكلمة كانت: <b>${word}</b></p>`
          : `<div class="logo">🎉</div><h2>الرسّامين كسبوا!</h2><p class="sub">الدخيل (${U.pname(impostor)}) معرفش يحزر الكلمة.<br>كانت: <b>${word}</b></p>`}
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "rassam"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
