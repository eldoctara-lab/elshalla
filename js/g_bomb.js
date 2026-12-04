/* ============ القنبلة ============ */
"use strict";
Shalla.register({
  id: "bomb",
  name: "القنبلة",
  emoji: "💣",
  players: "٣-١٢",
  tag: "جاوب بسرعة ومرّر… قبل ما تفجر في إيدك",
  bg: "linear-gradient(150deg,#dc2626,#7f1d1d)",
  start(root, U) {
    const D = ShallaData.BOMB;
    let players = 3, lives = [], current = 0, alive = [], pool = [], fuseTimer = null, fuseTotal = 0, fuseLeft = 0, exploded = false;

    U.playerCountScreen(root, {
      title: "القنبلة", emoji: "💣", min: 3, max: 12, def: 4,
      cta: "ولّع الفتيل 🔥",
      options: { level: true },
      note: "القنبلة بتدق ومعاها طلب. قول إجابة صح ومرّر الموبايل على طول! اللي تنفجر في إيده يخسر روح 💔 — عندك ٣ أرواح. آخر واحد عايش يكسب.",
      onStart(n) {
        players = n;
        lives = Array(players).fill(3);
        alive = Array.from({ length: players }, (_, i) => i);
        pool = U.shuffle(D.slice());
        current = U.pick(alive);
        nextTurn(true);
      }
    });

    function nextPrompt() {
      if (pool.length === 0) pool = U.shuffle(D.slice());
      return pool.pop();
    }

    function nextTurn(first) {
      if (alive.length === 1) return final();
      exploded = false;
      // random fuse 18-40s, hidden
      fuseTotal = (18000 + Math.random() * 22000) * (U.settings.level === "مجنون" ? 0.6 : 1);
      fuseLeft = fuseTotal;
      const prompt = nextPrompt();
      const scr = U.h(`<div class="scr">
        ${U.backbar("القنبلة")}
        <div class="center"><span class="pill" data-alive>${alive.length} لاعبين عايشين · 💣 شغالة</span></div>
        <div class="bombwrap"><div class="bomb" data-bomb>💣</div></div>
        <div class="fuse"><div data-fuse style="width:100%"></div></div>
        <h2>${U.pname(current)}</h2>
        <div class="card ticking"><div class="word">${prompt}</div></div>
        <button class="btn good">جاوبت — مرّر بسرعة! 🏃</button>
        <p class="sub">قول الإجابة بصوت عالي الأول، وبعدين دوس</p>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const bombEl = scr.querySelector("[data-bomb]");
      const fuseEl = scr.querySelector("[data-fuse]");
      const t0 = Date.now();
      fuseTimer = setInterval(() => {
        fuseLeft = fuseTotal - (Date.now() - t0);
        const pct = Math.max(0, fuseLeft / fuseTotal * 100);
        fuseEl.style.width = pct + "%";
        if (pct < 35) bombEl.classList.add("fast");
        if (fuseLeft <= 0) {
          clearInterval(fuseTimer);
          explode(scr);
        }
      }, 100);
      scr.querySelector(".btn").onclick = () => {
        clearInterval(fuseTimer);
        // pass to next alive player
        const idx = alive.indexOf(current);
        current = alive[(idx + 1) % alive.length];
        scr.remove();
        nextTurn();
      };
      U.show(root, scr);
    }

    function explode(scr) {
      if (exploded) return;
      exploded = true;
      lives[current]--;
      const out = lives[current] <= 0;
      if (out) alive = alive.filter(i => i !== current);
      scr.innerHTML = `${U.backbar("القنبلة")}
        <div class="boom">💥</div>
        <h2>انفجرت في إيد ${U.pname(current)}!</h2>
        <p class="sub">${out ? `خسر كل أرواحه… خرج من اللعبة 😵` : `خسر روح 💔 — فاضل له ${lives[current]} ${lives[current] === 1 ? "روح" : "أرواح"}`}</p>
        <div data-rows></div>
        <button class="btn">${alive.length === 1 ? "النتيجة النهائية 🏁" : "كمّلوا ▶️"}</button>`;
      U.wireHome(scr);
      scr.querySelector("[data-rows]").innerHTML = U.scoreRows(lives, { out: lives.map((l, i) => l <= 0 ? i : -1).filter(i => i >= 0) });
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (alive.length === 1) final();
        else {
          const idx = alive.indexOf(current);
          current = alive[(idx + 1) % alive.length] ?? alive[0];
          nextTurn();
        }
      };
      U.show(root, scr);
    }

    function final() {
      const winner = alive[0];
      const scr = U.h(`<div class="scr">
        ${U.backbar("القنبلة")}
        <div class="logo">🏆</div>
        <h2>اللي نجا في الآخر…</h2>
        <h1 class="title">👑 ${U.pname(winner)}</h1>
        <p class="sub">آخر واحد القنبلة مفجرتش في إيده!</p>
        <div>${U.scoreRows(lives, { winnerIdx: winner, out: lives.map((l, i) => l <= 0 ? i : -1).filter(i => i >= 0) })}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "bomb"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
