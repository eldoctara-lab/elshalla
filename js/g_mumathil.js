/* ============ مين الممثل؟ ============ */
"use strict";
Shalla.register({
  id: "mumathil",
  name: "مين الممثل؟",
  emoji: "🎭",
  players: "٤-٨",
  tag: "الكل بيعمل نفس الحركة… إلا واحد بيمثّل",
  bg: "linear-gradient(150deg,#7c3aed,#4c1d95)",
  start(root, U) {
    const D = ShallaData.MUMATHIL;
    const ROUNDS = 3;
    let players = 4, round = 0, scores = [], actorIdx = 0, actorOrder = [], pool = [], mission = "", votes = [], caught = false;

    U.playerCountScreen(root, {
      title: "مين الممثل؟", emoji: "🎭", min: 4, max: 8, def: 4,
      cta: "يلا نبدأ 🚀",
      note: "كل واحد هياخد نفس المهمة السرية إلا واحد «الممثل» — وفي العدّ الكل يعمل الحركة في نفس اللحظة، والممثل يحاول يمثّل إنه عارف زيكم. ٣ جولات.",
      onStart(n) {
        players = n;
        scores = Array(players).fill(0);
        pool = U.shuffle(D.slice());
        actorOrder = [];
        while (actorOrder.length < ROUNDS) actorOrder = actorOrder.concat(U.shuffle([...Array(players).keys()]));
        actorOrder = actorOrder.slice(0, ROUNDS);
        round = 1;
        startRound();
      }
    });

    function startRound() {
      mission = pool.pop();
      actorIdx = actorOrder[round - 1];
      votes = Array(players).fill(0);
      caught = false;
      U.dealFlow(root, {
        title: "مين الممثل؟", players,
        roundLabel: `الجولة ${round} من ${ROUNDS}`,
        makeCard(i) {
          if (i === actorIdx) return {
            secret: true,
            html: `<div class="big" style="color:#fda4af">🎭 إنت الممثل!</div>
                   <div class="hint" style="font-size:17px;line-height:1.9">مفيش مهمة عندك.<br>لما الكل يعمل الحركة، مثّل إنك عارف واعمل زيهم من غير ما حد ياخد باله 😈</div>`
          };
          return { secret: false, html: `<div class="hint">مهمتك السرية 🤫</div><div class="word">${mission}</div>` };
        },
        onDone() {
          U.bigCountdown(root, {
            title: "مين الممثل؟",
            hint: "استعدوا تعملوا الحركة كلكم في نفس اللحظة…",
            onDone: discuss
          });
        }
      });
    }

    function discuss() {
      U.discussScreen(root, {
        title: "مين الممثل؟", emoji: "🕵️", heading: "اتناقشوا!",
        tip: "مين عمل الحركة غلط؟ مين اتأخر؟ مين كان بيبص للتانيين عشان يقلدهم؟ 😏",
        seconds: 60, cta: "خلصنا — صوّتوا 🗳️",
        onDone: vote
      });
    }

    function vote() {
      U.voteFlow(root, {
        title: "مين الممثل؟", players,
        prompt: "مين الممثل برأيك؟",
        onDone(v) { votes = v; reveal(0); }
      });
    }

    function reveal(step) {
      const maxVotes = Math.max(...votes);
      caught = votes[actorIdx] > 0 && votes[actorIdx] === maxVotes;
      const lines = votes.map((v, i) => v > 0 ? `${U.pname(i)}: ${v} صوت` : null).filter(Boolean);
      let html = "", cta = "";
      if (step === 0) {
        html = `<div class="logo">🥁</div><h2>التصويت خلص…</h2><p class="sub">${lines.join("<br>")}</p>`;
        cta = "مين الممثل؟ 👀";
      } else if (step === 1) {
        html = `<div class="logo">🎭</div><h2>الممثل كان…</h2>
                <h1 class="title" style="color:#fda4af">${U.pname(actorIdx)}</h1>
                <p class="sub">المهمة كانت: <b style="color:var(--gold)">${mission}</b></p>`;
        cta = "شوفوا النتيجة";
      } else {
        if (caught) {
          html = `<div class="logo">🚨</div><h2>اتكشف!</h2><p class="sub">القعدة كشفت الممثل.<br>كل واحد فيهم ياخد <b>+2</b> نقطة.</p>`;
          for (let i = 0; i < players; i++) if (i !== actorIdx) scores[i] += 2;
          cta = "فرصة الممثل الأخيرة 🎯";
        } else {
          html = `<div class="logo">😈</div><h2>الممثل أفلت!</h2><p class="sub">${U.pname(actorIdx)} مثّلها صح ومحدش كشفه.<br>ياخد <b>+3</b> نقاط.</p>`;
          scores[actorIdx] += 3;
          cta = "النتايج 📊";
        }
      }
      const scr = U.h(`<div class="scr">${U.backbar("مين الممثل؟")}${html}<button class="btn">${cta}</button></div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (step < 2) reveal(step + 1);
        else if (caught) actorGuess();
        else showScore();
      };
      U.show(root, scr);
    }

    function actorGuess() {
      const others = U.shuffle(D.filter(m => m !== mission)).slice(0, 2);
      const opts = U.shuffle([mission, ...others]);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين الممثل؟")}
        <div class="logo">🎯</div>
        <h2>فرصة أخيرة للممثل!</h2>
        <p class="sub">لو عرف المهمة الحقيقية ياخد نقطتين. اختار:</p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      opts.forEach(m => {
        const b = U.h(`<button class="vote-btn">${m}</button>`);
        b.onclick = () => {
          const right = m === mission;
          if (right) { scores[actorIdx] += 2; b.textContent = m + " ✅ صح! +2 للممثل"; b.style.borderColor = "var(--green)"; }
          else {
            b.textContent = m + " ❌ غلط!"; b.style.borderColor = "var(--red)";
            [...list.children].forEach(x => {
              if (x.textContent === mission) { x.style.borderColor = "var(--green)"; x.textContent = mission + " ✅ (دي كانت الصح)"; }
            });
          }
          [...list.children].forEach(x => x.disabled = true);
          const cont = U.h(`<button class="btn">النتايج 📊</button>`);
          cont.onclick = () => { scr.remove(); showScore(); };
          list.appendChild(cont);
        };
        list.appendChild(b);
      });
"use strict";
Shalla.register({
  id: "mumathil",
  name: "مين الممثل؟",
  emoji: "🎭",
  players: "٤-٨",
  tag: "الكل بيعمل نفس الحركة… إلا واحد بيمثّل",
  bg: "linear-gradient(150deg,#7c3aed,#4c1d95)",
  start(root, U) {
    const D = ShallaData.MUMATHIL;
    const ROUNDS = 3;
    let players = 4, round = 0, scores = [], actorIdx = 0, actorOrder = [], pool = [], mission = "", votes = [], caught = false;

    U.playerCountScreen(root, {
      title: "مين الممثل؟", emoji: "🎭", min: 4, max: 8, def: 4,
      cta: "يلا نبدأ 🚀",
      note: "كل واحد هياخد نفس المهمة السرية إلا واحد «الممثل» — وفي العدّ الكل يعمل الحركة في نفس اللحظة، والممثل يحاول يمثّل إنه عارف زيكم. ٣ جولات.",
      onStart(n) {
        players = n;
        scores = Array(players).fill(0);
        pool = U.shuffle(D.slice());
        actorOrder = [];
        while (actorOrder.length < ROUNDS) actorOrder = actorOrder.concat(U.shuffle([...Array(players).keys()]));
        actorOrder = actorOrder.slice(0, ROUNDS);
        round = 1;
        startRound();
      }
    });

    function startRound() {
      mission = pool.pop();
      actorIdx = actorOrder[round - 1];
      votes = Array(players).fill(0);
      caught = false;
      U.dealFlow(root, {
        title: "مين الممثل؟", players,
        roundLabel: `الجولة ${round} من ${ROUNDS}`,
        makeCard(i) {
          if (i === actorIdx) return {
            secret: true,
            html: `<div class="big" style="color:#fda4af">🎭 إنت الممثل!</div>
                   <div class="hint" style="font-size:17px;line-height:1.9">مفيش مهمة عندك.<br>لما الكل يعمل الحركة، مثّل إنك عارف واعمل زيهم من غير ما حد ياخد باله 😈</div>`
          };
          return { secret: false, html: `<div class="hint">مهمتك السرية 🤫</div><div class="word">${mission}</div>` };
        },
        onDone() {
          U.bigCountdown(root, {
            title: "مين الممثل؟",
            hint: "استعدوا تعملوا الحركة كلكم في نفس اللحظة…",
            onDone: discuss
          });
        }
      });
    }

    function discuss() {
      U.discussScreen(root, {
        title: "مين الممثل؟", emoji: "🕵️", heading: "اتناقشوا!",
        tip: "مين عمل الحركة غلط؟ مين اتأخر؟ مين كان بيبص للتانيين عشان يقلدهم؟ 😏",
        seconds: 60, cta: "خلصنا — صوّتوا 🗳️",
        onDone: vote
      });
    }

    function vote() {
      U.voteFlow(root, {
        title: "مين الممثل؟", players,
        prompt: "مين الممثل برأيك؟",
        onDone(v) { votes = v; reveal(0); }
      });
    }

    function reveal(step) {
      const maxVotes = Math.max(...votes);
      caught = votes[actorIdx] > 0 && votes[actorIdx] === maxVotes;
      const lines = votes.map((v, i) => v > 0 ? `${U.pname(i)}: ${v} صوت` : null).filter(Boolean);
      let html = "", cta = "";
      if (step === 0) {
        html = `<div class="logo">🥁</div><h2>التصويت خلص…</h2><p class="sub">${lines.join("<br>")}</p>`;
        cta = "مين الممثل؟ 👀";
      } else if (step === 1) {
        html = `<div class="logo">🎭</div><h2>الممثل كان…</h2>
                <h1 class="title" style="color:#fda4af">${U.pname(actorIdx)}</h1>
                <p class="sub">المهمة كانت: <b style="color:var(--gold)">${mission}</b></p>`;
        cta = "شوفوا النتيجة";
      } else {
        if (caught) {
          html = `<div class="logo">🚨</div><h2>اتكشف!</h2><p class="sub">القعدة كشفت الممثل.<br>كل واحد فيهم ياخد <b>+2</b> نقطة.</p>`;
          for (let i = 0; i < players; i++) if (i !== actorIdx) scores[i] += 2;
          cta = "فرصة الممثل الأخيرة 🎯";
        } else {
          html = `<div class="logo">😈</div><h2>الممثل أفلت!</h2><p class="sub">${U.pname(actorIdx)} مثّلها صح ومحدش كشفه.<br>ياخد <b>+3</b> نقاط.</p>`;
          scores[actorIdx] += 3;
          cta = "النتايج 📊";
        }
      }
      const scr = U.h(`<div class="scr">${U.backbar("مين الممثل؟")}${html}<button class="btn">${cta}</button></div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (step < 2) reveal(step + 1);
        else if (caught) actorGuess();
        else showScore();
      };
      U.show(root, scr);
    }

    function actorGuess() {
      const others = U.shuffle(D.filter(m => m !== mission)).slice(0, 2);
      const opts = U.shuffle([mission, ...others]);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين الممثل؟")}
        <div class="logo">🎯</div>
        <h2>فرصة أخيرة للممثل!</h2>
        <p class="sub">لو عرف المهمة الحقيقية ياخد نقطتين. اختار:</p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      opts.forEach(m => {
        const b = U.h(`<button class="vote-btn">${m}</button>`);
        b.onclick = () => {
          const right = m === mission;
          if (right) { scores[actorIdx] += 2; b.textContent = m + " ✅ صح! +2 للممثل"; b.style.borderColor = "var(--green)"; }
          else {
            b.textContent = m + " ❌ غلط!"; b.style.borderColor = "var(--red)";
            [...list.children].forEach(x => {
              if (x.textContent === mission) { x.style.borderColor = "var(--green)"; x.textContent = mission + " ✅ (دي كانت الصح)"; }
            });
          }
          [...list.children].forEach(x => x.disabled = true);
          const cont = U.h(`<button class="btn">النتايج 📊</button>`);
          cont.onclick = () => { scr.remove(); showScore(); };
          list.appendChild(cont);
        };
        list.appendChild(b);
      });
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }

    function showScore() {
      const last = round >= ROUNDS;
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين الممثل؟")}
        <div class="center"><span class="pill">بعد الجولة ${round} من ${ROUNDS}</span></div>
        <h2>النتايج 📊</h2>
        <div>${U.scoreRows(scores)}</div>
        <button class="btn">${last ? "النتيجة النهائية 🏁" : "الجولة الجاية ▶️"}</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (!last) { round++; startRound(); }
        else final();
      };
      U.show(root, scr);
    }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين الممثل؟")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">كسبان الليلة!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { scr.remove(); U.goHome(); location.hash = "mumathil"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
