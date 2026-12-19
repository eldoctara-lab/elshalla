/* ============ كذّاب الزهر ============ */
"use strict";
Shalla.register({
  id: "dice",
  name: "كذّاب الزهر",
  emoji: "🎲",
  players: "٢-٨",
  tag: "زوّد على الرقم… أو قوله: كذاب!",
  bg: "linear-gradient(150deg,#16a34a,#14532d)",
  start(root, U) {
    const FACES = ["⚀","⚁","⚂","⚃","⚄","⚅"];
    let players = 2, lives = [], alive = [], dice = [], cur = 0, claim = null;
    U.playerCountScreen(root, {
      title: "كذّاب الزهر", emoji: "🎲", min: 2, max: 8, def: 4,
      cta: "ارموا الزهر 🎲",
      note: "كل واحد بيرمي زهر سري يشوفه هو بس. بعدين عروض بالدور: «فيه على الأقل X من الرقم Y على كل الترابيزة». اللي بعدك يا يزوّد العرض يا يقول «كذاب!» ويكشف كل الزهر. الغلطان يخسر روح — عندك روحين.",
      onStart(n) {
        players = n;
        lives = Array(players).fill(2);
        alive = Array.from({ length: players }, (_, i) => i);
        newRound();
      }
    });
    function newRound() {
      dice = alive.map(() => 1 + Math.floor(Math.random() * 6));
      claim = null;
      cur = alive[0];
      deal();
    }
    function deal() {
      U.dealFlow(root, {
        title: "كذّاب الزهر", players,
        roundLabel: "زهرك السري 🎲",
        makeCard(i) {
          const idx = alive.indexOf(i);
          if (idx < 0) return { secret: false, html: `<div class="big">🍿 خرجت من اللعبة</div><div class="hint">اتفرج على المعركة!</div>` };
          return { secret: true, html: `<div class="hint">زهرك السري 🤫 محدش يشوفه غيرك</div><div class="word" style="font-size:64px">${FACES[dice[idx] - 1]}</div><div class="hint">فتكره كويس… وهتقول فيه كام رقم زيه على الترابيزة كلها</div>` };
        },
        onDone: () => bidIntro(cur)
      });
    }
    function bidIntro(p) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("كذّاب الزهر")}
        <div class="center"><span class="pill">${alive.length} لاعبين · الزهر المرمي: ${alive.length}</span></div>
        <h2>العرض الحالي</h2>
        <div class="card"><div class="word">${claim ? `${U.num(claim.count)} من الرقم ${U.num(FACES[claim.face - 1])}` : "مفيش عرض لسه"}</div>
        <div class="hint">${claim ? "آخر واحد قاله: " + U.pname(claim.by) : "إنت أول واحد يقول عرض"}</div></div>
        <p class="sub">الموبايل مع ${U.pname(p)}</p>
        <button class="btn">أنا ${U.pname(p)} — هلعب دوري 🎲</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); bid(p); };
      U.show(root, scr);
    }
    function bid(p) {
      let cnt = claim ? claim.count : 1, face = claim ? claim.face : 1;
      const scr = U.h(`<div class="scr">
        ${U.backbar("كذّاب الزهر")}
        <h2>${U.pname(p)}</h2>
        <p class="sub">العرض الحالي: <b>${claim ? `${U.num(claim.count)} من ${U.num(FACES[claim.face - 1])}` : "—"}</b> · زهرك إنت: <b>${FACES[dice[alive.indexOf(p)] - 1]}</b></p>
        <div class="optrow"><span>العدد:</span><button class="opt" data-cm>−</button><b data-c>${cnt}</b><button class="opt" data-cp>+</button></div>
        <div class="optrow"><span>الرقم:</span><button class="opt" data-fm>−</button><b data-f style="font-size:28px">${FACES[face - 1]}</b><button class="opt" data-fp>+</button></div>
        <button class="btn good">أزوّد العرض 🔼</button>
        ${claim ? `<button class="btn danger">كذاب! 🚨</button>` : ""}
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const cEl = scr.querySelector("[data-c]"), fEl = scr.querySelector("[data-f]");
      scr.querySelector("[data-cm]").onclick = () => { if (cnt > 1) cEl.textContent = --cnt; };
      scr.querySelector("[data-cp]").onclick = () => { if (cnt < alive.length) cEl.textContent = ++cnt; };
      scr.querySelector("[data-fm]").onclick = () => { if (face > 1) fEl.textContent = FACES[--face - 1]; };
      scr.querySelector("[data-fp]").onclick = () => { if (face < 6) fEl.textContent = FACES[++face - 1]; };
      const btns = scr.querySelectorAll(".btn");
      btns[0].onclick = () => {
        if (claim && (cnt < claim.count || (cnt === claim.count && face <= claim.face))) {
          let err = scr.querySelector("[data-err]");
          if (!err) { err = U.h(`<p class="sub" data-err style="color:var(--red)"></p>`); scr.appendChild(err); }
          err.textContent = "العرض الجديد لازم يبقى أعلى من اللي قبله — عدد أكبر، أو نفس العدد برقم أعلى 😉";
          return;
        }
        claim = { count: cnt, face, by: p };
        cur = alive[(alive.indexOf(p) + 1) % alive.length];
        scr.remove();
        bidIntro(cur);
      };
      if (btns[1]) btns[1].onclick = () => { scr.remove(); showdown(p); };
      U.show(root, scr);
    }
    function showdown(caller) {
      const actual = dice.filter(d => d === claim.face).length;
      const bidderWasRight = actual >= claim.count;
      const loser = bidderWasRight ? caller : claim.by;
      lives[loser]--;
      const out = lives[loser] <= 0;
      if (out) alive = alive.filter(a => a !== loser);
      const table = alive.map((a, i) => `${U.pname(a)}: ${FACES[dice[i] - 1]}`).join(" · ");
      const scr = U.h(`<div class="scr">
        ${U.backbar("كذّاب الزهر")}
        <div class="logo">🎲</div>
        <h2>كشف الزهر!</h2>
        <div class="card"><div class="word" style="font-size:18px">${table}</div>
        <div class="hint">العرض كان: ${U.num(claim.count)} من ${U.num(FACES[claim.face - 1])} — الحقيقة: ${U.num(actual)}</div></div>
        <h2>${bidderWasRight ? `${U.pname(claim.by)} كان صادق!` : `${U.pname(claim.by)} كان بيكذب! 🚨`}</h2>
        <p class="sub">${U.pname(loser)} ${out ? "خسر كل أرواحه… خرج 😵" : `خسر روح 💔 — فاضل له ${lives[loser]}`}</p>
        <button class="btn">${alive.length === 1 ? "النتيجة 🏁" : "جولة جديدة 🎲"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); if (alive.length === 1) final(); else newRound(); };
      U.show(root, scr);
    }
    function final() {
      const winner = alive[0];
      const scr = U.h(`<div class="scr">
        ${U.backbar("كذّاب الزهر")}
        <div class="logo">🏆</div>
        <h2>أمهر كذاب على الترابيزة!</h2>
        <h1 class="title">👑 ${U.pname(winner)}</h1>
        <div>${U.scoreRows(lives, { winnerIdx: winner, out: lives.map((l, i) => l <= 0 ? i : -1).filter(i => i >= 0) })}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "dice"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
