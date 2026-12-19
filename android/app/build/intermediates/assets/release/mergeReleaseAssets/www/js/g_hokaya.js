/* ============ حكاية من غير كلام ============ */
"use strict";
Shalla.register({
  id: "hokaya",
  name: "حكاية من غير كلام",
  emoji: "🎭",
  players: "٤-١٢",
  tag: "مثّل من غير ما تتكلم وفريقك يحزر",
  bg: "linear-gradient(150deg,#f43f5e,#4c0519)",
  start(root, U) {
    const D = ShallaData.GABEIN;
    const ROUNDS_EACH = 2, WORDS_PER_TURN = 3;
    let players = 4, teamScores = [0, 0], pool = [], turnNo = 0;
    U.playerCountScreen(root, {
      title: "حكاية من غير كلام", emoji: "🎭", min: 4, max: 12, def: 6,
      cta: "يلا نبدأ 🚀",
      options: { level: true, packs: true },
      note: "الشلة بتتقسم فريقين بالترتيب (فردي فريق ١، زوجي فريق ٢). كل دور: واحد من الفريق يمثّل ٣ كلمات من غير صوت ولا كلام، وفريقه يحزر. كل كلمة صح = نقطة. كل فريق يلعب دورين.",
      onStart(n) { players = n; teamScores = [0, 0]; pool = U.packPool(D, "gabein"); turnNo = 0; actorPick(); }
    });
    function nextWord() { if (!pool.length) pool = U.shuffle(D.slice()); return pool.pop(); }
    const teamOf = t => (t % 2) + 1;
    function actorPick() {
      const team = teamOf(turnNo);
      const actorIdx = turnNo % players;
      const scr = U.h(`<div class="scr">
        ${U.backbar("حكاية من غير كلام")}
        <div class="center"><span class="pill">فريق ${team} · نقاطهم ${teamScores[team - 1]}</span></div>
        <h2>الممثل: ${U.pname(actorIdx)}</h2>
        <p class="sub">هيمثّل ${WORDS_PER_TURN} كلمات من غير صوت ولا كلام 🤫<br>فريق ${team} بس اللي يحزر… التانيين يتفرجوا 😈<br>مرّي الموبايل للممثل</p>
        <button class="btn">أنا الممثل — ورّيني أول كلمة 🎬</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); act(0, []); };
      U.show(root, scr);
    }
    function act(wi, results) {
      const word = nextWord();
      let t = U.secs(45), finished = false;
      const scr = U.h(`<div class="scr">
        ${U.backbar("حكاية من غير كلام")}
        <div class="center"><span class="pill">الكلمة ${U.num(wi + 1)} من ${U.num(WORDS_PER_TURN)}</span></div>
        <div class="timer-pill" data-t>${U.num(t)}</div>
        <div class="card"><div class="hint">الممثل بس اللي يشوف 🙈</div><div class="word">${word}</div></div>
        <div style="display:flex;gap:10px">
          <button class="btn good">فريقي خمّنها ✅</button>
          <button class="btn danger">عدّي ⏭️</button>
        </div>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const iv = setInterval(() => { t--; scr.querySelector("[data-t]").textContent = U.num(t); if (t <= 0) next(false); }, 1000);
      function next(got) {
        if (finished) return; finished = true;
        clearInterval(iv);
        results.push(got);
        if (got) teamScores[teamOf(turnNo) - 1]++;
        scr.remove();
        if (wi + 1 < WORDS_PER_TURN) act(wi + 1, results);
        else turnEnd(results);
      }
      scr.querySelectorAll(".btn")[0].onclick = () => next(true);
      scr.querySelectorAll(".btn")[1].onclick = () => next(false);
      U.show(root, scr);
    }
    function turnEnd(results) {
      const got = results.filter(Boolean).length;
      const last = turnNo + 1 >= ROUNDS_EACH * 2;
      const scr = U.h(`<div class="scr">
        ${U.backbar("حكاية من غير كلام")}
        <div class="logo">👏</div>
        <h2>فريق ${teamOf(turnNo)} جاب ${U.num(got)} من ${U.num(WORDS_PER_TURN)}</h2>
        <p class="sub">فريق ١: ${teamScores[0]} · فريق ٢: ${teamScores[1]}</p>
        <button class="btn">${last ? "النتيجة 🏁" : "دور الفريق التاني ▶️"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); if (last) final(); else { turnNo++; actorPick(); } };
      U.show(root, scr);
    }
    function final() {
      const [a, b] = teamScores;
      const scr = U.h(`<div class="scr">
        ${U.backbar("حكاية من غير كلام")}
        <div class="logo">🏆</div>
        <h2>${a === b ? "تعادل! 🤝" : `فريق ${a > b ? 1 : 2} كسب!`}</h2>
        <div class="score-row${a > b ? " winner" : ""}"><span>فريق ١</span><span>${U.pts(a)}</span></div>
        <div class="score-row${b > a ? " winner" : ""}"><span>فريق ٢</span><span>${U.pts(b)}</span></div>
        <button class="btn" style="margin-top:14px">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "hokaya"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
