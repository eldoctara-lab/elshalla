/* ============ كلمة وكلمة ============ */
"use strict";
Shalla.register({
  id: "kelma",
  name: "كلمة وكلمة",
  emoji: "🔤",
  players: "٣-١٠",
  tag: "كلمة تبدأ بآخر حرف… قبل ما العداد يخلص",
  bg: "linear-gradient(150deg,#7c3aed,#2e1065)",
  start(root, U) {
    let players = 3, lives = [], alive = [], used = new Set(), cur = 0, letter = "";
    U.playerCountScreen(root, {
      title: "كلمة وكلمة", emoji: "🔤", min: 3, max: 10, def: 5,
      cta: "يلا نبدأ 🚀",
      options: { level: true },
      note: "الشاشة هتقول حرف: قول كلمة تبدأ بيه بصوت عالي، اكتبها، وعدّي الموبايل. الكلمة الجاية تبدأ بآخر حرف منها. عندك ثواني معدودة وممنوع التكرار! اللي يقفش عليه العداد يخسر روح — ٣ أرواح.",
      onStart(n) {
        players = n;
        lives = Array(players).fill(3);
        alive = Array.from({ length: players }, (_, i) => i);
        cur = U.pick(alive);
        letter = "أبتهجدرزسشصطعفقكلمنهوي"[Math.floor(Math.random() * 23)];
        turn();
      }
    });
    function turn() {
      if (alive.length === 1) return final();
      let t = U.secs(12), finished = false;
      const scr = U.h(`<div class="scr">
        ${U.backbar("كلمة وكلمة")}
        <div class="center"><span class="pill">${alive.length} عايشين</span></div>
        <div class="timer-pill" data-t>${U.num(t)}</div>
        <h2>${U.pname(cur)} — كلمة تبدأ بحرف</h2>
        <div class="timer-big">${letter}</div>
        <input class="name-input" data-w placeholder="اكتب الكلمة اللي قلتها" maxlength="20" style="margin:10px 0">
        <button class="btn good">قالها ✅</button>
        <button class="btn danger">مش عارف / وقت خلص ❌</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const iv = setInterval(() => { t--; scr.querySelector("[data-t]").textContent = U.num(t); if (t <= 0) fail(); }, 1000);
      function norm(ch) { return { "ة": "ه", "ى": "ي", "أ": "ا", "إ": "ا", "آ": "ا", "ؤ": "و", "ئ": "ي" }[ch] || ch; }
      function ok() {
        if (finished) return;
        const w = scr.querySelector("[data-w]").value.trim();
        if (!w) return;
        const first = norm(w[0]), last = norm(w[w.length - 1]);
        if (first !== norm(letter)) { flash(scr, `«${w}» مش بتبدأ بحرف ${letter} 😅`); return; }
        if (used.has(w.toLowerCase())) { flash(scr, "الكلمة دي اتقالت قبل كده! جرّب غيرها 🔁"); return; }
        finished = true;
        clearInterval(iv);
        used.add(w.toLowerCase());
        letter = last;
        const idx = alive.indexOf(cur);
        cur = alive[(idx + 1) % alive.length];
        scr.remove();
        turn();
      }
      function fail() {
        if (finished) return; finished = true;
        clearInterval(iv);
        lives[cur]--;
        const out = lives[cur] <= 0;
        if (out) alive = alive.filter(a => a !== cur);
        scr.remove();
        const nxt = U.h(`<div class="scr">
          ${U.backbar("كلمة وكلمة")}
          <div class="logo">⏰</div>
          <h2>العداد وقف على ${U.pname(cur)}!</h2>
          <p class="sub">${out ? "خسر كل أرواحه… خرج من اللعبة 😵" : `خسر روح 💔 — فاضل له ${lives[cur]} ${lives[cur] === 1 ? "روح" : "أرواح"}`}</p>
          <button class="btn">${alive.length === 1 ? "النتيجة 🏁" : "كمّلوا ▶️"}</button>
        </div>`);
        root.appendChild(nxt); U.wireHome(nxt);
        nxt.querySelector(".btn").onclick = () => {
          nxt.remove();
          if (alive.length === 1) return final();
          cur = alive[(alive.indexOf(cur) + 1) % alive.length] ?? alive[0];
          turn();
        };
        U.show(root, nxt);
      }
      scr.querySelectorAll(".btn")[0].onclick = ok;
      scr.querySelectorAll(".btn")[1].onclick = fail;
      U.show(root, scr);
      scr.querySelector("[data-w]").focus();
    }
    function flash(scr, msg) {
      let p = scr.querySelector("[data-err]");
      if (!p) { p = U.h(`<p class="sub" data-err style="color:var(--red)"></p>`); scr.appendChild(p); }
      p.textContent = msg;
    }
    function final() {
      const winner = alive[0];
      const scr = U.h(`<div class="scr">
        ${U.backbar("كلمة وكلمة")}
        <div class="logo">🏆</div>
        <h2>آخر واحد فضل!</h2>
        <h1 class="title">👑 ${U.pname(winner)}</h1>
        <div>${U.scoreRows(lives, { winnerIdx: winner, out: lives.map((l, i) => l <= 0 ? i : -1).filter(i => i >= 0) })}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "kelma"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
