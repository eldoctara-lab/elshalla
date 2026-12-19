/* ============ غمزة ============ */
"use strict";
Shalla.register({
  id: "ghamza",
  name: "غمزة",
  emoji: "😉",
  players: "٤-١٦",
  tag: "قاتل خفي بيغمز… اتنين بس يقدروا يتهموه مع بعض",
  bg: "linear-gradient(150deg,#9f1239,#4c0519)",
  start(root, U) {
    let players = 4, killer = 0, alive = [];

    U.playerCountScreen(root, {
      title: "غمزة", emoji: "😉", min: 4, max: 16, def: 6,
      cta: "وزّع الأدوار 🤫",
      note: "واحد فيكم «القاتل» ومحدش يعرف مين هو. بيغمز لضحيته، واللي اتغمزله يستنى شوية وبعدين يعلن إنه خرج. لو اتنين اتفقوا على اتهام واحد وصابوا → القاتل انكشف. غلطوا → يخرجوا هما الاتنين.",
      onStart(n) {
        players = n;
        killer = Math.floor(Math.random() * players);
        alive = Array.from({ length: players }, (_, i) => i);
        deal();
      }
    });

    function deal() {
      U.dealFlow(root, {
        title: "غمزة", players,
        makeCard(i) {
          if (i === killer) return {
            secret: true,
            html: `<div class="big" style="color:#fda4af">🔪 إنت القاتل!</div>
                   <div class="hint" style="font-size:17px;line-height:1.9">اغمز لضحاياك واحد واحد… من غير ما حد يشوفك.<br>لو اتنين اتهموك مع بعض وصابوا، خلاص انكشفت 😈</div>`
          };
          return { secret: false, html: `<div class="big">🙂 إنت مش القاتل</div><div class="hint">عينك على القعدة… مين بيغمز لمين؟<br>لو اتغمزتلك، استنى شوية وبعدين أعلن خروجك.</div>` };
        },
        onDone: mainScreen
      });
    }

    function mainScreen(msg) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("غمزة")}
        <div class="center"><span class="pill">العايشين: ${U.num(alive.length)} من ${U.num(players)}</span></div>
        <h2>اللعبة شغالة 👁️</h2>
        ${msg ? `<p class="sub" style="color:var(--gold)">${msg}</p>` : `<p class="sub">القاتل بيغمز… لو اتغمزتلك اعلنها، ولو شاكين في حد اعملوا اتهام.</p>`}
        <button class="btn danger">اتغمزتلي 😵 — حد خرج</button>
        <button class="btn">اتهام ⚖️ (لاعبين مع بعض)</button>
        <div style="margin-top:14px">${U.scoreRows(alive.map(a => 1).reduce((acc,_,i)=>acc, players ? Array(players).fill(0) : []), {}).replaceAll("نقطة","")}</div>
      </div>`);
      // simpler: custom alive list instead of scoreRows hack
      const listBox = scr.querySelector("div[style]");
      listBox.innerHTML = "";
      for (let i = 0; i < players; i++) {
        const isAlive = alive.includes(i);
        listBox.appendChild(U.h(`<div class="score-row${isAlive ? "" : " out"}"><span>${U.pname(i)}</span><span>${isAlive ? "عايش 🙂" : "خرج 😵"}</span></div>`));
      }
      root.appendChild(scr); U.wireHome(scr);
      const [outBtn, accuseBtn] = scr.querySelectorAll(".btn");
      outBtn.onclick = () => { scr.remove(); pickOne("مين اتغمزتله وخرج؟ 😵", alive, idx => {
        alive = alive.filter(a => a !== idx);
        if (alive.length <= 2) return endGame(false);
        mainScreen(`${U.pname(idx)} خرج من اللعبة. فضل ${alive.length}.`);
      }); };
      accuseBtn.onclick = () => { scr.remove(); accuseFlow(); };
      U.show(root, scr);
    }

    function pickOne(title, options, cb) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("غمزة")}
        <h2>${title}</h2>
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

    function accuseFlow() {
      pickOne("مين أول واحد هيتهم؟ ⚖️", alive, a1 => {
        pickOne("ومين التاني المتفق معاه؟ (لازم واحد تاني)", alive.filter(a => a !== a1), a2 => {
          pickOne(`متفقين على مين؟ ${U.pname(a1)} و ${U.pname(a2)} بيتهموا…`, alive.filter(a => a !== a1 && a !== a2), suspect => {
            if (suspect === killer) endGame(true, [a1, a2]);
            else {
              alive = alive.filter(a => a !== a1 && a !== a2);
              if (alive.length <= 2) return endGame(false);
              mainScreen(`اتهام غلط! ${U.pname(a1)} و ${U.pname(a2)} خرجوا الاتنين 😱 فضل ${alive.length}.`);
            }
          });
        });
      });
    }

    function endGame(caught, accusers) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("غمزة")}
        ${caught
          ? `<div class="logo">🚨</div><h2>القاتل اتكشف!</h2>
             <h1 class="title" style="color:var(--green)">القعدة كسبت 🎉</h1>
             <p class="sub">${U.pname(accusers[0])} و ${U.pname(accusers[1])} اتهموا ${U.pname(killer)}… وكان هو القاتل فعلًا 🔪</p>`
          : `<div class="logo">🔪</div><h2>القاتل كسب!</h2>
             <h1 class="title" style="color:#fda4af">👑 ${U.pname(killer)}</h1>
             <p class="sub">فضل عايش هو وواحد بس… القاتل ${U.pname(killer)} كان بيغمز بهدوء طول الوقت 😈</p>`}
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "ghamza"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
