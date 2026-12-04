/* ============ غرفة محلية: واي فاي / هوتسبوت (من غير إنترنت) ============ */
"use strict";
Shalla.register({
  id: "ghorfa",
  name: "غرفة كركبة",
  emoji: "🛜",
  players: "٢-١٢ موبايل",
  tag: "كل واحد على موبايله… واي فاي أو هوتسبوت",
  bg: "linear-gradient(150deg,#f59e0b,#be123c)",
  start(root, U) {
    const PORT = 8765;
    const NAT = window.ShallaNative;
    const esc = U.esc;
    let base = "", myId = "", myName = "", isHost = false, since = 0, timer = null, code = "";
    let players = {};          // للمضيف: id -> اسم
    let votes = {}, voteOpts = null, gameCtx = null;
    let screenEl = null;

    const post = (path, obj) => fetch(base + path, { method: "POST", body: JSON.stringify(obj), headers: { "Content-Type": "text/plain" } }).then(r => r.json());
    const send = (to, data) => post("/send", { from: myId, to, data }).catch(() => {});
    function startPoll() {
      stopPoll();
      timer = setInterval(() => {
        fetch(base + "/poll?id=" + myId + "&since=" + since).then(r => r.json()).then(r => {
          since = r.seq;
          (r.msgs || []).forEach(m => onMsg(m.from, m.data));
        }).catch(() => {});
      }, 700);
    }
    function stopPoll() { if (timer) clearInterval(timer); timer = null; }
    function leave() { stopPoll(); if (isHost && NAT) { try { NAT.stopServer(); } catch (e) {} } }
    const origHome = U.goHome;

    function screen(inner, opts) {
      if (screenEl) screenEl.remove();
      const el = U.h(`<div class="scr">${U.backbar("غرفة كركبة")}${inner}</div>`);
      root.appendChild(el); U.wireHome(el);
      el.querySelectorAll("[data-home]").forEach(b => b.addEventListener("click", leave));
      U.show(root, el); screenEl = el; return el;
    }

    if (!NAT) {
      screen(`<div class="logo">🛜</div><h2>اللعب المحلي في التطبيق بس</h2>
        <p class="sub">اللعب على أكتر من موبايل بواي فاي أو هوتسبوت (من غير إنترنت) شغال في نسخة الأندرويد بس. على الموقع العب «نفس الموبايل».</p>
        <a class="btn" href="apk.html" style="text-decoration:none;text-align:center">📲 حمّل نسخة أندرويد</a>`);
      return;
    }

    // ---------- الشاشة الأولى ----------
    function first() {
      const el = screen(`<div class="logo">🛜</div><h2>غرفة كركبة</h2>
        <p class="sub">كل واحد يلعب من موبايله. من غير إنترنت: واي فاي واحد، أو واحد يفتح هوتسبوت والباقي يتوصلوا بيه.</p>
        <input class="name-input" data-name placeholder="اسمك" maxlength="14" style="width:100%;margin:8px 0">
        <button class="btn" data-host>🏠 أنا هفتح غرفة</button>
        <button class="btn ghost" data-join>🔑 عندي كود غرفة</button>
        <p class="sub" style="font-size:13px">لو الأجهزة على الواي فاي نفسه أو واحد فاتح هوتسبوت والباقي متوصلين بيه، يشتغل.</p>`);
      el.querySelector("[data-host]").onclick = () => { myName = (el.querySelector("[data-name]").value || "").trim() || "المضيف"; hostRoom(); };
      el.querySelector("[data-join]").onclick = () => { myName = (el.querySelector("[data-name]").value || "").trim() || "لاعب"; joinScreen(); };
    }

    // ---------- المضيف ----------
    function hostRoom() {
      code = String(Math.floor(1000 + Math.random() * 9000));
      const r = NAT.startServer(code);
      if (r !== "OK") { screen(`<h2>مقدرناش نفتح الغرفة</h2><p class="sub">${esc(r)}</p><button class="btn" data-back>رجوع</button>`).querySelector("[data-back]").onclick = first; return; }
      isHost = true; base = "http://127.0.0.1:" + PORT;
      post("/join", { code }).then(j => {
        myId = j.id; since = j.seq; players = {}; players[myId] = myName;
        startPoll(); lobby();
      });
    }
    function lobby() {
      const ips = (NAT.localIps() || "").split(",").filter(Boolean);
      const list = Object.keys(players).map(id => `<div class="score-row"><span>${esc(players[id])}${id === myId ? " (المضيف)" : ""}</span><span>✅</span></div>`).join("");
      const n = Object.keys(players).length;
      const el = screen(`<div class="logo">🛜</div><h2>كود الغرفة</h2>
        <div class="card"><div class="word" style="font-size:44px;letter-spacing:8px">${code}</div></div>
        <p class="sub">قولوا للباقي يفتحوا «غرفة كركبة» ← «عندي كود» ويكتبوا الكود. لازم يكونوا على نفس الواي فاي أو متوصلين على هوتسبوتك.</p>
        ${ips.length ? `<p class="sub" style="font-size:13px">عنوان جهازك: ${ips.map(esc).join(" · ")}</p>` : `<p class="sub" style="color:#fca5a5">مفيش شبكة واي فاي أو هوتسبوت شغالة على الموبايل ده.</p>`}
        <h3>اللي دخلوا (${n})</h3>${list}
        <h3>اختاروا اللعبة</h3>
        <button class="btn" data-g="bara" ${n < 3 ? "disabled" : ""}>🤐 برا السالفة (٣+)</button>
        <button class="btn" data-g="fina" ${n < 2 ? "disabled" : ""}>👉 مين فينا؟ (٢+)</button>
        <button class="btn" data-g="khayrouk" ${n < 2 ? "disabled" : ""}>🤔 لو خيروك (٢+)</button>`);
      el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => startGame(b.dataset.g));
    }

    // ---------- الانضمام ----------
    function joinScreen() {
      const el = screen(`<div class="logo">🔑</div><h2>اكتب كود الغرفة</h2>
        <input class="name-input" data-code inputmode="numeric" maxlength="4" placeholder="٤ أرقام" style="width:100%;font-size:28px;text-align:center;margin:8px 0">
        <input class="name-input" data-ip placeholder="عنوان المضيف (لو مالقاش لوحده)" style="width:100%;margin:8px 0">
        <button class="btn" data-go>ادخل 🚪</button><p class="sub" data-st></p>`);
      el.querySelector("[data-go]").onclick = async () => {
        const c = el.querySelector("[data-code]").value.trim();
        const ip = el.querySelector("[data-ip]").value.trim();
        if (c.length !== 4) return;
        const st = el.querySelector("[data-st]"); st.textContent = "بدور على الغرفة… ثواني";
        const b = await find(c, ip);
        if (!b) { st.textContent = "ملقيتش الغرفة. اتأكد إن الكود صح وإنكم على نفس الواي فاي أو الهوتسبوت، أو اكتب عنوان المضيف."; return; }
        base = b; code = c;
        const j = await post("/join", { code: c, name: myName });
        if (j.error) { st.textContent = "الكود غلط."; return; }
        myId = j.id; since = j.seq; startPoll();
        send("all", { t: "hello", name: myName });
        waiting();
      };
    }
    async function ping(ip) {
      const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 900);
      try { const r = await fetch("http://" + ip + ":" + PORT + "/ping", { signal: ac.signal }); const j = await r.json(); clearTimeout(t); return j; } catch (e) { clearTimeout(t); return null; }
    }
    async function find(c, manual) {
      const cands = [];
      if (manual) cands.push(manual);
      const own = (NAT.localIps() || "").split(",").filter(Boolean);
      const prefixes = new Set();
      own.forEach(ip => { const p = ip.split("."); prefixes.add(p.slice(0, 3).join(".")); });
      ["192.168.43", "192.168.49", "172.20.10", "192.168.1", "192.168.0"].forEach(p => prefixes.add(p));
      prefixes.forEach(p => { cands.push(p + ".1"); });
      prefixes.forEach(p => { for (let i = 2; i < 255; i++) cands.push(p + "." + i); });
      const uniq = [...new Set(cands)];
      let found = null, idx = 0;
      async function worker() {
        while (!found && idx < uniq.length) {
          const ip = uniq[idx++]; const j = await ping(ip);
          if (j && j.app === "shalla" && j.code === c) found = "http://" + ip + ":" + PORT;
        }
      }
      await Promise.all(Array.from({ length: 48 }, worker));
      return found;
    }
    function waiting() {
      screen(`<div class="logo">⏳</div><h2>دخلت الغرفة ${esc(code)}</h2><p class="sub">استنى المضيف يبدأ اللعبة…</p>`);
    }

    // ---------- عرض الرسائل ----------
    function onMsg(from, d) {
      if (!d || !d.t) return;
      if (isHost) hostOnMsg(from, d);
      if (d.t === "players") { /* للضيوف */ if (!isHost) screen(`<div class="logo">⏳</div><h2>الغرفة ${esc(code)}</h2><p class="sub">${d.list.map(esc).join(" · ")}</p><p class="sub">استنى المضيف يبدأ اللعبة…</p>`); }
      else if (d.t === "card") card(d);
      else if (d.t === "vote") voteScreen(d);
      else if (d.t === "result") resultScreen(d);
      else if (d.t === "bye") { stopPoll(); screen(`<h2>المضيف قفل الغرفة</h2><button class="btn" data-back>رجوع</button>`).querySelector("[data-back]").onclick = () => U.goHome(); }
    }
    function card(d) {
      const el = screen(`<h2>${esc(d.title || "")}</h2><div class="card"><div class="word" style="font-size:${d.small ? 22 : 34}px">${d.html || esc(d.text || "")}</div></div>
        ${d.btn ? `<button class="btn" data-ok>${esc(d.btn)}</button>` : ""}
        ${d.hostBtn && isHost ? `<button class="btn" data-host>${esc(d.hostBtn.label)}</button>` : ""}`);
      const ok = el.querySelector("[data-ok]"); if (ok) ok.onclick = () => { ok.disabled = true; ok.textContent = "تمام ✅"; send(hostId(), { t: "ack" }); };
      const hb = el.querySelector("[data-host]"); if (hb) hb.onclick = () => hostAction(d.hostBtn.act);
    }
    function voteScreen(d) {
      const el = screen(`<h2>${esc(d.q)}</h2><p class="sub">صوّت في سرية</p><div data-opts></div>`);
      const box = el.querySelector("[data-opts]");
      d.opts.forEach(o => {
        const b = U.h(`<button class="opt" style="margin:6px 0;width:100%">${esc(o.label)}</button>`);
        b.onclick = () => { box.querySelectorAll("button").forEach(x => x.disabled = true); b.textContent = "✅ " + o.label; send(hostId(), { t: "ballot", v: o.id }); };
        box.appendChild(b);
      });
    }
    function resultScreen(d) {
      const el = screen(`<div class="logo">${d.emoji || "🏆"}</div><h2>${esc(d.title)}</h2>${(d.lines || []).map(l => `<div class="score-row"><span>${esc(l[0])}</span><span>${esc(l[1])}</span></div>`).join("")}
        ${d.note ? `<p class="sub">${esc(d.note)}</p>` : ""}
        ${isHost ? `<button class="btn" data-again>لعبة تانية 🔁</button>` : `<p class="sub">استنى المضيف…</p>`}`);
      const a = el.querySelector("[data-again]"); if (a) a.onclick = () => { broadcastPlayers(); lobby(); };
    }
    const hostId = () => "p1";   // المضيف هو أول واحد دخل

    // ---------- منطق المضيف ----------
    function broadcastPlayers() { send("all", { t: "players", list: Object.values(players) }); }
    function hostOnMsg(from, d) {
      if (d.t === "hello") { players[from] = d.name; if (screenEl && screenEl.querySelector("[data-g]")) lobby(); broadcastPlayers(); }
      else if (d.t === "ballot" && voteOpts) {
        votes[from] = d.v;
        if (Object.keys(votes).length >= Object.keys(players).length) finishVote();
      }
      else if (d.t === "ack" && gameCtx && gameCtx.onAck) gameCtx.onAck(from);
    }
    function ids() { return Object.keys(players); }
    function startGame(g) {
      const D = ShallaData;
      if (g === "bara") {
        const t = U.pick(D.BARA), spy = U.pick(ids());
        gameCtx = { kind: "bara", spy, word: t.w, acks: new Set(), onAck(from) {
          this.acks.add(from);
          if (this.acks.size >= ids().length) {
            send("all", { t: "card", title: "ابدأوا الكلام 🗣️", text: "اسألوا بعض أسئلة عن الكلمة من غير ما تقولوها. لما تخلصوا المضيف يبدأ التصويت.", hostBtn: { label: "ابدأ التصويت 🗳️", act: "baraVote" }, small: true });
          }
        } };
        ids().forEach(id => send(id, id === spy
          ? { t: "card", title: "إنت برا السالفة! 🤐", text: "الكل عارف الكلمة إلا إنت. حاول تفهم من كلامهم. الفئة: " + t.c, btn: "فهمت", small: true }
          : { t: "card", title: "الكلمة السرية", text: t.w, btn: "حفظتها" }));
      } else if (g === "fina") {
        const q = U.pick(D.FINA);
        gameCtx = { kind: "fina", q };
        openVote(q, ids().map(id => ({ id, label: players[id] })), "fina");
      } else if (g === "khayrouk") {
        const one = U.pick([["تعيش من غير نت", "تعيش من غير أكل بره"], ["تكون غني ومشهور", "تكون مرتاح ومحدش يعرفك"], ["تسافر أي بلد ببلاش", "تاخد فلوس تسيبها في البيت"], ["تنام ٣ ساعات كل يوم", "تنام ١٢ ساعة كل يوم"], ["تاكل كشري كل يوم", "تاكل حواوشي كل يوم"], ["مفيش إجازات خالص", "مفيش أكل بره خالص"], ["تعرف كل اللغات", "تعرف تعزف كل الآلات"], ["الحر طول السنة", "البرد طول السنة"]]);
        const a = one[0], b = one[1];
        gameCtx = { kind: "khayrouk", a, b };
        openVote("لو خيروك…", [{ id: "A", label: a }, { id: "B", label: b }], "khayrouk");
      }
    }
    function openVote(q, opts, kind) {
      votes = {}; voteOpts = { q, opts, kind };
      send("all", { t: "vote", q, opts });
    }
    function hostAction(act) { if (act === "baraVote" && gameCtx) openVote("مين برا السالفة؟", ids().map(id => ({ id, label: players[id] })), "bara"); }
    function finishVote() {
      const o = voteOpts; voteOpts = null;
      const cnt = {}; Object.values(votes).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
      const lines = o.opts.map(x => [x.label, (cnt[x.id] || 0) + " صوت"]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
      let res;
      if (o.kind === "bara") {
        const top = o.opts.slice().sort((x, y) => (cnt[y.id] || 0) - (cnt[x.id] || 0))[0];
        const caught = top.id === gameCtx.spy && (cnt[top.id] || 0) > 0;
        res = { t: "result", emoji: caught ? "🎯" : "🤫", title: caught ? "اتكشف! " + players[gameCtx.spy] + " كان برا السالفة" : players[gameCtx.spy] + " كان برا السالفة وعدّاها!", lines, note: "الكلمة كانت: " + gameCtx.word };
      } else if (o.kind === "fina") {
        res = { t: "result", emoji: "👉", title: gameCtx.q, lines };
      } else {
        res = { t: "result", emoji: "🤔", title: "لو خيروك", lines, note: "أ) " + gameCtx.a + "  ·  ب) " + gameCtx.b };
      }
      send("all", res);
    }

    first();
  }
});
