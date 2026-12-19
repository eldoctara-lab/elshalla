/* ============ الكلمة الممنوعة ============ */
"use strict";
Shalla.register({
  id: "mamnooa",
  name: "الكلمة الممنوعة",
  emoji: "🚫",
  players: "٣-١٢",
  tag: "اوصف الكلمة من غير ما تقول الممنوعات",
  bg: "linear-gradient(150deg,#8b5cf6,#3b0764)",
  start(root, U) {
    let players = 4, scores = [], pool = [], turn = 0, round = 1, totalRounds = 1;
    U.playerCountScreen(root, {
      title: "الكلمة الممنوعة", emoji: "🚫", min: 3, max: 12, def: 4,
      cta: "يلا نلعب 🚀",
      options: { rounds: [1, 2], level: true, packs: true },
      note: "كل واحد بياخد الموبايل ويوصف الكلمة لشلته من غير ما يقول ٣ كلمات ممنوعة. كل كلمة تجيبها = نقطة. ٤٥ ثانية بس!",
      onStart(n) {
        players = n; scores = Array(players).fill(0); turn = 0; round = 1;
        totalRounds = U.settings.rounds || 1;
        pool = U.packPool(window.ShallaData.TABOO.slice(), "mamnooa", w => ({ w: w, b: ["الكلمة نفسها", "جمعها", "مرادفها"] }));
        pass();
      }
    });

    function nextCard() {
      if (!pool.length) pool = U.shuffle(window.ShallaData.TABOO.slice());
      return pool.pop();
    }

    function pass() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("الكلمة الممنوعة")}
        <div class="center"><span class="pill">الجولة ${U.num(round)} من ${U.num(totalRounds)}</span></div>
        <div class="logo">🤫</div>
        <h2>الموبايل مع</h2>
        <h1 class="title">${U.pname(turn)}</h1>
        <p class="sub">إنت اللي هتوصف… والباقي يحزروا</p>
        <button class="btn">أنا ${U.pname(turn)} — ابدأ</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); play(); };
      U.show(root, scr);
    }

    function play() {
      const secs = U.secs(45);
      let t = secs, got = 0, done = false;
      const scr = U.h(`<div class="scr">
        ${U.backbar("الكلمة الممنوعة")}
        <div class="timer-pill" data-t>${U.num(secs)}</div>
        <div class="card" data-card></div>
        <button class="btn good" data-got>جابوها ✅ (+١)</button>
        <button class="btn ghost" data-skip>عدّي ➡️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const card = scr.querySelector("[data-card]");
      function draw() {
        const c = nextCard();
        card.innerHTML = `<div class="word">${c.w}</div>
          <div class="hint">ممنوع تقول:</div>
          <div class="sub" style="font-size:17px">${c.b.map(x => "🚫 " + x).join(" &nbsp;·&nbsp; ")}</div>`;
      }
      draw();
      const tEl = scr.querySelector("[data-t]");
      const iv = setInterval(() => { t--; tEl.textContent = U.num(t); if (t <= 0) end(); }, 1000);
      function end() {
        if (done) return; done = true; clearInterval(iv);
        scores[turn] += got;
        scr.remove();
        const scr2 = U.h(`<div class="scr">
          ${U.backbar("الكلمة الممنوعة")}
          <div class="logo">${got >= 5 ? "🔥" : "👍"}</div>
          <h2>${U.pname(turn)} جاب ${got} كلمة</h2>
          <p class="sub">${got >= 5 ? "ده رقم وحشي! 😱" : "مش وحش… بس فيه أحسن 😄"}</p>
          <button class="btn">اللي بعده ▶️</button>
        </div>`);
        root.appendChild(scr2); U.wireHome(scr2);
        scr2.querySelector(".btn").onclick = () => {
          scr2.remove();
          turn++;
          if (turn < players) return pass();
          turn = 0;
          if (round < totalRounds) { round++; return pass(); }
          final();
        };
        U.show(root, scr2);
      }
      scr.querySelector("[data-got]").onclick = () => { got++; draw(); };
      scr.querySelector("[data-skip]").onclick = () => { draw(); };
      U.show(root, scr);
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("الكلمة الممنوعة")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أحسن واصف: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "mamnooa"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
