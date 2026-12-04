/* ============ أكبر من ============ */
"use strict";
Shalla.register({
  id: "akbar",
  name: "أكبر من",
  emoji: "🌍",
  players: "٢-٨",
  tag: "أنهي دولة أكبر؟ سلسلة صح من غير غلطة",
  bg: "linear-gradient(150deg,#0891b2,#164e63)",
  start(root, U) {
    const D = ShallaData.COUNTRIES;
    let players = 2, scores = [], pool = [];
    U.playerCountScreen(root, {
      title: "أكبر من", emoji: "🌍", min: 2, max: 8, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { level: true },
      note: "كل واحد بالدور: دولتين قدامك واختار الأكبر مساحة. أول غلطة توقف سلسلتك! أطول سلسلة تكسب. جاوب بالحاسة مش بالخرايط 😄",
      onStart(n) { players = n; scores = Array(players).fill(0); pool = U.shuffle(D.slice()); turn(0); }
    });
    function pair() {
      if (pool.length < 2) pool = U.shuffle(D.slice());
      const a = pool.pop(); let b = pool.pop();
      while (b.a === a.a) b = pool.pop();
      return [a, b];
    }
    function turn(p) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("أكبر من")}
        <div class="center"><span class="pill">الدور على</span></div>
        <h1 class="title">${U.pname(p)}</h1>
        <p class="sub">هتشوف دولتين وتختار الأكبر مساحة… أول غلطة تنهي سلسلتك.<br>مرّي الموبايل لـ ${U.pname(p)}</p>
        <button class="btn">أنا جاهز ▶️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); play(p, 0); };
      U.show(root, scr);
    }
    function play(p, streak) {
      const [a, b] = pair();
      const scr = U.h(`<div class="scr">
        ${U.backbar("أكبر من")}
        <div class="center"><span class="pill">سلسلتك: ${streak} 🔥</span></div>
        <h2>أنهي أكبر مساحة؟</h2>
        <div data-list style="display:flex;flex-direction:column;gap:10px;width:100%"></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      [a, b].forEach(c => {
        const btn = U.h(`<button class="vote-btn" style="font-size:22px">${c.n}</button>`);
        btn.onclick = () => {
          const right = c.a >= (c === a ? b.a : a.a);
          [...list.children].forEach(x => x.disabled = true);
          if (right) { btn.style.borderColor = "var(--green)"; scr.remove(); play(p, streak + 1); }
          else {
            btn.style.borderColor = "var(--red)";
            const other = [...list.children].find(x => x !== btn);
            other.style.borderColor = "var(--green)";
            const done = U.h(`<button class="btn" style="margin-top:10px">شوف نتيجتك</button>`);
            done.onclick = () => { scr.remove(); endTurn(p, streak, c, c === a ? b : a); };
            list.appendChild(done);
          }
        };
        list.appendChild(btn);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }
    function endTurn(p, streak, wrong, right) {
      scores[p] = streak;
      const scr = U.h(`<div class="scr">
        ${U.backbar("أكبر من")}
        <div class="logo">🌍</div>
        <h2>السلسلة وقفت عند ${streak}!</h2>
        <p class="sub">${right.n} (${right.a.toLocaleString("ar-EG")} ألف كم²) أكبر من ${wrong.n} (${wrong.a.toLocaleString("ar-EG")} ألف كم²)</p>
        <button class="btn">${p + 1 < players ? "اللي بعده ▶️" : "النتيجة 🏁"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); if (p + 1 < players) turn(p + 1); else final(); };
      U.show(root, scr);
    }
    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("أكبر من")}
        <div class="logo">🏆</div>
        <h2>أطول سلسلة!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">جغرافيا الشلة في جيبه!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "akbar"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
