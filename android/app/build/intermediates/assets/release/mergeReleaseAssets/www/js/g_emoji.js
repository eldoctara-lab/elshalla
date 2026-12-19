/* ============ خمّن من الإيموجي ============ */
"use strict";
Shalla.register({
  id: "emoji",
  name: "خمّن من الإيموجي",
  emoji: "🎬",
  players: "٢-١٢",
  tag: "أفلام وأغانٍ ومسلسلات متكتبة بالإيموجي… خمّنها",
  bg: "linear-gradient(150deg,#ec4899,#7c2d12)",
  start(root, U) {
    const BANK = [
      { e: "🦁👑", a: "الأسد الملك" }, { e: "🕷️🧑", a: "سبايدر مان" }, { e: "🚢🧊💔", a: "تيتانيك" },
      { e: "🧙‍♂️💍🌋", a: "سيد الخواتم" }, { e: "⚡👓🪄", a: "هاري بوتر" }, { e: "🦖🌴", a: "جوراسيك بارك" },
      { e: "👨‍🍳🐀🍲", a: "خلطة بيطة (الطباخ)" }, { e: "🧞‍♂️🪔🐒", a: "علاء الدين" }, { e: "🐟🔍🌊", a: "فايندنغ نيمو" },
      { e: "❄️👸⛄", a: "فروزن" }, { e: "🐼🥋", a: "كونغ فو باندا" }, { e: "🤖💙🗑️", a: "وال-إي" },
      { e: "🇪🇬🍢😂", a: "الإرهاب والكباب" }, { e: "🎓🇺🇸😎", a: "صعيدي في الجامعة الأمريكية" },
      { e: "🧑‍⚖️😇🔫", a: "البريء" }, { e: "👓🤓🚌", a: "الناظر" }, { e: "🐑🎬", a: "لمبي" },
      { e: "👴🏫👨‍👩‍👦", a: "الكبير أوي" }, { e: "🏝️👮‍♂️😂", a: "جزيرة الضحك" }, { e: "🥁💃🎤", a: "الفرح" },
      { e: "🌙🍲🛌", a: "السحور" }, { e: "🎆🕌🍬", a: "رمضان" }, { e: "🐟🧂🌸", a: "شم النسيم" },
      { e: "⚽🇪🇬🏆", a: "منتخب مصر" }, { e: "🦅🔴⚪", a: "الأهلي" }, { e: "🏹⚪⚫", a: "الزمالك" },
      { e: "🚌💨😤", a: "الميكروباص" }, { e: "🛺🔊", a: "التوك توك" }, { e: "🚇👥😩", a: "مترو الأنفاق" },
      { e: "🍛🧅🍝", a: "الكشري" }, { e: "🫘🍞🌅", a: "فول وطعمية" }, { e: "🍃🍚🍗", a: "الملوخية" },
      { e: "🐦🍚😋", a: "الحمام المحشي" }, { e: "🧀🥞🍯", a: "الفطير المشلتت" }, { e: "🍢🥙🔥", a: "الكبدة الإسكندراني" },
      { e: "📱🔋😱", a: "الموبايل فصل شحن" }, { e: "📶🐢😡", a: "النت بطيء" }, { e: "💡🕯️😤", a: "الكهربا قطعت" },
      { e: "🎤🎶🇪🇬", a: "عمرو دياب" }, { e: "🎸🎩🎵", a: "محمد منير" }, { e: "🎹❤️🎶", a: "أم كلثوم" },
      { e: "🌴🏖️☀️", a: "الغردقة" }, { e: "🕌🎈🎉", a: "المولد" }, { e: "💍🎂🎊", a: "الفرح" },
      { e: "👶🍭🎉", a: "السبوع" }, { e: "📚✏️😰", a: "الامتحانات" }, { e: "🏫🎒😴", a: "أول يوم مدرسة" },
      { e: "🛋️📺🍿", a: "سهرة فيلم" }, { e: "☕🃏🗣️", a: "قعدة قهوة" }, { e: "🛏️⏰😭", a: "الصحيان بدري" }
    ];
    let players = 4, scores = [], pool = [], round = 0, total = 6;
    U.playerCountScreen(root, {
      title: "خمّن من الإيموجي", emoji: "🎬", min: 2, max: 12, def: 4,
      cta: "يلا نخمّن 🤔",
      options: { rounds: [6, 10, 14] },
      note: "كل جولة بتظهر حاجة متكتبة بالإيموجي (فيلم، أغنية، أكلة، موقف…). أول واحد يخمّنها صح ياخد نقطة. اللي يقولها غلط يسكت للجولة دي 😄",
      onStart(n) {
        players = n; scores = Array(players).fill(0); round = 0;
        total = U.settings.rounds || 6;
        pool = U.shuffle(BANK.slice());
        ask();
      }
    });

    function ask() {
      if (!pool.length) pool = U.shuffle(BANK.slice());
      const r = pool.pop();
      const secs = U.secs(40);
      const scr = U.h(`<div class="scr">
        ${U.backbar("خمّن من الإيموجي")}
        <div class="center"><span class="pill">جولة ${U.num(round + 1)} من ${U.num(total)}</span></div>
        <div class="card"><div class="word" style="font-size:52px;line-height:1.4">${r.e}</div></div>
        <div class="timer-pill" data-t>${U.num(secs)}</div>
        <button class="btn">شوف الإجابة 🔍</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      let t = secs, done = false;
      const tEl = scr.querySelector("[data-t]");
      const iv = setInterval(() => { t--; if (t <= 0) { clearInterval(iv); show(); return; } tEl.textContent = U.num(t); }, 1000);
      function show() { if (done) return; done = true; clearInterval(iv); scr.remove(); answer(r); }
      scr.querySelector(".btn").onclick = show;
      U.show(root, scr);
    }

    function answer(r) {
      const grid = Array.from({ length: players }, (_, i) => `<button class="vote-btn" data-p="${i}">${U.pname(i)}</button>`).join("");
      const scr = U.h(`<div class="scr">
        ${U.backbar("خمّن من الإيموجي")}
        <div class="card"><div class="hint">الإجابة</div><div class="big">${r.a}</div></div>
        <h2>مين خمّنها صح؟</h2>
        <div class="votelist" data-list>${grid}</div>
        <button class="btn ghost" data-none>محدش عرفها 😅</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll("[data-p]").forEach(b => b.onclick = () => { scores[+b.dataset.p] += 1; scr.remove(); next(); });
      scr.querySelector("[data-none]").onclick = () => { scr.remove(); next(); };
      U.show(root, scr);
    }

    function next() { round++; if (round >= total) return final(); ask(); }

    function final() {
      const max = Math.max(...scores);
      const winners = scores.map((s, i) => s === max ? i : -1).filter(i => i >= 0);
      const scr = U.h(`<div class="scr">
        ${U.backbar("خمّن من الإيموجي")}
        <div class="logo">🏆</div>
        <h2>اللعبة خلصت!</h2>
        <p class="sub">${winners.length > 1 ? "تعادل! 🤝 " + winners.map(i => U.pname(i)).join(" و ") : "أكتر واحد خمّن: " + U.pname(winners[0])}</p>
        <div class="card">${U.scoreRows(scores, { winnerIdx: winners.length === 1 ? winners[0] : -1 })}</div>
        <button class="btn ghost" data-again>العبوا تاني 🔁</button>
        <button class="btn" data-home>🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector("[data-again]").onclick = () => { scr.remove(); U.goHome(); location.hash = "emoji"; };
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
