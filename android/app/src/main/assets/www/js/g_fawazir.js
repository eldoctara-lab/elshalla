/* ============ فوازير الشلة ============ */
"use strict";
Shalla.register({
  id: "fawazir",
  name: "فوازير الشلة",
  emoji: "🧩",
  players: "٢-١٠",
  tag: "فوازير مصرية… مين يحلها الأول؟",
  bg: "linear-gradient(150deg,#10b981,#064e3b)",
  start(root, U) {
    let players = 4, scores = [], pool = [], round = 0, total = 5;
    U.playerCountScreen(root, {
      title: "فوازير الشلة", emoji: "🧩", min: 2, max: 10, def: 4,
      cta: "يلا نحل 🧠",
      options: { rounds: [5, 8, 12], level: true, packs: true },
      note: "كل فزورة بتظهر… أول واحد يحلها يقول الإجابة. اللي يحلها صح ياخد نقطة، واللي يقولها غلط يخسر دور الحل.",
      onStart(n) {
        players = n; scores = Array(players).fill(0); round = 0;
        total = U.settings.rounds || 5;
        pool = U.packPool(window.ShallaData.RIDDLES.slice(), "fawazir", w => ({ q: "إيه هو «" + w + "»؟", a: w }));
        ask();
      }
    });

    function ask() {
      if (!pool.length) pool = U.shuffle(window.ShallaData.RIDDLES.slice());
      const r = pool.pop();
      const secs = U.secs(45);
      const scr = U.h(`<div class="scr">
        ${U.backbar("فوازير الشلة")}
        <div class="center"><span class="pill">فزورة ${U.num(round + 1)} من ${U.num(total)}</span></div>
        <div class="logo">🧩</div>
        <h2 style="font-size:21px;line-height:1.9">${r.q}</h2>
        <div class="timer-pill" data-t>${U.num(secs)}</div>
        <button class="btn">شوف الحل 🔍</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      let t = secs, done = false;
      const tEl = scr.querySelector("[data-t]");
      const iv = setInterval(() => { t--; if (t <= 0) { clearInterval(iv); show(); return; } tEl.textContent = U.num(t); }, 1000);
      function show() { if (done) return; done = true; clearInterval(iv); scr.remove(); answer(r); }
      scr.querySelector(".btn").onclick = show;
      U.show(root, scr);
    }

    function answer(r) {
      const grid = Array.from({ length: players }, (_, i) => `<button class="vote-btn" data-p="${i}">${U.pname(i)}</button>`).join("");
      const scr = U.h(`<div class="scr">
        ${U.backbar("فوازير الشلة")}
        <div class="card"><div class="hint">الإجابة</div><div class="big">${r.a}</div></div>
        <h2>مين جاوب صح؟</h2>
        <div class="votelist" data-list>${grid}</div>
        <button class="btn ghost" data-none>محدش جاوب 😅</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
        scores[+b.dataset.p] += 1;
        scr.remove(); next();
      });
      scr.querySelector("[data-none]").onclick = () => { scr.remove(); next(); };
      U.show(root, scr);
    }

    function next() {
      round++;
      if (round >= total) return final();
      ask();
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("فوازير الشلة")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أسرع عقل في الشلة: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "fawazir"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
