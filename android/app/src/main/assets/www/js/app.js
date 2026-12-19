/* ============ الشلة — core helpers ============ */
"use strict";
window.Shalla = (() => {
  const app = () => document.getElementById("app");
  const games = [];
  let current = null;
  let matchActive = false;
  let playerNames = [];
  const settings = { rounds: 0, level: "هادي", pack: "" };

  // ---------- تخزين محلي + صوت + اهتزاز ----------
  const store = {
    get(k, d) { try { const v = localStorage.getItem("shalla." + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("shalla." + k, JSON.stringify(v)); } catch (e) {} }
  };
  settings.sound = store.get("sound", true);
  let audioCtx = null;
  const AU = { music: null, effects: new Set(), oscillators: new Set(), timers: new Set() };
  function beep(freq, dur, type) {
    if (!settings.sound || document.hidden) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || "sine"; o.frequency.value = freq;
      g.gain.value = 0.05;
      o.connect(g); g.connect(audioCtx.destination);
      AU.oscillators.add(o);
      o.addEventListener("ended", () => AU.oscillators.delete(o), { once: true });
      o.start(); o.stop(audioCtx.currentTime + (dur || 0.08));
    } catch (e) {}
  }
  // ---------- صوت ومؤثرات (ملفات محلية جوه التطبيق، وبنسكت لو مش موجودة) ----------
  function sfx(name) {
    if (!settings.sound || document.hidden) return;
    try {
      const a = new Audio("assets/audio/sfx_" + name + ".ogg");
      a.volume = 0.6;
      AU.effects.add(a);
      const clear = () => AU.effects.delete(a);
      a.addEventListener("ended", clear, { once: true });
      a.addEventListener("error", clear, { once: true });
      const pr = a.play();
      if (pr && pr.catch) pr.catch(clear);
    } catch (e) {}
  }
  function musicStart() {
    if (AU.music || !settings.sound || document.hidden || matchActive) return;
    try {
      const m = new Audio("assets/audio/monkeys-spinning-monkeys.mp3");
      m.loop = true; m.volume = 0.16;
      AU.music = m;
      const pr = m.play();
      if (pr && pr.then) pr.then(() => {
        if (document.hidden || !settings.sound) { m.pause(); if (AU.music === m) AU.music = null; }
      }).catch(() => { if (AU.music === m) AU.music = null; });
    } catch (e) {}
  }
  function musicPause() {
    if (AU.music) { try { AU.music.pause(); } catch (e) {} }
  }
  function musicResume() {
    if (!settings.sound || document.hidden || matchActive) return;
    if (!AU.music) { musicStart(); return; }
    try {
      const pr = AU.music.play();
      if (pr && pr.catch) pr.catch(() => { if (!matchActive && settings.sound) { AU.music = null; musicStart(); } });
    } catch (e) {}
  }
  function musicStop() {
    if (AU.music) { try { AU.music.pause(); AU.music.currentTime = 0; } catch (e) {} AU.music = null; }
  }
  function setMatchActive(active) {
    matchActive = !!active;
    if (matchActive) musicPause(); else musicResume();
    try { if (window.KarkabaApp && window.KarkabaApp.setMatchActive) window.KarkabaApp.setMatchActive(matchActive); } catch (e) {}
  }
  function stopAllAudio() {
    musicStop();
    AU.effects.forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
    AU.effects.clear();
    AU.oscillators.forEach(o => { try { o.stop(); } catch (e) {} });
    AU.oscillators.clear();
    AU.timers.forEach(id => clearTimeout(id));
    AU.timers.clear();
  }
  function delayedBeep(freq, dur, delay) {
    const id = setTimeout(() => { AU.timers.delete(id); beep(freq, dur); }, delay);
    AU.timers.add(id);
  }
  function buzz(ms) { if (settings.sound && !document.hidden && navigator.vibrate) { try { navigator.vibrate(ms || 14); } catch (e) {} } }
  function tap() { beep(640, 0.05, "triangle"); buzz(12); sfx("tap"); }
  function winSound() { sfx("win"); beep(660, 0.12); delayedBeep(880, 0.16, 130); delayedBeep(1100, 0.2, 280); }

  // تصنيف الألعاب في الصفحة الرئيسية
  const CATS = {
    mumathil: "تمثيل", bara: "كلام", bomb: "سرعة", ghamza: "حركة", mafia: "دور ومزاج",
    gabein: "كلام", hakem: "أحكام", fina: "تصويت", ana: "تخمين", kelma: "كلام",
    trivia: "أسئلة", hokaya: "تمثيل", akbar: "أسئلة", quiz: "أسئلة", dice: "حركة",
    rassam: "رسم", tlatla: "كلام", fawazir: "أسئلة", mamnooa: "كلام", aqrab: "تخمين",
    roulette: "حركة", lawha: "أسئلة", ghorfa: "غرفة", bakas: "تخمين", gawabghalat: "سرعة", emoji: "تخمين"
  };

  // ---------- أيقونات SVG بدل الإيموجي في الواجهة (js/icons.js) ----------
  const ICO = () => (window.KarkabaIcons || null);
  function ico(name, cls) { const k = ICO(); return k ? k.ico(name, cls) : ""; }
  function cardIcon(g) { const k = ICO(); return k ? (k.game(g.id, g.emoji) || g.emoji) : g.emoji; }

  // الإيموجي اللي شغال كأيقونة/زرار/صورة لعبة بيتحول لـ SVG.
  // إيموجي محتوى اللعبة نفسه (زي «خمّن من الإيموجي» أو حزم الكروت) مش بيتلمس.
  const ICON_SLOT = ".btn,.mini,.cta-main,.cta-apk,.icbtn,.backbtn,.logo,.em,.hero-logo,.dice,.brand,.foot-brand,.foot-links,.chip,.opt,.pill,.soon-tag,.vote-btn,.stepper button,.pl,.gametitle,.topbar button,.optrow,.step b,.step p,.badge,.tagline,.bomb,.sub,.bombwrap,.center,.card li,.card ol li";
  const CONTENT_KEEP = ".word,.big,.bigemoji,.hint,.qcell,[data-keep],input,textarea,.names,.votelist .vote-btn span";
  const EMO_SEQ = /([\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}])\uFE0F?/gu;

  function swapEmojiNode(node) {
    const k = ICO(); if (!k) return;
    const t = node.nodeValue; if (!t) return;
    EMO_SEQ.lastIndex = 0;
    let frag = null, last = 0, m;
    while ((m = EMO_SEQ.exec(t))) {
      const name = k.EMOJI[m[1]]; if (!name) continue;
      if (!frag) frag = document.createDocumentFragment();
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      const w = document.createElement("span");
      w.className = "icw";
      w.innerHTML = k.ico(name);
      frag.appendChild(w);
      last = m.index + m[0].length;
    }
    if (!frag) return;
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    node.parentNode.replaceChild(frag, node);
  }
  function iconify(root) {
    if (!root || !ICO() || !root.querySelectorAll) return;
    const list = [];
    if (root.nodeType === 1 && root.matches && root.matches(ICON_SLOT)) list.push(root);
    root.querySelectorAll(ICON_SLOT).forEach(el => list.push(el));
    list.forEach(el => {
      if (el.dataset && el.dataset.iconified) return;
      if (el.closest && el.closest(CONTENT_KEEP)) return;
      [...el.childNodes].forEach(n => { if (n.nodeType === 3) swapEmojiNode(n); });
      if (el.dataset) el.dataset.iconified = "1";
    });
  }
  let iconMO = null;
  function watchIcons() {
    const host = app();
    if (iconMO || !host || !window.MutationObserver) return;
    iconMO = new MutationObserver(muts => {
      for (const m of muts) {
        if (m.type === "characterData") { if (m.target && m.target.nodeType === 3) swapEmojiNode(m.target); continue; }
        m.addedNodes.forEach(n => {
          if (n.nodeType === 1) iconify(n);
          else if (n.nodeType === 3 && n.parentNode) swapEmojiNode(n);
        });
      }
    });
    iconMO.observe(host, { childList: true, subtree: true, characterData: true });
  }

  function h(html) {
    const t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }
  const ARD = ["٠","١","٢","٣","٤","٥","٦","٧","٨","٩"];
  function ar(n) { return String(n).replace(/\d/g, d => ARD[+d]); }
  function pts(n) {
    n = Math.round(Number(n) || 0);
    if (n === 0) return "٠ نقط";
    if (n === 1) return "نقطة واحدة";
    if (n === 2) return "نقطتين";
    if (n <= 10) return ar(n) + " نقط";
    return ar(n) + " نقطة";
  }
  function gamesWord(n) {
    n = Math.round(Number(n) || 0);
    if (n === 1) return "لعبة واحدة";
    if (n === 2) return "لعبتين";
    if (n <= 10) return ar(n) + " ألعاب";
    return ar(n) + " لعبة";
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
  function pname(i) { return playerNames[i] || ("لاعب " + ar(i + 1)); }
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
    barify(el);
    iconify(el);
  }
  function backbar(title) {
    return `<div class="backbar">
      <button class="backbtn" data-home>🏠 كركبة</button>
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
      optHtml += `<div class="optrow"><span>السرعة:</span><button class="opt sel" data-l="هادي">هادي 😌</button><button class="opt" data-l="مجنون">مجنون 🤪</button></div>`;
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
    const saved = store.get("names", []);
    for (let i = 0; i < n; i++) {
      const inp = h(`<input class="name-input" maxlength="14" placeholder="اسم اللاعب ${ar(i + 1)}" inputmode="text">`);
      if (saved[i]) inp.value = saved[i];
      box.appendChild(inp);
    }
    scr.querySelector(".btn").onclick = () => {
      playerNames = [...box.querySelectorAll("input")].map((inp, i) => inp.value.trim() || ("لاعب " + ar(i + 1)));
      store.set("names", playerNames);
      scr.remove();
      setMatchActive(true);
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
      <h2>الموبايل مع</h2>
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
      <h2>يلا نصوّت — الموبايل مع</h2>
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
      <div class="timer-pill" data-t>${ar(seconds)}</div>
      <button class="btn">${cta}</button>
    </div>`);
    root.appendChild(scr); wireHome(scr);
    let t = seconds;
    const tEl = scr.querySelector("[data-t]");
    const iv = setInterval(() => {
      t--;
      if (t <= 0) { clearInterval(iv); finish(); return; }
      tEl.textContent = ar(t);
    }, 1000);
    function finish() { clearInterval(iv); scr.remove(); onDone(); }
    scr.querySelector(".btn").onclick = finish;
    show(root, scr);
  }

  // ---------- شريط الوقت ----------
  function parseNum(txt) {
    const s2 = String(txt || "").replace(/[٠-٩]/g, d => String(ARD.indexOf(d))).replace(/[^0-9]/g, "");
    return s2 ? parseInt(s2, 10) : 0;
  }
  function barify(scr) {
    if (!scr || !scr.querySelectorAll) return;
    scr.querySelectorAll(".timer-pill").forEach(pill => {
      if (pill.dataset.barified) return;
      const total = parseNum(pill.textContent);
      if (!total) return;
      pill.dataset.barified = "1";
      const wrap = document.createElement("div");
      wrap.className = "tbar";
      const fill = document.createElement("div");
      fill.className = "tbar-fill";
      wrap.appendChild(fill);
      pill.parentNode.insertBefore(wrap, pill);
      wrap.appendChild(pill);
      pill.classList.add("tbar-count");
      const sync = () => {
        const v = parseNum(pill.textContent);
        const r = Math.max(0, Math.min(1, v / total));
        fill.style.width = (r * 100) + "%";
        wrap.classList.toggle("low", r <= 0.25);
      };
      sync();
      try { new MutationObserver(sync).observe(pill, { childList: true, characterData: true, subtree: true }); } catch (e) {}
    });
  }

  // ---------- رد فعل الصح والغلط ----------
  function flash(kind) {
    const el = h(`<div class="fxflash ${kind}" aria-hidden="true"></div>`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 720);
  }
  function shake(el) {
    if (!el) return;
    el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake");
  }
  function floatLabel(text, kind) {
    const el = h(`<div class="fxlabel ${kind}" aria-hidden="true">${text}</div>`);
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 1250);
  }
  function rightFX(el) {
    flash("good"); winSound(); buzz(26); sfx("correct"); floatLabel("صح! ✅ +١", "good");
    if (el) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
  }
  function wrongFX(el) {
    flash("bad"); sfx("wrong"); beep(150, 0.2, "sawtooth"); buzz(110); shake(el); floatLabel("غلط ❌ −١ قلب", "bad");
  }

  // ---------- scoreboard ----------
  function scoreRows(scores, { winnerIdx = -1, out = [] } = {}) {
    const order = scores.map((s, i) => i).sort((a, b) => scores[b] - scores[a]);
    return order.map(i => `<div class="score-row${i === winnerIdx ? " winner" : ""}${out.includes(i) ? " out" : ""}">
      <span>${pname(i)}${i === winnerIdx ? ' <span class="badge">👑</span>' : ""}</span>
      <span>${pts(scores[i])}</span>
    </div>`).join("");
  }

  // ---------- confetti burst ----------
  // ---------- Native in-app interstitials (Android bridge only) ----------
  function maybeAd() {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    if (!window.KarkabaApp || !window.KarkabaApp.interstitial) return;
    const now = Date.now();
    const st = store.get("ads", { plays: 0, last: 0, hour: 0, hourStart: 0 });
    st.plays = (st.plays || 0) + 1;
    if (!st.hourStart || now - st.hourStart > 3600000) { st.hourStart = now; st.hour = 0; }
    const due = st.plays % 2 === 0 && (now - (st.last || 0) > 120000) && (st.hour || 0) < 12;
    store.set("ads", st);
    if (!due) return;
    st.last = now; st.hour = (st.hour || 0) + 1;
    store.set("ads", st);
    try { window.KarkabaApp.interstitial(); } catch (e) {}
  }

  (function () {
    var taps = 0, tt = 0;
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains("credit")) return;
      var n = Date.now(); if (n - tt > 2500) taps = 0; tt = n; taps++;
      if (taps >= 7) { taps = 0; try { if (window.KarkabaApp && window.KarkabaApp.showLog) window.KarkabaApp.showLog(); } catch (e) {} }
    }, true);
  })();

  (function () {
    var n1 = 0, t1 = 0;
    function setVer() {
      var el = document.querySelector(".ver");
      if (!el) return;
      var txt = "نسخة ويب";
      try { if (window.KarkabaApp && window.KarkabaApp.versionCode) txt = "نسخة " + window.KarkabaApp.versionCode() + " (" + window.KarkabaApp.versionName() + ")"; } catch (e) {}
      if (el.textContent !== txt) el.textContent = txt;
    }
    new MutationObserver(setVer).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.classList || !t.classList.contains("ver")) return;
      var n = Date.now(); if (n - t1 > 2000) n1 = 0; t1 = n; n1++;
      if (!window.KarkabaApp) return;
      if (n1 === 3) { try { window.KarkabaApp.checkUpdate(); } catch (x) {} }
      if (n1 >= 5) { n1 = 0; try { window.KarkabaApp.testAd(); } catch (x) {} }
    }, true);
  })();

  function addSmartlinkButton(root) {
    if (!window.KarkabaApp || typeof window.KarkabaApp.openSmartlink !== "function") return;
    const screens = root.querySelectorAll(".scr");
    const resultScreen = screens[screens.length - 1];
    if (!resultScreen || resultScreen.querySelector("[data-smartlink]")) return;
    const button = h(`<button class="btn ghost" type="button" data-smartlink>شاهد إعلان</button>`);
    const navButtons = resultScreen.querySelectorAll(".btn");
    if (navButtons.length) resultScreen.insertBefore(button, navButtons[navButtons.length - 1]);
    else resultScreen.appendChild(button);
    button.addEventListener("click", () => {
      tap();
      try { window.KarkabaApp.openSmartlink(); } catch (e) {}
    });
  }

  function celebrate(root) {
    setMatchActive(false);
    addSmartlinkButton(root);
    winSound();
    maybeAd();
    const wrap = h(`<div class="confetti-wrap"></div>`);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const em = ["🎉", "🎊", "⭐", "🎈", "👑", "🎉"];
    for (let i = 0; i < (reduce ? 0 : 18); i++) {
      const p = document.createElement("div");
      p.className = "confetti-piece";
      p.textContent = em[i % em.length];
      p.style.right = (Math.random() * 96) + "%";
      p.style.animationDuration = (1.5 + Math.random() * 1.3) + "s";
      p.style.animationDelay = (Math.random() * 0.35) + "s";
      p.style.fontSize = (18 + Math.random() * 8) + "px";
      wrap.appendChild(p);
    }
    const burst = h(`<div style="position:fixed;inset:0;pointer-events:none;font-size:52px;display:flex;align-items:center;justify-content:center">
      <div class="pop">🏆</div>
    </div>`);
    wrap.appendChild(burst);
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 3200);
  }


  // ---------- اختيار طريقة اللعب: نفس الموبايل / كل واحد بموبايله ----------
  function modeChoice(root, { id, title, emoji, onSame }) {
    const el = h(`<div class="scr">${backbar(title)}
      <div class="logo">${emoji}</div><h2 style="text-align:center">${title}</h2>
      <p class="sub" style="text-align:center">إزاي هتلعبوا؟</p>
      <button class="btn" data-same>📱 نفس الموبايل</button>
      <button class="btn ghost" data-room>🛜 كل واحد بموبايله</button>
      <p class="sub" style="font-size:12.5px;text-align:center">«كل واحد بموبايله» بتشتغل بواي فاي أو هوتسبوت من غير نت (نسخة أندرويد).</p></div>`);
    root.appendChild(el); wireHome(el); show(root, el);
    el.querySelector("[data-same]").onclick = () => { tap(); el.remove(); onSame(); };
    el.querySelector("[data-room]").onclick = () => {
      tap();
      if (window.ShallaNative) { window.ShallaRoomPreset = id; goHome(); location.hash = "ghorfa"; return; }
      el.remove();
      const el2 = h(`<div class="scr">${backbar(title)}
        <div class="logo">🛜</div><h2>اللعب المحلي في التطبيق بس</h2>
        <p class="sub">اللعب على أكتر من موبايل بواي فاي أو هوتسبوت (من غير إنترنت) شغال في نسخة الأندرويد بس. على الموقع العب «نفس الموبايل».</p>
        <a class="btn" href="apk.html" style="text-decoration:none;text-align:center">📲 حمّل نسخة أندرويد</a>
        <button class="btn ghost" data-back>رجوع</button></div>`);
      root.appendChild(el2); wireHome(el2); show(root, el2);
      el2.querySelector("[data-back]").onclick = () => { el2.remove(); show(root, el); };
    };
  }

  // ---------- routing ----------

  // وصف بسيط لكل لعبة: إزاي تلعب في سطر واحد
  const TAGS = {
    mumathil: "كلنا نعمل نفس الحركة… واحد بس بيمثل",
    bara: "كلنا نعرف الكلمة السرية… واحد مش عارفها",
    bomb: "جاوب بسرعة ومرّر الموبايل… قبل ما تفجر",
    ghamza: "واحد بيغمز لواحد… والشلة تكشفه",
    mafia: "القرية ضد المافيا… مين هيكشف مين",
    gabein: "حط الموبايل على جبينك… والشلة توصفلك",
    hakem: "المفتش يدور على الحرامي… والجلاد يعاقب",
    fina: "سؤال عن الشلة… كل واحد يصوّت على مين",
    ana: "كلنا عارفين شخصيتك… وإنت تسأل وتكتشفها",
    kelma: "كلمة تبدأ بآخر حرف… قبل ما الوقت يخلص",
    trivia: "أسئلة باختيارات… كل غلطة تنقص روح",
    hokaya: "مثّل من غير كلام… وفريقك يحزر",
    akbar: "أي دولة أكبر؟ صح تكمل… غلط تخرج",
    quiz: "لوحة أسئلة… كل فريق يختار ويجاوب",
    lawha: "اختاروا ٦ فئات… ٣٦ سؤال وفريقين",
    bakas: "كلمة سرية للكل… إلا الجاسوس",
    gawabghalat: "جاوب غلط… لو جاوبت صح بتخرج",
    ghorfa: "كل واحد على موبايله… واي فاي أو هوتسبوت",
    dice: "الزهر يقول رقم… اللي بعده يزوّد أو يقول كذاب",
    rassam: "كلنا نرسم نفس الكلمة… إلا واحد مش عارفها",
    tlatla: "قول ٣ حاجات… واحدة كدبة… والشلة تحزر",
    fawazir: "فزورة… مين يحلها الأول؟",
    mamnooa: "اوصف الكلمة… من غير ٣ كلمات ممنوعة",
    aqrab: "خمّن الرقم… اللي أقرب ياخد النقطة",
    roulette: "لف العجلة… واللي توقف عليه ينفّذ"
  };

  function register(game) {
    if (!game.cat) game.cat = CATS[game.id] || "كلام";
    if (TAGS[game.id]) game.tag = TAGS[game.id];
    games.push(game);
  }
  let activeCat = "";
  let installEvt = null;
  window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); installEvt = e; });

  function toast(msg) {
    const t = h(`<div class="toast">${esc(msg)}</div>`);
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("in"), 10);
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 2200);
  }

  const INVITE_URL = "https://eldoctara-lab.github.io/elshalla/apk.html";
  window.karkabaInvite = function (roomCode) {
    let msg = "يا شباب! نزّلت كركبة 🎲 ألعاب سهرة مصرية بموبايل واحد، من غير نت ولا تسجيل. حمّلوها من هنا 👇\n" + INVITE_URL;
    if (roomCode) msg += "\nوبعدين ادخلوا «غرفة كركبة» واكتبوا كود الغرفة: " + roomCode + " (على نفس الواي فاي)";
    try { if (window.KarkabaApp && window.KarkabaApp.shareInvite) { window.KarkabaApp.shareInvite(msg); return; } } catch (e) {}
    try { window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank"); }
    catch (e) { try { if (navigator.share) navigator.share({ text: msg }); } catch (x) {} }
  };

  function showCredits() {
    if (document.querySelector("[data-credits-screen]")) return;
    const screen = h(`<div data-credits-screen role="dialog" aria-modal="true" aria-labelledby="credits-title" style="position:fixed;inset:0;z-index:300;background:rgba(5,6,15,.96);overflow:auto;padding:20px;color:#f4f7ff">
      <div class="backbar"><button type="button" class="backbtn" data-close-credits>🏠 كركبة</button><span class="gametitle">الحقوق</span></div>
      <div class="card" style="max-width:640px;margin:20px auto;padding:24px">
        <h2 id="credits-title">موسيقى الخلفية</h2>
        <p dir="ltr" style="text-align:left;word-break:break-word">"Monkeys Spinning Monkeys" Kevin MacLeod (incompetech.com)</p>
        <p dir="ltr" style="text-align:left">Licensed under Creative Commons: By Attribution 4.0 License</p>
        <p><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener" style="color:#8be9ff">Creative Commons Attribution 4.0</a></p>
        <p><a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1400011" target="_blank" rel="noopener" style="color:#8be9ff">Incompetech track page</a></p>
      </div>
    </div>`);
    screen.querySelector("[data-close-credits]").onclick = () => screen.remove();
    screen.addEventListener("click", e => { if (e.target === screen) screen.remove(); });
    app().appendChild(screen);
  }

  function renderHome() {
    app().innerHTML = "";
    const stats = store.get("stats", { plays: 0, last: "" });
    const cats = ["الكل", ...Array.from(new Set(games.map(g => g.cat)))];
    const home = h(`<div class="home2">
      <nav class="topbar">
        <div class="brand"><span class="dice">🎲</span> كركبة</div>
        <button class="icbtn" data-share title="ابعت اللينك">📤</button>
      </nav>
      <header class="hero">
        <div class="hero-logo">🎲</div>
        <h1>كركبة</h1>
        <p class="hero-tag">ألعاب سهرة مصرية… موبايل واحد ونس ما يتنساش</p>
        <p class="hero-stats">${stats.plays ? `لعبتوا ${gamesWord(stats.plays)} · آخر لعبة: ${esc(stats.last || "")}` : `${gamesWord(games.length)} جاهزة · من غير تسجيل ولا نت`}</p>
        <div class="hero-ctas">
          <button class="cta-main" data-play>🎲 ابدأوا اللعب</button>
          <button class="cta-main" data-invite style="background:linear-gradient(135deg,#25d366,#128c7e);color:#fff">💚 ادعي صحابك على واتساب</button>
          <a class="cta-apk" href="apk.html">📲 حمّل نسخة أندرويد</a>
        </div>
        <div class="hero-sub">
          <button class="mini" data-random>🎯 لعبة عشوائية</button>
          <button class="mini" data-sound>${settings.sound ? "🔊 الصوت شغال" : "🔇 الصوت مقفول"}</button>
          <a class="mini" href="#ghorfa" style="text-decoration:none;border-color:#f59e0b">🛜 غرفة (واي فاي / هوتسبوت)</a>
        </div>
      </header>
      <section class="how">
        <h2>إزاي تلعب؟</h2>
        <div class="steps">
          <div class="step"><span class="num">١</span><b>اختاروا لعبة</b><p>${ar(games.length)} لعبة سهرة: ألغاز وتمثيل وسرعة بديهة وكلام</p></div>
          <div class="step"><span class="num">٢</span><b>اكتبوا الأسماء</b><p>حددوا عدد اللاعبين… والموبايل يلف عليكم واحد واحد</p></div>
          <div class="step"><span class="num">٣</span><b>العبوا واضحكوا</b><p>نقط وجولات وتحديات… والفايز يتتوّج 👑</p></div>
        </div>
      </section>
      <section class="games-sec">
        <h2>الألعاب <span class="cnt">${ar(games.length)} لعبة</span></h2>
        <div class="cats"></div>
        <div class="games-grid"></div>
      </section>
      <button class="btn ghost" data-install style="display:none">حمّل التطبيق على الموبايل ⬇️</button>
      <footer class="foot">
        <div class="foot-brand">🎲 كركبة</div>
        <p>ألعاب سهرة مصرية · من غير تسجيل ولا حساب</p>
        <div class="foot-links"><button data-share2>📤 ابعت اللينك</button><a href="apk.html">📲 نسخة أندرويد</a></div>
        <button class="mini" type="button" data-credits>📜 الحقوق والموسيقى</button>
        <p class="credit">من تطوير Dr Mohamed Hamada</p>
        <p class="ver" style="margin-top:6px;font-size:12px;color:#5f7c93;padding:8px;user-select:none"></p>
      </footer>
    </div>`);
    const catsBox = home.querySelector(".cats");
    cats.forEach(c => {
      const b = h(`<button class="chip${c === activeCat || (c === "الكل" && !activeCat) ? " sel" : ""}">${c}</button>`);
      b.onclick = () => { activeCat = c === "الكل" ? "" : c; renderHome(); };
      catsBox.appendChild(b);
    });
    const grid = home.querySelector(".games-grid");
    games.filter(g => !activeCat || g.cat === activeCat).forEach((g, gi) => {
      const card = h(`<button class="gcard${g.soon ? " soon" : ""}" style="background:${g.bg}">
        ${g.soon ? '<span class="soon-tag">قريبًا</span>' : ""}
        <div><div class="em">${cardIcon(g)}</div><div class="nm">${g.name}</div></div>
        <div><div class="pl">👥 ${g.players}</div><div class="tg"><b style="font-weight:700;opacity:.62">إزاي تلعب: </b>${g.tag}</div></div>
      </button>`);
      card.style.setProperty("--i", gi);
      if (!g.soon) card.onclick = () => { tap(); location.hash = g.id; };
      grid.appendChild(card);
    });
    home.querySelector("[data-random]").onclick = () => {
      tap();
      const list = games.filter(g => !g.soon);
      location.hash = list[Math.floor(Math.random() * list.length)].id;
    };
    home.querySelector("[data-sound]").onclick = (e) => {
      settings.sound = !settings.sound;
      store.set("sound", settings.sound);
      if (settings.sound) { tap(); musicStart(); } else { musicStop(); }
      e.currentTarget.innerHTML = settings.sound ? ico("soundOn") + " الصوت شغال" : ico("soundOff") + " الصوت مقفول";
    };
    home.querySelector("[data-share]").onclick = async () => {
      const url = "https://eldoctara-lab.github.io/elshalla/";
      const data = { title: "كركبة 🎲", text: "ألعاب سهرة مصرية بموبايل واحد", url };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(url); toast("اللينك اتنسخ ✅"); }
      } catch (e) {}
    };
    home.querySelector("[data-invite]").onclick = () => { tap(); window.karkabaInvite(); };
    home.querySelector("[data-play]").onclick = () => { tap(); home.querySelector(".games-sec").scrollIntoView({ behavior: "smooth" }); };
    home.querySelector("[data-share2]").onclick = home.querySelector("[data-share]").onclick;
    home.querySelector("[data-credits]").onclick = showCredits;
    const inst = home.querySelector("[data-install]");
    if (installEvt) inst.style.display = "block";
    inst.onclick = async () => {
      if (!installEvt) return;
      installEvt.prompt();
      try { await installEvt.userChoice; } catch (e) {}
      installEvt = null; inst.style.display = "none";
    };
    home.querySelectorAll(".step").forEach((s, si) => s.style.setProperty("--i", si));
    app().appendChild(home);
    iconify(home);
  }

  function mount(id) {
    const g = games.find(x => x.id === id);
    if (!g || g.soon) { goHome(); return; }
    app().innerHTML = "";
    const root = h(`<div data-gameroot></div>`);
    app().appendChild(root);
    current = g;
    const st = store.get("stats", { plays: 0, last: "" });
    st.plays = (st.plays || 0) + 1; st.last = g.name;
    store.set("stats", st);
    const how = window.ShallaIntro && ShallaIntro.how[g.id];
    const startNow = () => g.start(root, { h, show, esc, shuffle, pick, pname, names, dealFlow, voteFlow, bigCountdown, discussScreen, scoreRows, celebrate, backbar, wireHome, playerCountScreen, modeChoice, goHome, settings, secs, packPool, sfx, musicStart, musicStop, num: ar, pts, gamesWord, rightFX, wrongFX, flash, tap });
    if (!how) { startNow(); return; }
    const goals = how.map(x => `<li style="margin:8px 0">${x}</li>`).join("");
    const intro = h(`<div class="scr on">
      <div class="backbar"><button class="backbtn" data-home>🏠 كركبة</button><span class="gametitle">${g.name}</span></div>
      <div class="logo">${g.emoji}</div>
      <h2>إزاي تلعب؟</h2>
      <p class="sub" style="margin-bottom:6px">👥 ${g.players} لاعبين</p>
      <div class="card"><ol style="padding-right:22px;line-height:1.9;font-size:17px;color:#fff">${goals}</ol></div>
      <button class="btn">فهمت، يلا نلعب 🚀</button>
    </div>`);
    root.appendChild(intro); wireHome(intro);
    iconify(intro);
    intro.querySelector(".btn").onclick = () => { intro.remove(); startNow(); };
  }
  function goHome() {
    setMatchActive(false);
    location.hash = "";
    current = null;
    renderHome();
  }
  function boot() {
    watchIcons();
    document.addEventListener("visibilitychange", () => { if (document.hidden) stopAllAudio(); });
    window.addEventListener("pagehide", stopAllAudio);
    window.addEventListener("blur", stopAllAudio);
    document.addEventListener("click", e => { if (e.target.closest(".btn, .gcard, .opt, .chip, .vote-btn, .mini, .qcell, .stepper button")) tap(); }, true);
    document.addEventListener("click", () => musicStart());
    if ("serviceWorker" in navigator && false) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }
    window.addEventListener("hashchange", () => {
      const id = location.hash.replace("#", "");
      if (!id) { if (current) { current = null; } renderHome(); }
      else if (!current || current.id !== id) mount(id);
    });
    const id = location.hash.replace("#", "");
    if (id) mount(id); else renderHome();
    firstOpenIntro();
  }

  function firstOpenIntro() {
    if (store.get("introSeen", false) || !window.ShallaIntro) return;
    const items = ShallaIntro.general.map(x => `<li style="margin:10px 0">${x}</li>`).join("");
    const ov = h(`<div style="position:fixed;inset:0;z-index:200;background:#14101f;overflow:auto;padding:22px;display:flex;flex-direction:column;justify-content:center">
      <div class="logo">🎉</div>
      <h2 style="text-align:center">أهلاً بيك في كركبة</h2>
      <p class="sub" style="text-align:center">إزاي الدنيا بتمشي؟</p>
      <div class="card"><ul style="list-style:none;padding:0;line-height:1.9;font-size:17px;color:#fff">${items}</ul></div>
      <button class="btn">يلا نبدأ 🚀</button>
      <p class="sub" style="text-align:center;margin-top:14px;font-size:13px;opacity:.7">من تطوير Dr Mohamed Hamada</p>
    </div>`);
    document.body.appendChild(ov);
    iconify(ov);
    ov.querySelector(".btn").onclick = () => { store.set("introSeen", true); ov.remove(); };
  }

  return { register, boot, goHome, stopAudio: stopAllAudio };
})();
