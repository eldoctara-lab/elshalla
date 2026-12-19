/* ============ على جبينك ============ */
"use strict";
Shalla.register({
  id: "gabein",
  name: "على جبينك",
  emoji: "🤦",
  players: "٢-١٦",
  tag: "الموبايل على جبينك والكل بيوصف",
  bg: "linear-gradient(150deg,#ea580c,#7c2d12)",
  start(root, U) {
    const D = ShallaData.GABEIN;
    let players = 2, scores = [], pool = [];
    U.playerCountScreen(root, {
      title: "على جبينك", emoji: "🤦", min: 2, max: 16, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { level: true, packs: true },
      note: "كل واحد بالدور يحط الموبايل على جبينه والباقي يوصفوا الكلمة من غير ما يقولوها. عندك دقيقة: «صح» لو خمّنتها و«عدّي» لو صعبة. أكتر واحد يجيب كلمات يكسب.",
      onStart(n) { players = n; scores = Array(players).fill(0); pool = U.packPool(D, "gabein"); turn(0); }
    });
    function nextWord() { if (!pool.length) pool = U.shuffle(D.slice()); return pool.pop(); }
    function turn(p) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("على جبينك")}
        <div class="center"><span class="pill">الدور على</span></div>
        <h1 class="title">${U.pname(p)}</h1>
        <p class="sub">حط الموبايل على جبينك بحيث الكل يشوف الشاشة إلا إنت 🤦<br>صاحبك/صحابك يوصفوا… وإنت تحزر. دقيقة واحدة!</p>
        <button class="btn">الموبايل على جبيني — يلا ▶️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); play(p); };
      U.show(root, scr);
    }
    function play(p) {
      let got = 0, t = U.secs(60), finished = false;
      const scr = U.h(`<div class="scr">
        ${U.backbar("على جبينك")}
        <div class="timer-pill" data-t>${U.num(t)}</div>
        <div class="card"><div class="word" data-w></div></div>
        <div style="display:flex;gap:10px">
          <button class="btn good" data-ok>صح ✅</button>
          <button class="btn danger" data-skip>عدّي ⏭️</button>
        </div>
        <p class="sub" data-score>صح لحد دلوقتي: 0</p>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const wEl = scr.querySelector("[data-w]");
      wEl.textContent = nextWord();
      const iv = setInterval(() => { t--; scr.querySelector("[data-t]").textContent = U.num(t); if (t <= 0) done(); }, 1000);
      function bump(ok) {
        if (finished) return;
        if (ok) got++;
        scr.querySelector("[data-score]").textContent = "صح لحد دلوقتي: " + got;
        wEl.textContent = nextWord();
      }
      scr.querySelector("[data-ok]").onclick = () => bump(true);
      scr.querySelector("[data-skip]").onclick = () => bump(false);
      function done() {
        if (finished) return; finished = true;
        clearInterval(iv);
        scores[p] = got;
        scr.remove();
        const nxt = U.h(`<div class="scr">
          ${U.backbar("على جبينك")}
          <div class="logo">⏰</div>
          <h2>الوقت خلص!</h2>
          <p class="sub">${U.pname(p)} جاب <b>${got}</b> ${got === 1 ? "كلمة" : "كلمات"} 🎉</p>
          <button class="btn">${p + 1 < players ? "اللي بعده ▶️" : "النتيجة 🏁"}</button>
        </div>`);
        root.appendChild(nxt); U.wireHome(nxt);
        nxt.querySelector(".btn").onclick = () => { nxt.remove(); if (p + 1 < players) turn(p + 1); else final(); };
        U.show(root, nxt);
      }
      U.show(root, scr);
    }
    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("على جبينك")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">أحسن واحد فهم الشلة!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "gabein"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
