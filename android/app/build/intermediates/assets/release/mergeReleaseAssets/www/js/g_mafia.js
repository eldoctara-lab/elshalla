/* ============ المافيا ============ */
"use strict";
Shalla.register({
  id: "mafia",
  name: "المافيا",
  emoji: "🔪",
  players: "٥-١٥",
  tag: "ليل ونهار وأدوار سرية… القرية ضد المافيا",
  bg: "linear-gradient(150deg,#334155,#0f172a)",
  start(root, U) {
    const ROLES = ShallaData.MAFIA_ROLES;
    let players = 5, roles = [], alive = [], night = 0;

    U.modeChoice(root, { id: "mafia", title: "المافيا", emoji: "🔪", onSame() {
    U.playerCountScreen(root, {
      title: "المافيا", emoji: "🔪", min: 5, max: 15, def: 7,
      cta: "وزّع الأدوار 🤫",
      note: "أدوار سرية: مافيا ومحقق وطبيب وأهل قرية. بالليل الكل يغمض والحكم (الموبايل) يصحّي كل دور بالترتيب. بالنهار كلام وتصويت. القرية تكسب لو كشفت المافيا كلها، والمافيا تكسب لو بقت قد الأهل.",
      onStart(n) {
        players = n;
        assignRoles();
        deal();
      }
    });
    } });

    function assignRoles() {
      const mafiaCount = players <= 7 ? 1 : players <= 11 ? 2 : 3;
      const list = [];
      for (let i = 0; i < mafiaCount; i++) list.push("mafia");
      list.push("detective", "doctor");
      if (players >= 7) list.push("seer");
      if (players >= 9) list.push("sniper");
      while (list.length < players) list.push("villager");
      roles = U.shuffle(list);
      alive = Array.from({ length: players }, (_, i) => i);
      night = 1;
    }

    function deal() {
      U.dealFlow(root, {
        title: "المافيا", players,
        makeCard(i) {
          const r = ROLES[roles[i]];
          return {
            secret: roles[i] !== "villager",
            html: `<div class="big">${r.name}</div><div class="hint" style="font-size:17px;line-height:1.9">${r.desc}</div>`
          };
        },
        onDone: scenarioScreen
      });
    }

    let scenario = null;
    function scenarioScreen() {
      scenario = U.pick(ShallaData.MAFIA_SCENARIOS);
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        <div class="center"><span class="pill">السيناريو</span></div>
        <h1 class="title" style="font-size:30px">${scenario.name}</h1>
        <div class="card"><div class="word" style="font-size:19px">${scenario.text}</div></div>
        <p class="sub">الأدوار زي ما هي — السيناريو بس بيغير حكاية الليلة 😄</p>
        <button class="btn">ابدأوا الليلة الأولى 🌙</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); nightStart(); };
      U.show(root, scr);
    }

    function nightStart() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        <div class="center"><span class="pill">الليلة ${night} 🌙</span></div>
        <div class="logo">🌙</div>
        <h2>الكل يغمض عينيه…</h2>
        <p class="sub">الحكم يمسك الموبايل وينفذ الخطوات بهدوء. محدش يبص!</p>
        <button class="btn">1️⃣ المافيا تفتح عينها</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); mafiaPick(); };
      U.show(root, scr);
    }

    function pickFrom(title, options, cb) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        <h2>${title}</h2>
        <p class="sub">الحكم يدوس بصمت… والباقي مغمضين 🤫</p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      options.forEach(i => {
        const b = U.h(`<button class="vote-btn">${U.pname(i)}</button>`);
        b.onclick = () => { scr.remove(); cb(i); };
        list.appendChild(b);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }

    let victim = -1, saved = -1;
    function mafiaPick() {
      pickFrom("🔪 المافيا: اختاروا ضحية الليلة", alive, v => {
        victim = v;
        const hasDoctor = roles.some((r, i) => r === "doctor" && alive.includes(i));
        if (hasDoctor) doctorPick(); else { saved = -1; detectiveStep(); }
      });
    }
    function doctorPick() {
      pickFrom("💉 الطبيب: مين يحمي الليلة؟", alive, s => { saved = s; detectiveStep(); });
    }
    function detectiveStep() {
      const hasDetective = roles.some((r, i) => r === "detective" && alive.includes(i));
      if (hasDetective) {
        pickFrom("🕵️ المحقق: يسأل عن مين؟", alive, q => {
          const isMafia = roles[q] === "mafia";
          const scr = U.h(`<div class="scr">
            ${U.backbar("المافيا")}
            <div class="card"><div class="big">${isMafia ? "أيوه — ده مافيا 🔪" : "لأ — ده بريء 🙂"}</div></div>
            <button class="btn">تمام، اقفل عينيك</button>
          </div>`);
          root.appendChild(scr); U.wireHome(scr);
          scr.querySelector(".btn").onclick = () => { scr.remove(); sniperStep(); };
          U.show(root, scr);
        });
      } else sniperStep();
    }

    let sniperShot = -1, sniperUsed = false;
    function sniperStep() {
      sniperShot = -1;
      const hasSniper = roles.some((r, i) => r === "sniper" && alive.includes(i));
      if (!hasSniper || sniperUsed) return seerStep();
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        <h2>🎯 القناص: تضرب حد الليلة؟</h2>
        <p class="sub">معاك رصاصة واحدة بس في اللعبة كلها. اختار بحكمة… أو احتفظ بيها.</p>
        <div data-list></div>
        <button class="btn ghost" data-hold>مش هيضرب الليلة</button>
      </div>`);
      const list = scr.querySelector("[data-list]");
      alive.forEach(i => {
        const b = U.h(`<button class="vote-btn">${U.pname(i)}</button>`);
        b.onclick = () => { sniperShot = i; sniperUsed = true; scr.remove(); seerStep(); };
        list.appendChild(b);
      });
      scr.querySelector("[data-hold]").onclick = () => { scr.remove(); seerStep(); };
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }

    function seerStep() {
      const hasSeer = roles.some((r, i) => r === "seer" && alive.includes(i));
      if (!hasSeer) return dayStart();
      pickFrom("🔮 العرّاف: يشوف دور مين؟", alive, q => {
        const r = ROLES[roles[q]];
        const scr = U.h(`<div class="scr">
          ${U.backbar("المافيا")}
          <div class="card"><div class="hint">دور ${U.pname(q)} هو</div><div class="big">${r.name}</div></div>
          <button class="btn">تمام، اقفل عينيك</button>
        </div>`);
        root.appendChild(scr); U.wireHome(scr);
        scr.querySelector(".btn").onclick = () => { scr.remove(); dayStart(); };
        U.show(root, scr);
      });
    }

    function dayStart() {
      const died = victim !== saved ? victim : -1;
      const shot = sniperShot >= 0 && sniperShot !== saved ? sniperShot : -1;
      const deaths = [...new Set([died, shot].filter(d => d >= 0))];
      deaths.forEach(d => { alive = alive.filter(a => a !== d); });
      sniperShot = -1;
      const win = checkWin();
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        <div class="logo">☀️</div>
        <h2>الصبح جاه…</h2>
        <div class="card"><div class="big">${deaths.length ? deaths.map(d => `💀 ${U.pname(d)} مات الليلة اللي فاتت`).join("<br>") : "🙌 محدش مات — الطبيب جابها في آخر لحظة!"}</div></div>
        ${deaths.some(d => roles[d] === "mafia") ? `<p class="sub" style="color:var(--green)">وكان فيهم من المافيا! 🔪</p>` : ""}
        ${win ? "" : `<button class="btn">اتناقشوا وصوّتوا 🗳️</button>`}
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      if (win) { scr.remove(); return endGame(win); }
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        U.discussScreen(root, {
          title: "المافيا", emoji: "💬", heading: "اتناقشوا!",
          tip: "مين شكله مريب؟ مين بيدافع عن مين؟ وبعد الكلام تصويت: مين يخرج من القرية؟",
          seconds: 90, cta: "صوّتوا 🗳️",
          onDone: dayVote
        });
      };
      U.show(root, scr);
    }

    function dayVote() {
      // vote among alive players only — custom: map votes back
      U.voteFlow(root, {
        title: "المافيا", players,
        prompt: "مين يخرج من القرية؟",
        candidates: alive,
        voters: alive,
        onDone(votes) {
          let top = -1, topVotes = 0, tie = false;
          votes.forEach((v, i) => {
            if (!alive.includes(i)) return;
            if (v > topVotes) { top = i; topVotes = v; tie = false; }
            else if (v === topVotes && v > 0) tie = true;
          });
          if (top === -1 || tie) {
            // no elimination
            const scr = U.h(`<div class="scr">
              ${U.backbar("المافيا")}
              <div class="logo">🤷</div>
              <h2>مفيش أغلبية — محدش خرج</h2>
              <button class="btn">الليلة الجاية 🌙</button>
            </div>`);
            root.appendChild(scr); U.wireHome(scr);
            scr.querySelector(".btn").onclick = () => { scr.remove(); night++; nightStart(); };
            U.show(root, scr);
            return;
          }
          alive = alive.filter(a => a !== top);
          const wasMafia = roles[top] === "mafia";
          const win = checkWin();
          const scr = U.h(`<div class="scr">
            ${U.backbar("المافيا")}
            <div class="logo">⚖️</div>
            <h2>القرية قررت…</h2>
            <div class="card"><div class="big">${U.pname(top)} خرج من اللعبة</div>
            <div class="hint">${wasMafia ? "وكان مافيا! 🔪🎉" : "وكان بريء… 😬"}</div></div>
            <button class="btn">${win ? "النتيجة 🏁" : "الليلة الجاية 🌙"}</button>
          </div>`);
          root.appendChild(scr); U.wireHome(scr);
          scr.querySelector(".btn").onclick = () => {
            scr.remove();
            if (win) endGame(win); else { night++; nightStart(); }
          };
          U.show(root, scr);
        }
      });
    }

    function checkWin() {
      const mafias = alive.filter(i => roles[i] === "mafia").length;
      const others = alive.length - mafias;
      if (mafias === 0) return "village";
      if (mafias >= others) return "mafia";
      return null;
    }

    function endGame(win) {
      const mafias = roles.map((r, i) => r === "mafia" ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("المافيا")}
        ${win === "village"
          ? `<div class="logo">🎉</div><h2>القرية كسبت!</h2><p class="sub">كل المافيا اتكشفت. عاشت القرية 🏘️</p>`
          : `<div class="logo">🔪</div><h2>المافيا كسبت!</h2><p class="sub">المافيا بقت قد الأهل… اللعبة بقت ليهم 😈</p>`}
        <h2>الأدوار كانت:</h2>
        <div>${roles.map((r, i) => `<div class="score-row"><span>${U.pname(i)}</span><span>${ROLES[r].name}</span></div>`).join("")}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "mafia"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
