/* ============ تحدي الأسئلة ============ */
"use strict";
Shalla.register({
  id: "trivia",
  name: "تحدي الأسئلة",
  emoji: "🧠",
  players: "٢-٨",
  tag: "أسئلة مصرية باختيارات — غلطة تكلفك قلب",
  bg: "linear-gradient(150deg,#059669,#064e3b)",
  start(root, U) {
    const D = ShallaData.TRIVIA;
    const PER = 5;
    const START_HEARTS = 3;
    let players = 2, scores = [], lives = [], pool = [], cur = 0, asked = 0;
    const hearts = n => n > 0 ? "❤️".repeat(n) : "🖤";
    U.playerCountScreen(root, {
      title: "تحدي الأسئلة", emoji: "🧠", min: 2, max: 8, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { level: true },
      note: `كل واحد بالدور عليه ${U.num(PER)} أسئلة اختيارات. صح = نقطة، غلط = تخسر قلب (عندك ${U.num(START_HEARTS)} قلوب). أكتر واحد يجمع نقاط يكسب.`,
      onStart(n) {
        players = n;
        scores = Array(players).fill(0);
        lives = Array(players).fill(START_HEARTS);
        pool = U.shuffle(D.slice());
        cur = 0; asked = 0;
        turnIntro();
      }
    });
    function nextQ() { if (!pool.length) pool = U.shuffle(D.slice()); return pool.pop(); }
    function turnIntro() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("تحدي الأسئلة")}
        <div class="center"><span class="pill">الدور على</span></div>
        <h1 class="title">${U.pname(cur)}</h1>
        <p class="sub">${U.num(PER)} أسئلة جايين… كل غلطة تنقص قلب 💔<br>قلوبك: ${hearts(lives[cur])}<br>الموبايل مع ${U.pname(cur)}</p>
        <button class="btn">يلا بينا ▶️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); asked = 0; question(); };
      U.show(root, scr);
    }
    function question() {
      const q = nextQ();
      asked++;
      const order = U.shuffle([0, 1, 2, 3]);
      const pillText = () => `سؤال ${U.num(asked)} من ${U.num(PER)} · ${hearts(lives[cur])}`;
      const scr = U.h(`<div class="scr">
        ${U.backbar("تحدي الأسئلة")}
        <div class="center"><span class="pill" data-pill>${pillText()}</span></div>
        <div class="card"><div class="word" style="font-size:22px">${q.q}</div></div>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      let answered = false;
      order.forEach(oi => {
        const b = U.h(`<button class="vote-btn">${q.o[oi]}</button>`);
        b.onclick = () => {
          if (answered) return;
          answered = true;
          const right = oi === q.a;
          [...list.children].forEach((x, xi) => {
            if (x.tagName !== "BUTTON") return;
            x.disabled = true;
            if (order[xi] === q.a) x.classList.add("right");
          });
          if (right) {
            scores[cur]++;
          } else {
            b.classList.add("wrong");
            lives[cur] = Math.max(0, lives[cur] - 1);
          }
          const pill = scr.querySelector("[data-pill]");
          if (pill) pill.textContent = pillText();
          if (right) U.rightFX(scr); else U.wrongFX(scr);
          const cont = U.h(`<button class="btn" style="margin-top:10px">${right ? "صح! ✅ كمّل" : "غلط ❌ كمّل"}</button>`);
          cont.onclick = () => {
            scr.remove();
            if (lives[cur] <= 0) return outScreen();
            if (asked < PER) question();
            else nextPlayer();
          };
          list.appendChild(cont);
        };
        list.appendChild(b);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }
    function outScreen() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("تحدي الأسئلة")}
        <div class="logo">😵</div>
        <h2>${U.pname(cur)} خسر قلوبه!</h2>
        <p class="sub">نقاطه اتحسبت بس هيتفرج على الباقي 🍿</p>
        <button class="btn">كمّلوا ▶️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); nextPlayer(); };
      U.show(root, scr);
    }
    function nextPlayer() {
      cur++;
      if (cur < players) turnIntro();
      else final();
    }
    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("تحدي الأسئلة")}
        <div class="logo">🏆</div>
        <h2>التحدي خلص!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">موسوعة الشلة!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "trivia"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
