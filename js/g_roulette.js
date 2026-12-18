/* ============ عجلة الشلة ============ */
"use strict";
Shalla.register({
  id: "roulette",
  name: "عجلة الشلة",
  emoji: "🎡",
  players: "٢-١٢",
  tag: "لف العجلة… اللي توقف عليه ينفّذ التحدي",
  bg: "linear-gradient(150deg,#f43f5e,#4c0519)",
  start(root, U) {
    let players = 4, scores = [], turnNo = 0, maxTurns = 8;
    const COLORS = ["#7c3aed", "#0891b2", "#f59e0b", "#ec4899", "#22c55e", "#ef4444", "#3b82f6", "#a855f7", "#14b8a6", "#f97316", "#e11d48", "#84cc16"];
    U.playerCountScreen(root, {
      title: "عجلة الشلة", emoji: "🎡", min: 2, max: 12, def: 4,
      cta: "يلا نلف 🎡",
      options: { rounds: [8, 12, 20], level: true },
      note: "العجلة تختار واحد وتحدي. نفّذ التحدي وخد نقطة… هرب؟ مفيش نقطة 😄",
      onStart(n) {
        players = n; scores = Array(players).fill(0); turnNo = 0;
        maxTurns = U.settings.rounds || 8;
        spin();
      }
    });

    function wheelSVG(n) {
      const cx = 150, cy = 150, R = 138, seg = 360 / n;
      let out = "";
      for (let i = 0; i < n; i++) {
        const a0 = (i * seg - 90) * Math.PI / 180;
        const a1 = ((i + 1) * seg - 90) * Math.PI / 180;
        const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
        const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
        const large = seg > 180 ? 1 : 0;
        out += `<path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 ${large} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z" fill="${COLORS[i % COLORS.length]}" stroke="#080d1a" stroke-width="2"/>`;
        const mid = (i * seg + seg / 2 - 90) * Math.PI / 180;
        const tx = cx + R * 0.62 * Math.cos(mid), ty = cy + R * 0.62 * Math.sin(mid);
        const label = U.pname(i).length > 9 ? U.pname(i).slice(0, 8) + "…" : U.pname(i);
        out += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" fill="#fff" font-size="${n > 8 ? 11 : 15}" font-weight="900" text-anchor="middle" dominant-baseline="middle" transform="rotate(${(i * seg + seg / 2).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)})" style="font-family:inherit">${U.esc(label)}</text>`;
      }
      return `<svg viewBox="0 0 300 300" class="wheel-svg" role="img" aria-label="عجلة أسماء الشلة">${out}
        <circle cx="150" cy="150" r="26" fill="#080d1a" stroke="#fde68a" stroke-width="3"/>
        <circle cx="150" cy="150" r="138" fill="none" stroke="#fde68a" stroke-width="4"/></svg>`;
    }

    function spin() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("عجلة الشلة")}
        <div class="center"><span class="pill">لفة ${U.num(turnNo + 1)} من ${U.num(maxTurns)}</span></div>
        <h2 data-name>مين هتوقف عليه؟</h2>
        <div class="wheelwrap">
          <div class="wheel-pointer" aria-hidden="true">▼</div>
          <div class="wheel-rot" data-rot>${wheelSVG(players)}</div>
        </div>
        <p class="sub" data-tip>دوس ولف العجلة…</p>
        <button class="btn" data-spin>لف العجلة 🎡</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      const nameEl = scr.querySelector("[data-name]");
      const tipEl = scr.querySelector("[data-tip]");
      const btn = scr.querySelector("[data-spin]");
      const rot = scr.querySelector("[data-rot]");
      btn.onclick = () => {
        btn.disabled = true;
        tipEl.textContent = "العجلة بتلف… استنى شوية 🌀";
        const who = Math.floor(Math.random() * players);
        const seg = 360 / players;
        const target = 360 * 6 + (360 - (who * seg + seg / 2));
        U.sfx("spin");
        rot.style.transition = "transform 3.6s cubic-bezier(.15,.72,.12,1)";
        requestAnimationFrame(() => { rot.style.transform = "rotate(" + target + "deg)"; });
        setTimeout(() => {
          nameEl.textContent = U.pname(who);
          nameEl.classList.remove("pop"); void nameEl.offsetWidth; nameEl.classList.add("pop");
          U.rightFX(scr);
        }, 3650);
        setTimeout(() => {
          const task = U.pick(window.ShallaData.ROULETTE);
          scr.remove();
          result(who, task);
        }, 4400);
      };
      U.show(root, scr);
    }

    function result(who, task) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("عجلة الشلة")}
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
        ${U.backbar("عجلة الشلة")}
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
