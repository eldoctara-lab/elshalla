/* ============ حاكم جلاد ============ */
"use strict";
Shalla.register({
  id: "hakem",
  name: "حاكم جلاد",
  emoji: "⚖️",
  players: "٤-١٠",
  tag: "مين الحرامي؟ المفتش يقول والجلاد ينفّذ",
  bg: "linear-gradient(150deg,#ca8a04,#713f12)",
  start(root, U) {
    let players = 4, roles = [], tries = 3;
    U.playerCountScreen(root, {
      title: "حاكم جلاد", emoji: "⚖️", min: 4, max: 10, def: 6,
      cta: "وزّع الأدوار 🤫",
      note: "أدوار سرية: حاكم وجلاد ومفتش وحرامي، والباقي أهل البلد. المفتش يعلن نفسه وعنده ٣ محاولات يمسك الحرامي. صاد: الحاكم يحكم والجلاد ينفّذ. غلط: الحرامي يكسب.",
      onStart(n) {
        players = n;
        roles = U.shuffle(["حاكم 👑", "جلاد 🪓", "مفتش 🕵️", "حرامي 🥷", ...Array(Math.max(0, players - 4)).fill("من أهل البلد 🙂")]);
        tries = 3;
        deal();
      }
    });
    function deal() {
      U.dealFlow(root, {
        title: "حاكم جلاد", players,
        makeCard(i) {
          const r = roles[i];
          const desc = {
            "حاكم 👑": "إنت الحاكم. لو المفتش مسك الحرامي، إنت اللي هتقول العقاب (اختار من الاقتراحات أو من دماغك).",
            "جلاد 🪓": "إنت الجلاد. إنت اللي هتنفّذ حكم الحاكم على الحرامي… بهزار طبعًا 😄",
            "مفتش 🕵️": "إنت المفتش. هتعلن نفسك وعندك ٣ محاولات بس تعرف مين الحرامي.",
            "حرامي 🥷": "إنت الحرامي! مثّل إنك من أهل البلد… ولو المفتش معرفكش في ٣ محاولات، إنت الكسبان 😈"
          }[r] || "إنت من أهل البلد. راقب المفتش… ولو شاكك في حد خبّي شكك 😏";
          return { secret: r !== "من أهل البلد 🙂", html: `<div class="big">${r}</div><div class="hint" style="font-size:17px;line-height:1.9">${desc}</div>` };
        },
        onDone: inspector
      });
    }
    function inspector(msg) {
      const scr = U.h(`<div class="scr">
        ${U.backbar("حاكم جلاد")}
        <div class="center"><span class="pill">${tries === 1 ? "فاضل للمفتش محاولة واحدة" : tries === 2 ? "فاضل للمفتش محاولتين" : "فاضل للمفتش ٣ محاولات"}</span></div>
        <div class="logo">🕵️</div>
        <h2>المفتش يعلن نفسه!</h2>
        <p class="sub">${msg || "المفتش يقول بصوت عالي «أنا المفتش»… والحرامي يحافظ على وشه 😶<br>كل واحد تاني يخبي دوره."}</p>
        <button class="btn">المفتش هيتهم حد ⚖️</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); accuse(); };
      U.show(root, scr);
    }
    function accuse() {
      const scr = U.h(`<div class="scr">
        ${U.backbar("حاكم جلاد")}
        <h2>مين الحرامي يا مفتش؟ 🥷</h2>
        <p class="sub">اختار مين اللي تتهمه (المفتش نفسه ميختارش نفسه يعني 😄)</p>
        <div data-list></div>
      </div>`);
      const list = scr.querySelector("[data-list]");
      for (let i = 0; i < players; i++) {
        const b = U.h(`<button class="vote-btn">${U.pname(i)}</button>`);
        b.onclick = () => { scr.remove(); reveal(i); };
        list.appendChild(b);
      }
      root.appendChild(scr); U.wireHome(scr);
      U.show(root, scr);
    }
    function reveal(i) {
      if (roles[i] === "حرامي 🥷") return caught(i);
      tries--;
      if (tries <= 0) return escaped();
      const scr = U.h(`<div class="scr">
        ${U.backbar("حاكم جلاد")}
        <div class="logo">❌</div>
        <h2>مش هو!</h2>
        <p class="sub">${U.pname(i)} بريء… ركّز يا مفتش 😅</p>
        <button class="btn">كمّل التحقيق 🔍</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelector(".btn").onclick = () => { scr.remove(); inspector(); };
      U.show(root, scr);
    }
    function caught(i) {
      const punish = U.pick(ShallaData.HAKEM_PUNISH);
      const scr = U.h(`<div class="scr">
        ${U.backbar("حاكم جلاد")}
        <div class="logo">🚨</div>
        <h2>المفتش مسك الحرامي!</h2>
        <p class="sub">الحرامي هو <b>${U.pname(i)}</b> 🥷</p>
        <div class="card"><div class="hint">⚖️ حكم الحاكم (اقتراح مننا):</div><div class="word">${punish}</div><div class="hint">الجلاد ينفّذ فورًا… بالهزار طبعًا 😄</div></div>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "hakem"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
    function escaped() {
      const idx = roles.indexOf("حرامي 🥷");
      const scr = U.h(`<div class="scr">
        ${U.backbar("حاكم جلاد")}
        <div class="logo">🥷</div>
        <h2>الحرامي أفلت!</h2>
        <h1 class="title">👑 ${U.pname(idx)}</h1>
        <p class="sub">٣ محاولات وكلها غلط… الحرامي كان قاعد بيتفرج عليكم 😈<br>المفتش يعمل ١٠ عدة ضغط عقاب للفشل 😂</p>
        <button class="btn">العبوا تاني 🔁</button>
        <button class="btn ghost">🏠 رجوع للشلة</button>
      </div>`);
      root.appendChild(scr); U.wireHome(scr);
      scr.querySelectorAll(".btn")[0].onclick = () => { U.goHome(); location.hash = "hakem"; };
      scr.querySelectorAll(".btn")[1].onclick = () => U.goHome();
      U.celebrate(root);
      U.show(root, scr);
    }
  }
});
