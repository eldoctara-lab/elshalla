/* ============ الأقرب يكسب ============ */
"use strict";
Shalla.register({
  id: "aqrab",
  name: "الأقرب يكسب",
  emoji: "🎯",
  players: "٢-١٠",
  tag: "خمّن الرقم… اللي أقرب ياخد النقطة",
  bg: "linear-gradient(150deg,#0ea5e9,#0c4a6e)",
  start(root, U) {
    let players = 4, scores = [], pool = [], round = 0, total = 3;
    U.playerCountScreen(root, {
      title: "الأقرب يكسب", emoji: "🎯", min: 2, max: 10, def: 4,
      cta: "يلا نخمّن 🎲",
      options: { rounds: [3, 5, 7], level: true },
      note: "سؤال برقم… كل واحد يكتب تخمينه من غير ما حد يشوف. اللي أقرب للإجابة ياخد ٣ نقط، والتاني نقطة.",
      onStart(n) {
        players = n; scores = Array(players).fill(0); round = 0;
        total = U.settings.rounds || 3;
        pool = U.shuffle(window.ShallaData.CLOSEST.slice());
        ask();
      }
    });

    function ask() {
      if (!pool.length) pool = U.shuffle(window.ShallaData.CLOSEST.slice());
      const q = pool.pop();
      const guesses = [];
      const scr = U.h(`<div class="scr">
        ${U.backbar("الأقرب يكسب")}
        <div class="center"><span class="pill">سؤال ${U.num(round + 1)} من ${U.num(total)}</span></div>
        <div class="logo">🎯</div>
        <h2 style="font-size:21px;line-height:1.9">${q.q}</h2>
        <p class="sub">كل واحد يكتب تخمينه… من غير ما حد يبص</p>
        <button class="btn">يلا نكتب التخمينات ✍️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); askPlayer(0, q, guesses); };
      U.show(root, scr);
    }

    function askPlayer(i, q, guesses) {
      if (i >= players) return reveal(q, guesses);
      const scr = U.h(`<div class="scr">
        ${U.backbar("الأقرب يكسب")}
        <div class="center"><span class="pill">تخمين ${U.pname(i)}</span></div>
        <div class="logo">✍️</div>
        <h2>تخمينك كام؟</h2>
        <p class="sub">${q.q}</p>
        <input class="name-input" data-inp inputmode="decimal" placeholder="اكتب الرقم…" style="font-size:26px;text-align:center">
        <button class="btn">تم ✅</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const inp = scr.querySelector("[data-inp]");
      scr.querySelector(".btn").onclick = () => {
        const v = parseFloat((inp.value || "").replace(/[^\d.\-]/g, ""));
        guesses[i] = isNaN(v) ? 0 : v;
        scr.remove();
        askPlayer(i + 1, q, guesses);
      };
      U.show(root, scr);
      setTimeout(() => inp.focus(), 200);
    }

    function reveal(q, guesses) {
      const diffs = guesses.map((g, i) => ({ i, d: Math.abs(g - q.a) })).sort((a, b) => a.d - b.d);
      scores[diffs[0].i] += 3;
      if (diffs[1]) scores[diffs[1].i] += 1;
      const rows = guesses.map((g, i) => `<div class="score-row${i === diffs[0].i ? " winner" : ""}">
        <span>${U.pname(i)}: ${g}</span><span>فرق ${Math.round(Math.abs(g - q.a) * 10) / 10}</span>
      </div>`).join("");
      const scr = U.h(`<div class="scr">
        ${U.backbar("الأقرب يكسب")}
        <div class="logo">🎯</div>
        <h2>الإجابة: ${q.a}</h2>
        <p class="sub">${U.pname(diffs[0].i)} كان الأقرب وخد ٣ نقط 🏅</p>
        <div class="card">${rows}</div>
        <button class="btn">${round + 1 < total ? "السؤال اللي بعده ▶️" : "النتيجة 🏁"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove(); round++;
        if (round < total) ask(); else final();
      };
      U.show(root, scr);
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("الأقرب يكسب")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أحسن مخمّن: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "aqrab"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
