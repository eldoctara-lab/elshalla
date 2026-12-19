/* ============ مين فينا ============ */
"use strict";
Shalla.register({
  id: "fina",
  name: "مين فينا",
  emoji: "👉",
  players: "٣-١٢",
  tag: "مين فيكم أكتر واحد…؟ صوّتوا واضحكوا",
  bg: "linear-gradient(150deg,#db2777,#500724)",
  start(root, U) {
    const D = ShallaData.FINA;
    const ROUNDS = 7;
    let players = 3, round = 0, scores = [], pool = [];
    U.modeChoice(root, { id: "fina", title: "مين فينا", emoji: "👉", onSame() {
    U.playerCountScreen(root, {
      title: "مين فينا", emoji: "👉", min: 3, max: 12, def: 5,
      cta: "يلا نبدأ 🚀",
      note: "سؤال يظهر للكل زي «مين فينا أكتر واحد بيتأخر؟» وكل واحد يصوّت في سرية. اللي يجمع أصوات ياخد اللقب ونقطة 😂 ٧ أسئلة… وأكتر واحد يجمع ألقاب يبقى «بطل الشلة».",
      onStart(n) { players = n; scores = Array(players).fill(0); pool = U.shuffle(D.slice()); round = 1; ask(); }
    });
    } });
    function ask() {
      const q = pool.pop();
      U.voteFlow(root, {
        title: "مين فينا", players,
        prompt: q,
        onDone(votes) { reveal(q, votes); }
      });
    }
    function reveal(q, votes) {
      const max = Math.max(...votes);
      const tops = votes.map((v, i) => v === max ? i : -1).filter(i => i >= 0);
      tops.forEach(i => scores[i]++);
      const lines = votes.map((v, i) => v > 0 ? `${U.pname(i)}: ${v} ${v === 1 ? "صوت" : "أصوات"}` : null).filter(Boolean);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين فينا")}
        <div class="center"><span class="pill">السؤال ${U.num(round)} من ${U.num(ROUNDS)}</span></div>
        <h2>${q}</h2>
        <div class="logo">👉</div>
        <h1 class="title">${tops.map(U.pname).join(" و ")}</h1>
        <p class="sub">${lines.join(" · ")}</p>
        <button class="btn">${round < ROUNDS ? "السؤال الجاي ▶️" : "النتيجة 🏁"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); if (round < ROUNDS) { round++; ask(); } else final(); };
      U.show(root, scr);
    }
    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين فينا")}
        <div class="logo">🏆</div>
        <h2>بطل الشلة في الألقاب!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">جمع أكتر ألقاب… الشلة شافتك على حقيقتك 😂</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "fina"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
