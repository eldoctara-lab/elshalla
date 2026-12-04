/* ============ روليت الشلة ============ */
"use strict";
Shalla.register({
  id: "roulette",
  name: "روليت الشلة",
  emoji: "🎡",
  players: "٢-١٢",
  tag: "لف العجلة… اللي توقف عليه ينفّذ التحدي",
  bg: "linear-gradient(150deg,#f43f5e,#4c0519)",
  start(root, U) {
    let players = 4, scores = [], turnNo = 0, maxTurns = 8;
    U.playerCountScreen(root, {
      title: "روليت الشلة", emoji: "🎡", min: 2, max: 12, def: 4,
      cta: "يلا نلف 🎡",
      options: { rounds: [8, 12, 20], level: true },
      note: "العجلة تختار واحد وتحدي. نفّذ التحدي وخد نقطة… هرب؟ مفيش نقطة 😄",
      onStart(n) {
        players = n; scores = Array(players).fill(0); turnNo = 0;
        maxTurns = U.settings.rounds || 8;
        spin();
      }
    });

    function spin() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("روليت الشلة")}
        <div class="center"><span class="pill">لفة ${turnNo + 1} من ${maxTurns}</span></div>
        <div class="logo">🎡</div>
        <h2 data-name>مين هتوقف عليه؟</h2>
        <p class="sub" data-tip>دوس ولف العجلة…</p>
        <button class="btn" data-spin>لف العجلة 🎡</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const nameEl = scr.querySelector("[data-name]");
      const tipEl = scr.querySelector("[data-tip]");
      const btn = scr.querySelector("[data-spin]");
      btn.onclick = () => {
        btn.disabled = true;
        let ticks = 0;
        const iv = setInterval(() => {
          nameEl.textContent = U.pname(Math.floor(Math.random() * players));
          ticks++;
          if (ticks > 14) {
            clearInterval(iv);
            const who = Math.floor(Math.random() * players);
            const task = U.pick(window.ShallaData.ROULETTE);
            scr.remove();
            result(who, task);
          }
        }, 110);
      };
      U.show(root, scr);
    }

    function result(who, task) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("روليت الشلة")}
        <div class="logo">🎯</div>
        <h2>${U.pname(who)}!</h2>
        <div class="card"><div class="big">${task}</div></div>
        <button class="btn good" data-did>عملها ✅ (+١)</button>
        <button class="btn danger" data-ran>هرب 🏃</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-did]").onclick = () => { scores[who] += 1; scr.remove(); next(); };
      scr.querySelector("[data-ran]").onclick = () => { scr.remove(); next(); };
      U.show(root, scr);
    }

    function next() {
      turnNo++;
      if (turnNo >= maxTurns) return final();
      spin();
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("روليت الشلة")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أجرأ واحد في الشلة: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "roulette"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
