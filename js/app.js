/* ============ الشلة — core helpers ============ */
"use strict";
window.Shalla = (() => {
  const app = () => document.getElementById("app");
  const games = [];
  let current = null;
  let playerNames = [];
  const settings = { rounds: 0, level: "هادي", pack: "" };

  function h(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])); }
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function pname(i) { return playerNames[i] || ("لاعب " + (i + 1)); }
  function names(n) { return Array.from({ length: n }, (_, i) => pname(i)); }
  function packPool(base, key, map) {
    const p = settings.pack && window.ShallaData && ShallaData.PACKS ? ShallaData.PACKS[settings.pack] : null;
    const extra = p && p[key] ? p[key].map(x => map ? map(x) : x) : [];
    return [...shuffle(base.slice()), ...shuffle(extra)];
  }
  function secs(s) { return settings.level === "مجنون" ? Math.max(10, Math.round(s * 0.6)) : s; }

  // ---------- screen management within a game root ----------
  function show(root, el) {
    root.querySelectorAll(".scr").forEach(s => s.classList.remove("on"));
    if (typeof el === "string") el = root.querySelector("#" + el);
    el.classList.add("on");
  }
  function backbar(title) {
    return `<div class="backbar">
      <button class="backbtn" data-home>🏠 الشلة</button>
      <div class="gametitle">${esc(title)}</div>
    </div>`;
  }

  // ---------- generic player-count screen ----------
  function playerCountScreen(root, { title, emoji, min, max, def, cta, note, options, onStart }) {
    let n = def;
    settings.rounds = 0; settings.level = "هادي";
    let optHtml = "";
    if (options && options.rounds) {
      optHtml += `<div class="optrow"><span>الجولات:</span>${options.rounds.map((r, i) => `<button class="opt${i === 0 ? " sel" : ""}" data-r="${r}">${r}</button>`).join("")}</div>`;
      settings.rounds = options.rounds[0];
    }
    if (options && options.packs && window.ShallaData && ShallaData.PACKS) {
      const pk = Object.keys(ShallaData.PACKS);
      optHtml += `<div class="optrow"><span>الحزمة:</span><button class="opt sel" data-p="">كل حاجة</button>${pk.map(p => `<button class="opt" data-p="${p}">${ShallaData.PACKS[p].label}</button>`).join("")}</div>`;
      settings.pack = "";
    }
    if (options && options.level) {
      optHtml += `<div class="optrow"><span>الإيقاع:</span><button class="opt sel" data-l="هادي">هادي 😌</button><button class="opt" data-l="مجنون">مجنون 🤪</button></div>`;
    }
    const scr = h(`<div class="scr on">
      ${backbar(title)}
      <div class="logo">${emoji}</div>
      <h2>كام واحد هيلعب؟</h2>
      <div class="stepper">
        <button data-minus>−</button>
        <div class="num">${n}</div>
        <button data-plus>+</button>
      </div>
      ${optHtml}
      <button class="btn">${cta}</button>
      <p class="sub">${note || ""}</p>
    </div>`);
    const num = scr.querySelector(".num");
    scr.querySelector("[data-minus]").onclick = () => { if (n > min) num.textContent = --n; };
    scr.querySelector("[data-plus]").onclick = () => { if (n < max) num.textContent = ++n; };
    scr.querySelectorAll("[data-r]").forEach(b => b.onclick = () => {
      scr.querySelectorAll("[data-r]").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel"); settings.rounds = +b.dataset.r;
    });
    scr.querySelectorAll("[data-p]").forEach(b => b.onclick = () => {
      scr.querySelectorAll("[data-p]").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel"); settings.pack = b.dataset.p;
    });
    scr.querySelectorAll("[data-l]").forEach(b => b.onclick = () => {
      scr.querySelectorAll("[data-l]").forEach(x => x.classList.remove("sel"));
      b.classList.add("sel"); settings.level = b.dataset.l;
    });
    scr.querySelector(".btn").onclick = () => nameEntry(root, { title, n, onStart });
    root.appendChild(scr);
    wireHome(scr);
    return scr;
  }

  // ---------- names entry (admin types the squad's names) ----------
  function nameEntry(root, { title, n, onStart }) {
    const scr = h(`<div class="scr">
      ${backbar(title)}
      <div class="logo">✍️</div>
      <h2>أسماء الشلة</h2>
      <p class="sub">اكتبوا أسماءكم… أو سيبوها زي ما هي 😄</p>
      <div class="names" data-names></div>
      <button class="btn">يلا 🚀</button>
    </div>`);
    const box = scr.querySelector("[data-names]");
    for (let i = 0; i < n; i++) box.appendChild(h(`<input class="name-input" maxlength="14" placeholder="لاعب ${i + 1}" inputmode="text">`));
    scr.querySelector(".btn").onclick = () => {
      playerNames = [...box.querySelectorAll("input")].map((inp, i) => inp.value.trim() || ("لاعب " + (i + 1)));
      scr.remove();
      onStart(n);
    };
    root.appendChild(scr);
    wireHome(scr);
    show(root, scr);
  }

  function wireHome(scope) {
    scope.querySelectorAll("[data-home]").forEach(b => b.onclick = () => goHome());
  }

  // ---------- pass-the-phone card dealing ----------
  // makeCard(i) -> {html, secret:boolean} ; called as each player reveals
  function dealFlow(root, { title, players, roundLabel, makeCard, onDone }) {
    let i = 0;
    const passScr = h(`<div class="scr">
      ${backbar(title)}
      <div class="center">${roundLabel ? `<span class="pill">${roundLabel}</span>` : ""}</div>
      <div class="logo">🤫</div>
      <h2>مرّي الموبايل لـ</h2>
      <h1 class="title" data-who></h1>
      <p class="sub">تأكد إن محدش باصص على الشاشة غيره 👀</p>
      <button class="btn"></button>
    </div>`);
    const cardScr = h(`<div class="scr">
      ${backbar(title)}
      <div class="card" data-cardbox></div>
      <button class="btn danger">خبّي الكارت وعدّي للي بعدك 🙈</button>
    </div>`);
    root.appendChild(passScr); root.appendChild(cardScr);
    wireHome(passScr); wireHome(cardScr);

    function renderPass() {
      passScr.querySelector("[data-who]").textContent = pname(i);
      passScr.querySelector(".btn").textContent = `أنا ${pname(i)} — اكشف كارتي`;
      show(root, passScr);
    }
    passScr.querySelector(".btn").onclick = () => {
      const c = makeCard(i);
      const box = cardScr.querySelector("[data-cardbox]");
      box.className = "card" + (c.secret ? " secret-actor" : "");
      box.innerHTML = c.html;
      cardScr.querySelector(".btn").textContent = (i === players - 1) ? "خبّي الكارت — يلا نبدأ 🙈" : "خبّي الكارت وعدّي للي بعدك 🙈";
      show(root, cardScr);
    };
    cardScr.querySelector(".btn").onclick = () => {
      i++;
      if (i < players) renderPass();
      else { passScr.remove(); cardScr.remove(); onDone(); }
    };
    renderPass();
  }

  // ---------- voting (pass-around, one vote each) ----------
  function voteFlow(root, { title, players, prompt, candidates, voters, onDone }) {
    // candidates: array of indices votable (default all). A voter can't vote self.
    // voters: array of player indices who vote (default all).
    let voterIdx = 0;
    const voterList = voters || Array.from({ length: players }, (_, i) => i);
    const votes = Array(players).fill(0);
    const cands = candidates || Array.from({ length: players }, (_, i) => i);

    const passScr = h(`<div class="scr">
      ${backbar(title)}
      <div class="logo">🗳️</div>
      <h2>يلا نصوّت — مرّي الموبايل لـ</h2>
      <h1 class="title" data-who></h1>
      <button class="btn"></button>
    </div>`);
    const pickScr = h(`<div class="scr">
      ${backbar(title)}
      <h2 data-q></h2>
      <p class="sub">اختار في سرية… محدش يتفرج!</p>
      <div data-list></div>
      <button class="btn" style="display:none">خلاص، ده صوتي ✅</button>
    </div>`);
    root.appendChild(passScr); root.appendChild(pickScr);
    wireHome(passScr); wireHome(pickScr);

    function renderPass() {
      passScr.querySelector("[data-who]").textContent = pname(voterList[voterIdx]);
      passScr.querySelector(".btn").textContent = `أنا ${pname(voterList[voterIdx])} — هصوّت 🗳️`;
      show(root, passScr);
    }
    passScr.querySelector(".btn").onclick = () => {
      const voter = voterList[voterIdx];
      pickScr.querySelector("[data-q]").textContent = `${pname(voter)} — ${prompt}`;
      const list = pickScr.querySelector("[data-list]");
      list.innerHTML = "";
      const confirmBtn = pickScr.querySelector(".btn");
      confirmBtn.style.display = "none";
      let sel = -1;
      cands.filter(c => c !== voter).forEach(c => {
        const b = h(`<button class="vote-btn">${pname(c)}</button>`);
        b.onclick = () => {
          list.querySelectorAll(".vote-btn").forEach(x => x.classList.remove("sel"));
          b.classList.add("sel");
          sel = c;
          confirmBtn.style.display = "block";
        };
        list.appendChild(b);
      });
      confirmBtn.onclick = () => {
        if (sel < 0) return;
        votes[sel]++;
        voterIdx++;
        if (voterIdx < voterList.length) renderPass();
        else { passScr.remove(); pickScr.remove(); onDone(votes); }
      };
      show(root, pickScr);
    };
    renderPass();
  }

  // ---------- countdown 3-2-1 ----------
  function bigCountdown(root, { title, hint, onDone }) {
    const scr = h(`<div class="scr">
      ${backbar(title)}
      <h2>${hint}</h2>
      <div class="timer-big" data-n>3</div>
      <p class="sub">الكروت اتخبّت؟ حطوا الموبايل في النص 📱</p>
    </div>`);
    root.appendChild(scr); wireHome(scr);
    const seq = ["3", "2", "1", "يلا! 🔥"];
    let i = 0;
    const nEl = scr.querySelector("[data-n]");
    show(root, scr);
    const iv = setInterval(() => {
      i++;
      if (i < seq.length) {
        nEl.textContent = seq[i];
        nEl.classList.remove("shake"); void nEl.offsetWidth; nEl.classList.add("shake");
      } else { clearInterval(iv); scr.remove(); onDone(); }
    }, 1000);
  }

  // ---------- discussion timer ----------
  function discussScreen(root, { title, emoji, heading, tip, seconds: rawSeconds, cta, onDone }) {
    const seconds = secs(rawSeconds);
    const scr = h(`<div class="scr">
      ${backbar(title)}
      <div class="logo">${emoji}</div>
      <h2>${heading}</h2>
      <p class="sub">${tip}</p>
      <div class="timer-pill" data-t>${seconds}</div>
      <button class="btn">${cta}</button>
    </div>`);
    root.appendChild(scr); wireHome(scr);
    let t = seconds;
    const tEl = scr.querySelector("[data-t]");
    const iv = setInterval(() => {
      t--;
      if (t <= 0) { clearInterval(iv); finish(); return; }
      tEl.textContent = t;
    }, 1000);
    function finish() { clearInterval(iv); scr.remove(); onDone(); }
    scr.querySelector(".btn").onclick = finish;
    show(root, scr);
  }

  // ---------- scoreboard ----------
  function scoreRows(scores, { winnerIdx = -1, out = [] } = {}) {
    const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a]);
    return order.map(i => `<div class="score-row${i === winnerIdx ? " winner" : ""}${out.includes(i) ? " out" : ""}">
      <span>${pname(i)}${i === winnerIdx ? ' <span class="badge">👑</span>' : ""}</span>
      <span>${scores[i]} نقطة</span>
    </div>`).join("");
  }

  // ---------- confetti burst ----------
  function celebrate(root) {
    const burst = h(`<div style="position:fixed;inset:0;pointer-events:none;font-size:40px;display:flex;align-items:center;justify-content:center;z-index:99">
      <div class="pop">🎉🎊🏆🎊🎉</div>
    </div>`);
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 1600);
  }

  // ---------- routing ----------
  function register(game) { games.push(game); }
  function renderHome() {
    app().innerHTML = "";
    const home = h(`<div>
      <div class="homehead">
        <div class="logo">🎲</div>
        <h1>الشلة</h1>
        <p class="tagline">ألعاب سهرة مصرية — موبايل واحد يكفي 🇪🇬</p>
      </div>
      <div class="games-grid"></div>
      <p class="footer">اختاروا لعبة وابدأوا · من غير تسجيل ولا نت بعد ما تفتح</p>
    </div>`);
    const grid = home.querySelector(".games-grid");
    games.forEach(g => {
      const card = h(`<button class="gcard${g.soon ? " soon" : ""}" style="background:${g.bg}">
        ${g.soon ? '<span class="soon-tag">قريبًا</span>' : ""}
        <div><div class="em">${g.emoji}</div><div class="nm">${g.name}</div></div>
        <div><div class="pl">👥 ${g.players}</div><div class="tg">${g.tag}</div></div>
      </button>`);
      if (!g.soon) card.onclick = () => { location.hash = g.id; };
      grid.appendChild(card);
    });
    app().appendChild(home);
  }
  function mount(id) {
    const g = games.find(x => x.id === id);
    if (!g || g.soon) { goHome(); return; }
    app().innerHTML = "";
    const root = h(`<div data-gameroot></div>`);
    app().appendChild(root);
    current = g;
    g.start(root, { h, show, esc, shuffle, pick, pname, names, dealFlow, voteFlow, bigCountdown, discussScreen, scoreRows, celebrate, backbar, wireHome, playerCountScreen, goHome, settings, secs, packPool });
  }
  function goHome() {
    location.hash = "";
    current = null;
    renderHome();
  }
  function boot() {
    window.addEventListener("hashchange", () => {
      const id = location.hash.replace("#", "");
      if (!id) { if (current) { current = null; } renderHome(); }
      else if (!current || current.id !== id) mount(id);
    });
    const id = location.hash.replace("#", "");
    if (id) mount(id); else renderHome();
  }

  return { register, boot, goHome };
})();
