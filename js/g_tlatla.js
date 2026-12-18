/* ============ تلاتة وتلاتة — قول ٣ حاجات وواحدة كدبة ============ */
"use strict";
Shalla.register({
  id: "tlatla",
  name: "تلاتة وتلاتة",
  emoji: "🤥",
  players: "٣-١٠",
  tag: "قول ٣ حاجات وواحدة منهم كدبة… والشلة تحزر",
  bg: "linear-gradient(150deg,#f59e0b,#7c2d12)",
  start(root, U) {
    let players = 4, scores = [], prompts = [], turnIdx = 0;
    U.playerCountScreen(root, {
      title: "تلاتة وتلاتة", emoji: "🤥", min: 3, max: 10, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { level: true },
      note: "كل واحد في دوره يقول ٣ حاجات عن نفسه، واحدة منهم كدبة. الباقي يصوّتوا: مين الكدبة؟ اللي يعرف الكدبة ياخد نقطة، واللي يضحك عليهم ياخد نقطتين عن كل واحد غلط.",
      onStart(n) {
        players = n; scores = Array(players).fill(0); turnIdx = 0;
        prompts = U.shuffle((window.ShallaData.TLATLA || []).slice());
        turn(0);
      }
    });

    function nextPrompt() {
      if (!prompts.length) prompts = U.shuffle((window.ShallaData.TLATLA || []).slice());
      return prompts.pop() || "قول ٣ حاجات عن نفسك، واحدة منهم كدبة";
    }

    function turn(p) {
      const prompt = nextPrompt();
      const secs = U.secs(60);
      const scr = U.h(`<div class="scr">
        ${U.backbar("تلاتة وتلاتة")}
        <div class="center"><span class="pill">دور ${U.pname(p)}</span></div>
        <div class="logo">🗣️</div>
        <h2>${prompt}</h2>
        <p class="sub">قولهم بصوت عالي… والكدبة تخليها طبيعية أوي 😏</p>
        <div class="timer-pill" data-t>${U.num(secs)}</div>
        <button class="btn">خلصت ✅</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      let t = secs, done = false;
      const tEl = scr.querySelector("[data-t]");
      const iv = setInterval(() => {
        t--; if (t <= 0) { clearInterval(iv); go(); return; }
        tEl.textContent = U.num(t);
      }, 1000);
      function go() { if (done) return; done = true; clearInterval(iv); scr.remove(); pickLie(p, prompt); }
      scr.querySelector(".btn").onclick = go;
      U.show(root, scr);
    }

    function pickLie(p, prompt) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("تلاتة وتلاتة")}
        <div class="center"><span class="pill">${U.pname(p)} بس يشوف</span></div>
        <div class="logo">🤫</div>
        <h2>الكدبة كانت رقم كام؟</h2>
        <p class="sub">دوس بسرعة قبل ما حد يبص على الشاشة</p>
        <button class="btn ghost" data-n="1">١</button>
        <button class="btn ghost" data-n="2">٢</button>
        <button class="btn ghost" data-n="3">٣</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll("[data-n]").forEach(b => b.onclick = () => {
        scr.remove(); vote(0, +b.dataset.n, p, prompt, {});
      });
      U.show(root, scr);
    }

    function vote(v, lie, p, prompt, votes) {
      votes = votes || {};
      if (v === p) return vote(v + 1, lie, p, prompt, votes);
      if (v >= players) return reveal(p, lie, votes);
      const scr = U.h(`<div class="scr">
        ${U.backbar("تلاتة وتلاتة")}
        <div class="center"><span class="pill">دور ${U.pname(v)} في التصويت</span></div>
        <div class="logo">🕵️</div>
        <h2>${U.pname(p)} كدب في أنهي رقم؟</h2>
        <p class="sub">الموبايل مع ${U.pname(v)}… والاختيار ليه</p>
        <button class="btn ghost" data-n="1">١</button>
        <button class="btn ghost" data-n="2">٢</button>
        <button class="btn ghost" data-n="3">٣</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll("[data-n]").forEach(b => b.onclick = () => {
        votes[v] = +b.dataset.n;
        scr.remove();
        vote(v + 1, lie, p, prompt, votes);
      });
      U.show(root, scr);
    }

    function reveal(p, lie, votes) {
      let right = 0, wrong = 0;
      Object.keys(votes).forEach(k => { if (votes[k] === lie) right++; else wrong++; });
      const pts = wrong * 2;
      scores[p] += pts;
      Object.keys(votes).forEach(k => { if (votes[k] === lie) scores[+k] += 1; });
      const scr = U.h(`<div class="scr">
        ${U.backbar("تلاتة وتلاتة")}
        <div class="logo">${wrong > right ? "😈" : "😅"}</div>
        <h2>الكدبة كانت رقم ${lie === 1 ? "١" : lie === 2 ? "٢" : "٣"}</h2>
        <p class="sub">${U.pname(p)} ضحك على <b>${wrong}</b> و${right} عرفوا الكدبة</p>
        <div class="card"><div class="big">${U.pname(p)} خد +${pts} نقطة</div></div>
        <button class="btn">${p + 1 < players ? "اللي بعده ▶️" : "النتيجة 🏁"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (p + 1 < players) turn(p + 1); else final();
      };
      U.show(root, scr);
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("تلاتة وتلاتة")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أحسن كدّاب في الشلة: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "tlatla"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
