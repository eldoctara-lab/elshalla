/* ============ سؤال وجواب ============ */
"use strict";
Shalla.register({
  id: "quiz",
  name: "سؤال وجواب",
  emoji: "🧠",
  players: "فريقين",
  tag: "أقسام ونقاط — فريق ضد فريق",
  bg: "linear-gradient(150deg,#2563eb,#1e3a8a)",
  start(root, U) {
    const board = U.pick(ShallaData.QUIZ);
    const scores = [0, 0];
    let turnTeam = 1, left = 0;
    const used = new Set();
    U.playerCountScreen(root, {
      title: "سؤال وجواب", emoji: "🧠", min: 2, max: 2, def: 2,
      cta: "افتحوا اللوحة 🎯",
      note: "فريقين قصاد بعض. اللوحة فيها ٦ أقسام × ٣ أسئلة (٢٠٠/٤٠٠/٦٠٠ نقطة). الفريق يختار سؤال: جاوب صح ياخد نقاطه، غلط الفريق التاني ياخد فرصته بنص القيمة. أعلى نقاط تكسب.",
      onStart() {
        playerNamesSet();
        left = board.cats.length * 3;
        boardScreen();
      }
    });
    function playerNamesSet() {
      // فريقين: نستخدم أسماء ثابتة لو مدخلتش
      if (!U.names) return;
    }
    const tname = t => (U.pname(0) !== "لاعب ١" ? `${U.pname(0)} (فريق ١)` : "فريق ١");
    const t2name = () => (U.pname(1) !== "لاعب ٢" ? `${U.pname(1)} (فريق ٢)` : "فريق ٢");
    function boardScreen() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("سؤال وجواب")}
        <div class="center"><span class="pill">الدور: ${turnTeam === 1 ? tname() : t2name()}</span></div>
        <p class="sub">${tname()}: ${U.pts(scores[0])} · ${t2name()}: ${U.pts(scores[1])}</p>
        <div data-board style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px"></div>
      </div>`);
      const grid = scr.querySelector("[data-board]");
      board.cats.forEach((cat, ci) => {
        const col = U.h(`<div style="display:flex;flex-direction:column;gap:8px"></div>`);
        col.appendChild(U.h(`<div class="pill" style="text-align:center">${cat.name}</div>`));
        cat.qs.forEach((q, qi) => {
          const key = ci + "-" + qi;
          const cell = U.h(`<button class="opt" style="font-size:18px;padding:14px 0" ${used.has(key) ? "disabled" : ""}>${used.has(key) ? "·" : q.p}</button>`);
          if (!used.has(key)) cell.onclick = () => { used.add(key); scr.remove(); question(cat.name, q, turnTeam); };
          col.appendChild(cell);
        });
        grid.appendChild(col);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }
    function question(catName, q, team, stolen) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("سؤال وجواب")}
        <div class="center"><span class="pill">${catName} · ${U.pts(stolen ? Math.round(q.p / 2) : q.p)}${stolen ? " (فرصة مسروقة!)" : ""}</span></div>
        <h2>${team === 1 ? tname() : t2name()}</h2>
        <div class="card"><div class="word" style="font-size:20px">${q.q}</div></div>
        <button class="btn" data-show>اظهروا الجواب 👀</button>
        <div data-ans style="display:none">
          <div class="card" style="border-color:var(--green)"><div class="word" style="font-size:20px">${q.a}</div></div>
          <div style="display:flex;gap:10px">
            <button class="btn good">جاوبنا صح ✅</button>
            <button class="btn danger">غلط ❌</button>
          </div>
        </div>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-show]").onclick = () => {
        scr.querySelector("[data-show]").style.display = "none";
        scr.querySelector("[data-ans]").style.display = "block";
      };
      const [ok, no] = scr.querySelectorAll("[data-ans] .btn");
      ok.onclick = () => {
        scores[team - 1] += stolen ? Math.round(q.p / 2) : q.p;
        scr.remove(); next();
      };
      no.onclick = () => {
        if (!stolen) { scr.remove(); question(catName, q, team === 1 ? 2 : 1, true); }
        else { scr.remove(); next(); }
      };
      U.show(root, scr);
      function next() {
        turnTeam = turnTeam === 1 ? 2 : 1;
        left--;
        if (left <= 0) final();
        else boardScreen();
      }
    }
    function final() {
      const [a, b] = scores;
      const scr = U.h(`<div class="scr">
        ${U.backbar("سؤال وجواب")}
        <div class="logo">🏆</div>
        <h2>${a === b ? "تعادل! 🤝" : `${a > b ? tname() : t2name()} كسب!`}</h2>
        <div class="score-row${a > b ? " winner" : ""}"><span>${tname()}</span><span>${U.pts(a)}</span></div>
        <div class="score-row${b > a ? " winner" : ""}"><span>${t2name()}</span><span>${U.pts(b)}</span></div>
        <button class="btn" style="margin-top:14px">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "quiz"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
