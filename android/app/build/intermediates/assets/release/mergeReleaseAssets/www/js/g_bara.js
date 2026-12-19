/* ============ برا الموضوع ============ */
"use strict";
Shalla.register({
  id: "bara",
  name: "مين برا الموضوع؟",
  emoji: "🤐",
  players: "٤-١٢",
  tag: "كلمة سرية للكل… إلا واحد مش فاهم حاجة",
  bg: "linear-gradient(150deg,#0d9488,#134e4a)",
  start(root, U) {
    const D = ShallaData.BARA;
    let ROUNDS = 3;
    let players = 4, round = 0, scores = [], spyIdx = 0, spyOrder = [], pool = [], topic = null, caught = false;

    U.playerCountScreen(root, {
      title: "مين برا الموضوع؟", emoji: "🤐", min: 4, max: 12, def: 4,
      cta: "يلا نبدأ 🚀",
      options: { rounds: [3, 5, 7], level: true, packs: true },
      note: "الكل بيشوف نفس الكلمة السرية إلا واحد «برا الموضوع». اسألوا بعض عنها بالدور من غير ما تقولوها… واكشفوا مين مش فاهم حاجة. ٣ جولات.",
      onStart(n) {
        players = n;
        ROUNDS = U.settings.rounds || 3;
        scores = Array(players).fill(0);
        pool = U.packPool(D, "bara", w => ({ w, c: (ShallaData.PACKS[U.settings.pack] || {}).label || "حزمة" }));
        spyOrder = [];
        while (spyOrder.length < ROUNDS) spyOrder = spyOrder.concat(U.shuffle([...Array(players).keys()]));
        spyOrder = spyOrder.slice(0, ROUNDS);
        round = 1;
        startRound();
      }
    });

    function startRound() {
      topic = pool.pop();
      spyIdx = spyOrder[round - 1];
      caught = false;
      U.dealFlow(root, {
        title: "مين برا الموضوع؟", players,
        roundLabel: `الجولة ${U.num(round)} من ${U.num(ROUNDS)}`,
        makeCard(i) {
          if (i === spyIdx) return {
            secret: true,
            html: `<div class="big" style="color:#fda4af">🤐 إنت برا الموضوع!</div>
                   <div class="hint" style="font-size:17px;line-height:1.9">مفيش كلمة عندك.<br>اسمع الأسئلة والإجابات ومثّل إنك فاهم… ولو عرفت الكلمة، احزرها من غير ما تبان 😈</div>`
          };
          return { secret: false, html: `<div class="hint">الموضوع: ${topic.c} · الكلمة السرية 🤫</div><div class="word">${topic.w}</div><div class="hint">متقولهاش صريحة!</div>` };
        },
        onDone: discuss
      });
    }

    function discuss() {
      U.discussScreen(root, {
        title: "مين برا الموضوع؟", emoji: "💬", heading: "اسألوا بعض!",
        tip: `بالدور: كل واحد يسأل حد سؤال عن «${topic.c}» من غير ما يقول الكلمة. اللي إجابته غريبة أو سطحية… ده غالبًا برا الموضوع 😏`,
        seconds: 90, cta: "خلصنا — صوّتوا 🗳️",
        onDone: vote
      });
    }

    function vote() {
      U.voteFlow(root, {
        title: "مين برا الموضوع؟", players,
        prompt: "مين برا الموضوع برأيك؟",
        onDone(votes) { reveal(votes, 0); }
      });
    }

    function reveal(votes, step) {
      const maxVotes = Math.max(...votes);
      caught = votes[spyIdx] > 0 && votes[spyIdx] === maxVotes;
      const lines = votes.map((v, i) => v > 0 ? `${U.pname(i)}: ${v} صوت` : null).filter(Boolean);
      let html = "", cta = "";
      if (step === 0) {
        html = `<div class="logo">🥁</div><h2>الأصوات اتحسبت…</h2><p class="sub">${lines.join("<br>")}</p>`;
        cta = "مين برا الموضوع؟ 👀";
      } else if (step === 1) {
        html = `<div class="logo">🤐</div><h2>اللي برا الموضوع كان…</h2>
                <h1 class="title" style="color:#fda4af">${U.pname(spyIdx)}</h1>
                <p class="sub">الكلمة كانت: <b style="color:var(--gold)">${topic.w}</b> (${topic.c})</p>`;
        cta = "شوفوا النتيجة";
      } else {
        if (caught) {
          html = `<div class="logo">🚨</div><h2>اتكشف!</h2><p class="sub">القعدة عرفته.<br>كل واحد فيهم ياخد <b>+2</b> نقطة.</p>`;
          for (let i = 0; i < players; i++) if (i !== spyIdx) scores[i] += 2;
          cta = "فرصته الأخيرة 🎯";
        } else {
          html = `<div class="logo">😈</div><h2>أفلت!</h2><p class="sub">${U.pname(spyIdx)} فضل برا الموضوع ومحدش كشفه.<br>ياخد <b>+3</b> نقاط.</p>`;
          scores[spyIdx] += 3;
          cta = "النتايج 📊";
        }
      }
      const scr = U.h(`<div class="scr">${U.backbar("مين برا الموضوع؟")}${html}<button class="btn">${cta}</button></div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => {
        scr.remove();
        if (step < 2) reveal(votes, step + 1);
        else if (caught) spyGuess();
        else showScore();
      };
      U.show(root, scr);
    }

    function spyGuess() {
      const others = U.shuffle(D.filter(t => t.w !== topic.w)).slice(0, 3);
      const opts = U.shuffle([topic, ...others]);
      const scr = U.h(`<div class="scr">
        ${U.backbar("مين برا الموضوع؟")}
        <div class="logo">🎯</div>
        <h2>فرصة أخيرة!</h2>
        <p class="sub">لو «برا الموضوع» عرف الكلمة ياخد نقطتين. الموضوع كان: <b>${topic.c}</b></p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      opts.forEach(t => {
        const b = U.h(`<button class="vote-btn">${t.w}</button>`);
        b.onclick = () => {
          const right = t.w === topic.w;
          if (right) { scores[spyIdx] += 2; b.textContent = t.w + " ✅ صح! +2"; b.style.borderColor = "var(--green)"; }
          else {
            b.textContent = t.w + " ❌ غلط!"; b.style.borderColor = "var(--red)";
            [...list.children].forEach(x => {
              if (x.textContent === topic.w) { x.style.borderColor = "var(--green)"; x.textContent = topic.w + " ✅ (دي كانت الصح)"; }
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
        ${U.backbar("مين برا الموضوع؟")}
        <div class="center"><span class="pill">بعد الجولة ${U.num(round)} من ${U.num(ROUNDS)}</span></div>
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
        ${U.backbar("مين برا الموضوع؟")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        ${winners.length === 1
          ? `<h1 class="title">👑 ${U.pname(winners[0])}</h1><p class="sub">أحسن واحد في القعدة!</p>`
          : `<h1 class="title">تعادل! 🤝</h1><p class="sub">${winners.map(U.pname).join(" و ")}</p>`}
        <div>${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "bara"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
