/* ============ أنا مين ============ */
"use strict";
Shalla.register({
  id: "ana",
  name: "أنا مين",
  emoji: "❓",
  players: "٣-٨",
  tag: "اسأل أيوه/لأ واعرف إنت مين قبل ما الوقت يخلص",
  bg: "linear-gradient(150deg,#0ea5e9,#0c4a6e)",
  start(root, U) {
    const D = ShallaData.GABEIN;
    let players = 3, scores = [], pool = [];
    U.playerCountScreen(root, {
      title: "أنا مين", emoji: "❓", min: 3, max: 8, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { level: true, packs: true },
      note: "كل واحد بالدور هيبقى «الحزّور»: الشلة كلها تعرف شخصيته إلا هو. يسأل أسئلة إجابتها أيوه أو لأ، وعنده دقيقتين يعرف هو مين. أسرع واحد يعرف ياخد أكتر نقاط.",
      onStart(n) { players = n; scores = Array(players).fill(0); pool = U.packPool(D, "gabein"); turn(0); }
    });
    function nextChar() { if (!pool.length) pool = U.shuffle(D.slice()); return pool.pop(); }
    function turn(p) {
      const ch = nextChar();
      U.dealFlow(root, {
        title: "أنا مين", players,
        roundLabel: `الدور على ${U.pname(p)}`,
        makeCard(i) {
          if (i === p) return { secret: true, html: `<div class="big" style="color:#fda4af">❓ إنت الحزّور!</div><div class="hint" style="font-size:17px;line-height:1.9">الكل عارف إنت مين إلا إنت.<br>اسأل أسئلة «أيوه/لأ» وحاول تعرف قبل ما الوقت يخلص.</div>` };
          return { secret: false, html: `<div class="hint">شخصية ${U.pname(p)} 🤫 متقولهاش!</div><div class="word">${ch}</div><div class="hint">جاوبه بصراحة بأيوه أو لأ بس!</div>` };
        },
        onDone() { play(p, ch); }
      });
    }
    function play(p, ch) {
      let t = U.secs(120), finished = false;
      const scr = U.h(`<div class="scr">
        ${U.backbar("أنا مين")}
        <div class="center"><span class="pill">الموبايل مع الشلة — مش مع الحزّور 🙈</span></div>
        <div class="timer-pill" data-t>${U.num(t)}</div>
        <div class="card"><div class="hint">${U.pname(p)} هو</div><div class="word">${ch}</div></div>
        <p class="sub">جاوبوا على أسئلته بأيوه أو لأ بس… من غير حركات ولا تلميحات 😇</p>
        <button class="btn good">عرف نفسه! ✅</button>
        <button class="btn danger">استسلم 🏳️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const iv = setInterval(() => { t--; scr.querySelector("[data-t]").textContent = U.num(t); if (t <= 0) end(false); }, 1000);
      function end(knew) {
        if (finished) return; finished = true;
        clearInterval(iv);
        const pts = knew ? Math.max(1, Math.ceil(t / 12)) : 0;
        scores[p] += pts;
        scr.remove();
        const nxt = U.h(`<div class="scr">
          ${U.backbar("أنا مين")}
          <div class="logo">${knew ? "🎉" : "😅"}</div>
          <h2>${knew ? `${U.pname(p)} عرف إنه «${ch}»!` : "محدش عرف…"}</h2>
          <p class="sub">${knew ? `ياخد <b>+${pts}</b> نقاط على السرعة ⚡` : `الشخصية كانت «${ch}»`}</p>
          <button class="btn">${p + 1 < players ? "اللي بعده ▶️" : "النتيجة 🏁"}</button>
        </div>`);
        root.appendChild(nxt); U.wireHome(nxt);
        nxt.querySelector(".btn").onclick = () => { nxt.remove(); if (p + 1 < players) turn(p + 1); else final(); };
        U.show(root, nxt);
      }
      scr.querySelectorAll(".btn")[0].onclick = () => end(true);
      scr.querySelectorAll(".btn")[1].onclick = () => end(false);
      U.show(root, scr);
    }
    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("أنا مين")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">أسرع حزّور في الشلة!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "ana"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
