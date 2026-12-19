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
    const presetGame = window.ShallaRoomPreset || null; window.ShallaRoomPreset = null;
    let players = {};          // للمضيف: id -> اسم
    let votes = {}, voteOpts = null, gameCtx = null;
    let screenEl = null;
    // المايك: مكالمة صوت جماعية بين اللي في الغرفة (WebRTC على الشبكة المحلية، من غير نت)
    let micOn = false, localStream = null, micBtn = null;
    const peers = {}, micPeers = new Set();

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
    function leave() { stopPoll(); micStop(); if (micBtn) { micBtn.remove(); micBtn = null; } if (isHost && NAT) { try { NAT.stopServer(); } catch (e) {} } }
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
        <button class="btn" data-invite style="background:linear-gradient(135deg,#25d366,#128c7e);color:#fff">💚 ادعي صحابك على واتساب</button>
        ${ips.length ? `<p class="sub" style="font-size:13px">عنوان جهازك: ${ips.map(esc).join(" · ")}</p>` : `<p class="sub" style="color:#fca5a5">مفيش شبكة واي فاي أو هوتسبوت شغالة على الموبايل ده.</p>`}
        <h3>اللي دخلوا (${n})</h3>${list}
        <h3>اختاروا اللعبة</h3>
        ${presetGame ? "" : `<button class="btn" data-g="bara" ${n < 3 ? "disabled" : ""}>🤐 مين برا الموضوع؟ (٣+)</button>`}
        ${!presetGame || presetGame === "bakas" ? `<button class="btn" data-g="bakas" ${n < 3 ? "disabled" : ""}>🕵️ مين الجاسوس؟ (٣+)</button>` : ""}
        ${!presetGame || presetGame === "mafia" ? `<button class="btn" data-g="mafia" ${n < 5 ? "disabled" : ""}>🔪 المافيا (٥+)</button>` : ""}
        ${!presetGame || presetGame === "fina" ? `<button class="btn" data-g="fina" ${n < 2 ? "disabled" : ""}>👉 مين فينا؟ (٢+)</button>` : ""}
        ${presetGame ? "" : `<button class="btn" data-g="khayrouk" ${n < 2 ? "disabled" : ""}>🤔 لو خيروك (٢+)</button>`}`);
      el.querySelector("[data-invite]").onclick = () => { if (window.karkabaInvite) window.karkabaInvite(code); };
      el.querySelectorAll("[data-g]").forEach(b => b.onclick = () => startGame(b.dataset.g));
      addMicBtn();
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
      addMicBtn();
    }

    // ---------- عرض الرسائل ----------
    function onMsg(from, d) {
      if (!d || !d.t) return;
      if (d.t === "mic-on") { micPeers.add(from); if (micOn && myId < from) rtcOffer(from); return; }
      if (d.t === "mic-off") { micPeers.delete(from); rtcClose(from); return; }
      if (d.t === "rtc-offer") { rtcAnswer(from, d.sdp); return; }
      if (d.t === "rtc-answer") { const pc = peers[from]; if (pc) pc.setRemoteDescription(d.sdp).catch(() => {}); return; }
      if (d.t === "rtc-ice") { const pc = peers[from]; if (pc && d.cand) pc.addIceCandidate(d.cand).catch(() => {}); return; }
      if (isHost) hostOnMsg(from, d);
      if (d.t === "players") { /* للضيوف */ if (!isHost) screen(`<div class="logo">⏳</div><h2>الغرفة ${esc(code)}</h2><p class="sub">${d.list.map(esc).join(" · ")}</p><p class="sub">استنى المضيف يبدأ اللعبة…</p>`); }
      else if (d.t === "card") card(d);
      else if (d.t === "vote") voteScreen(d);
      else if (d.t === "result") resultScreen(d);
      else if (d.t === "bye") { stopPoll(); micStop(); if (micBtn) { micBtn.remove(); micBtn = null; } screen(`<h2>المضيف قفل الغرفة</h2><button class="btn" data-back>رجوع</button>`).querySelector("[data-back]").onclick = () => U.goHome(); }
    }
    function card(d) {
      const secret = d.scratch && !isHost ? "" : (d.html || esc(d.text || ""));
      const el = screen(`<h2>${esc(d.title || "")}</h2><div class="card" data-cwrap style="position:relative;overflow:hidden"><div class="word" style="font-size:${d.small ? 22 : 34}px">${d.scratch ? (d.html || esc(d.text || "")) : secret}</div>
        ${d.scratch ? `<canvas data-cv style="position:absolute;inset:0;width:100%;height:100%;touch-action:none"></canvas>` : ""}</div>
        ${d.btn ? `<button class="btn" data-ok ${d.scratch ? "disabled style=\"opacity:.4\"" : ""}>${esc(d.btn)}</button>` : ""}
        ${d.hostBtn && isHost ? `<button class="btn" data-host>${esc(d.hostBtn.label)}</button>` : ""}
        ${d.hostBtn2 && isHost ? `<button class="btn ghost" data-host2>${esc(d.hostBtn2.label)}</button>` : ""}`);
      const cv = el.querySelector("[data-cv]");
      if (cv) {
        const wrap = el.querySelector("[data-cwrap]"), okb = el.querySelector("[data-ok]");
        const W = wrap.clientWidth || 320, H = wrap.clientHeight || 120; cv.width = W; cv.height = H;
        const g = cv.getContext("2d");
        const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, "#7c3aed"); gr.addColorStop(1, "#db2777");
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 16px Cairo, sans-serif"; g.textAlign = "center"; g.fillText("خربش بإصبعك 👆", W / 2, H / 2);
        g.globalCompositeOperation = "destination-out";
        let down = false, moves = 0, done = false;
        const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
        const check = () => { if (done) return; const dd = g.getImageData(0, 0, W, H).data; let c = 0, t = 0;
          for (let i = 3; i < dd.length; i += 4 * 40) { t++; if (dd[i] < 40) c++; }
          if (c / t > 0.45) { done = true; g.clearRect(0, 0, W, H); if (okb) { okb.disabled = false; okb.style.opacity = 1; } } };
        const scr = e => { const [x, y] = pos(e); g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); if (++moves % 8 === 0) check(); };
        cv.addEventListener("pointerdown", e => { down = true; try { cv.setPointerCapture(e.pointerId); } catch (x) {} scr(e); });
        cv.addEventListener("pointermove", e => { if (down) scr(e); });
        cv.addEventListener("pointerup", () => { down = false; check(); });
        cv.addEventListener("pointercancel", () => { down = false; });
      }
      const ok = el.querySelector("[data-ok]"); if (ok) ok.onclick = () => { ok.disabled = true; ok.textContent = "تمام ✅"; send(hostId(), { t: "ack" }); };
      const hb = el.querySelector("[data-host]"); if (hb) hb.onclick = () => hostAction(d.hostBtn.act);
      const hb2 = el.querySelector("[data-host2]"); if (hb2) hb2.onclick = () => hostAction(d.hostBtn2.act);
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
        if (voteOpts.voters && !voteOpts.voters.has(from)) return;
        votes[from] = d.v;
        const need = voteOpts.voters ? voteOpts.voters.size : Object.keys(players).length;
        if (Object.keys(votes).length >= need) {
          if (voteOpts.kind === "mafiaNight") {
            const o = voteOpts; voteOpts = null;
            const cnt = {}; Object.values(votes).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
            const top = o.opts.slice().sort((x, y) => (cnt[y.id] || 0) - (cnt[x.id] || 0))[0];
            o.cb(top ? top.id : null);
          } else finishVote();
        }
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
          ? { t: "card", title: "إنت برا الموضوع! 🤐", text: "الكل عارف الكلمة إلا إنت. حاول تفهم من كلامهم. الفئة: " + t.c, btn: "فهمت", small: true }
          : { t: "card", title: "الكلمة السرية", text: t.w, btn: "حفظتها" }));
      } else if (g === "bakas") {
        const BANK = (ShallaData.BAKAS_BANK) || null;
        const t = BANK ? (() => { const c = U.pick(Object.keys(BANK)); return { c, w: U.pick(BANK[c]) }; })() : { c: "منوعات", w: U.pick(["كشري", "المطار", "ميكروباص", "حواوشي", "السينما", "دكتور"]) };
        const nB = Math.max(1, Math.floor(ids().length / 4));
        const bset = U.shuffle(ids()).slice(0, nB);
        gameCtx = { kind: "bakas", bset, word: t.w, cat: t.c, acks: new Set(), scores: {}, onAck(from) {
          this.acks.add(from);
          if (this.acks.size >= ids().length) {
            send("all", { t: "card", title: "مرحلة الأسئلة 🗣️", text: "اسألوا بعض أسئلة عن الكلمة من غير ما تقولوها (واحد يسأل واللي يجاوب يسأل اللي بعده). الفئة: " + this.cat + ". لما تخلصوا المضيف يبدأ التصويت.", hostBtn: { label: "ابدأوا التصويت 🗳️", act: "bakasVote" }, small: true });
          }
        } };
        ids().forEach(id => send(id, bset.includes(id)
          ? { t: "card", title: "احك وشوف دورك 🤫", text: "إنت برّة! إنت الجاسوس" + (nB > 1 ? " (فيه " + nB + " جواسيس)" : "") + ". الفئة: " + t.c, btn: "فهمت", small: true, scratch: true }
          : { t: "card", title: "احك وشوف الكلمة 🤫", text: t.w, btn: "حفظتها", scratch: true }));
      } else if (g === "mafia") {
        const ROLES = D.MAFIA_ROLES;
        const all = ids(), n = all.length;
        const mafiaCount = n <= 7 ? 1 : n <= 11 ? 2 : 3;
        const list = [];
        for (let i = 0; i < mafiaCount; i++) list.push("mafia");
        list.push("detective", "doctor");
        if (n >= 7) list.push("seer");
        if (n >= 9) list.push("sniper");
        while (list.length < n) list.push("villager");
        const rset = U.shuffle(list);
        const roles = {}; all.forEach((id, i) => roles[id] = rset[i]);
        const mafias = all.filter(id => roles[id] === "mafia");
        gameCtx = { kind: "mafia", roles, alive: all.slice(), night: 1, sniperUsed: false, acked: false, acks: new Set(), onAck(from) {
          if (this.acked) return;
          this.acks.add(from);
          if (this.acks.size >= ids().length) { this.acked = true; mafiaNightStart(); }
        } };
        all.forEach(id => {
          const r = ROLES[roles[id]];
          const mates = roles[id] === "mafia" && mafias.length > 1 ? " المافيا اللي معاك: " + mafias.filter(m => m !== id).map(m => players[m]).join(" و ") + "." : "";
          send(id, { t: "card", title: "دورك في اللعبة 🤫", text: r.name + " — " + r.desc + mates, btn: "فهمت", small: true, scratch: true });
        });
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
    function hostAction(act) {
      if (act === "baraVote" && gameCtx) openVote("مين برا الموضوع؟", ids().map(id => ({ id, label: players[id] })), "bara");
      else if (act === "bakasVote" && gameCtx) openVote("مين الجاسوس؟", ids().map(id => ({ id, label: players[id] })), "bakas");
      else if (act === "bakasGuessed" && gameCtx) endBakas(true);
      else if (act === "bakasMissed" && gameCtx) endBakas(false);
      else if (act === "mafiaDayVote" && gameCtx && gameCtx.kind === "mafia") {
        const c = gameCtx;
        const opts = c.alive.map(id => ({ id, label: players[id] }));
        votes = {}; voteOpts = { q: "مين يخرج من القرية؟", opts, kind: "mafiaDay", voters: new Set(c.alive) };
        c.alive.forEach(id => send(id, { t: "vote", q: "مين يخرج من القرية؟", opts }));
        ids().forEach(id => { if (!c.alive.includes(id)) send(id, { t: "card", title: "☠️", text: "إنت خرجت من اللعبة — تابع بهدوء ومتحرقش الأدوار!", small: true }); });
      }
      else if (act === "mafiaNight" && gameCtx && gameCtx.kind === "mafia") { gameCtx.night++; mafiaNightStart(); }
    }
    function endBakas(guessed) {
      const c = gameCtx; if (!c || c.kind !== "bakas") return;
      const caught = c.caught;
      caught.forEach(id => { c.scores[id] = (c.scores[id] || 0) + (guessed ? 2 : 0); });
      if (!guessed) ids().forEach(id => { if (!c.bset.includes(id)) c.scores[id] = (c.scores[id] || 0) + 1; });
      const lines = Object.keys(c.scores).map(id => [players[id], c.scores[id] + " نقطة"]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
      send("all", { t: "result", emoji: guessed ? "🧠" : "😈", title: guessed ? "الجاسوس قال الكلمة صح وكسب نقطتين!" : "الجاسوس ماعرفهاش… الباقي كسبوا نقطة", lines, note: "الكلمة كانت: " + c.word });
    }
    function finishVote() {
      const o = voteOpts; voteOpts = null;
      const cnt = {}; Object.values(votes).forEach(v => cnt[v] = (cnt[v] || 0) + 1);
      const lines = o.opts.map(x => [x.label, (cnt[x.id] || 0) + " صوت"]).sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
      let res;
      if (o.kind === "bara") {
        const top = o.opts.slice().sort((x, y) => (cnt[y.id] || 0) - (cnt[x.id] || 0))[0];
        const caught = top.id === gameCtx.spy && (cnt[top.id] || 0) > 0;
        res = { t: "result", emoji: caught ? "🎯" : "🤫", title: caught ? "اتكشف! " + players[gameCtx.spy] + " كان برا الموضوع" : players[gameCtx.spy] + " كان برا الموضوع وعدّاها!", lines, note: "الكلمة كانت: " + gameCtx.word };
      } else if (o.kind === "bakas") {
        const c = gameCtx;
        const top = o.opts.slice().sort((x, y) => (cnt[y.id] || 0) - (cnt[x.id] || 0))[0];
        const caught = c.bset.filter(id => id === top.id);
        c.caught = caught;
        c.bset.forEach(id => { if (!caught.includes(id)) c.scores[id] = (c.scores[id] || 0) + 3; });
        const names = c.bset.map(id => players[id]).join(" و ");
        res = { t: "result", emoji: caught.length ? "🎯" : "😈",
          title: caught.length ? "اتكشف! " + names + (c.bset.length > 1 ? " كانوا الجواسيس" : " كان الجاسوس") : "الجاسوس عدّاها! " + names + (caught.length ? "" : " كسبوا ٣ نقط"),
          lines, note: "الكلمة كانت: " + c.word };
        if (caught.length) {
          res.hostNext = true;
          setTimeout(() => { if (isHost) send("all", { t: "card", title: "تخمين الجاسوس 🕵️", text: players[caught[0]] + " (جاسوس) يقول بصوت عالي الكلمة كانت إيه. لو صح يكسب نقطتين، لو غلط الباقي يكسبوا نقطة.", small: true, hostBtn: { label: "قالها صح ✅", act: "bakasGuessed" }, hostBtn2: { label: "قالها غلط ❌", act: "bakasMissed" } }); }, 2500);
        }
      } else if (o.kind === "mafiaDay") {
        const c = gameCtx;
        const sorted = o.opts.slice().sort((x, y) => (cnt[y.id] || 0) - (cnt[x.id] || 0));
        const top = sorted[0], second = sorted[1];
        const tie = second && (cnt[top.id] || 0) === (cnt[second.id] || 0);
        if (!top || (cnt[top.id] || 0) === 0 || tie) {
          res = { t: "card", title: "🤷 مفيش أغلبية", text: "محدش خرج من القرية.", small: true, hostBtn: { label: "الليلة الجاية 🌙", act: "mafiaNight" } };
        } else {
          c.alive = c.alive.filter(id => id !== top.id);
          const wasMafia = c.roles[top.id] === "mafia";
          const win = mafiaWin();
          if (win) { mafiaEnd(win); return; }
          res = { t: "card", title: "⚖️ القرية قررت", text: players[top.id] + " خرج من اللعبة — " + (wasMafia ? "وكان مافيا! 🔪🎉" : "وكان بريء… 😬"), small: true, hostBtn: { label: "الليلة الجاية 🌙", act: "mafiaNight" } };
        }
      } else if (o.kind === "fina") {
        res = { t: "result", emoji: "👉", title: gameCtx.q, lines };
      } else {
        res = { t: "result", emoji: "🤔", title: "لو خيروك", lines, note: "أ) " + gameCtx.a + "  ·  ب) " + gameCtx.b };
      }
      send("all", res);
    }

    // ---------- المايك في الغرفة ----------
    function addMicBtn() {
      if (micBtn) return;
      micBtn = U.h(`<button style="position:fixed;bottom:16px;left:16px;z-index:120;width:58px;height:58px;border-radius:50%;font-size:24px;border:2px solid rgba(196,181,253,.5);background:rgba(20,16,31,.92);cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.4)">🔇</button>`);
      micBtn.onclick = toggleMic;
      document.body.appendChild(micBtn);
    }
    function updMicBtn() {
      if (!micBtn) return;
      micBtn.textContent = micOn ? "🎙️" : "🔇";
      micBtn.style.borderColor = micOn ? "#4ade80" : "rgba(196,181,253,.5)";
      micBtn.style.boxShadow = micOn ? "0 0 0 4px rgba(74,222,128,.25), 0 6px 18px rgba(0,0,0,.4)" : "0 6px 18px rgba(0,0,0,.4)";
    }
    async function toggleMic() {
      if (micOn) { micStop(); send("all", { t: "mic-off" }); updMicBtn(); return; }
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof RTCPeerConnection === "undefined") throw new Error("no");
        localStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micOn = true; updMicBtn();
        send("all", { t: "mic-on" });
      } catch (e) {
        micOn = false;
        if (micBtn) {
          micBtn.textContent = "❌";
          micBtn.classList.add("shake");
          setTimeout(() => { micBtn && micBtn.classList.remove("shake"); updMicBtn(); }, 1600);
        }
      }
    }
    function micStop() {
      Object.keys(peers).forEach(rtcClose);
      micPeers.clear();
      if (localStream) { localStream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); localStream = null; }
      micOn = false;
    }
    function rtcPeer(id) {
      if (peers[id]) return peers[id];
      const pc = new RTCPeerConnection({ iceServers: [] });
      peers[id] = pc;
      if (localStream) localStream.getTracks().forEach(t => pc.addTrack(t, localStream));
      pc.onicecandidate = e => { if (e.candidate) send(id, { t: "rtc-ice", cand: e.candidate.toJSON() }); };
      pc.ontrack = e => {
        try {
          const a = new Audio();
          a.srcObject = e.streams[0];
          a.autoplay = true;
          a.play().catch(() => {});
        } catch (x) {}
      };
      pc.onconnectionstatechange = () => { if (pc.connectionState === "failed" || pc.connectionState === "closed") rtcClose(id); };
      return pc;
    }
    async function rtcOffer(id) {
      try {
        const pc = rtcPeer(id);
        const off = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(off);
        send(id, { t: "rtc-offer", sdp: pc.localDescription.toJSON() });
      } catch (e) {}
    }
    async function rtcAnswer(from, sdp) {
      if (!micOn) return;
      try {
        const pc = rtcPeer(from);
        await pc.setRemoteDescription(sdp);
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        send(from, { t: "rtc-answer", sdp: pc.localDescription.toJSON() });
      } catch (e) {}
    }
    function rtcClose(id) { const pc = peers[id]; if (pc) { try { pc.close(); } catch (e) {} delete peers[id]; } }

    // ---------- المافيا في الغرفة ----------
    function targetedVote(q, opts, votersArr, cb) {
      votes = {}; voteOpts = { q, opts, kind: "mafiaNight", voters: new Set(votersArr), cb };
      votersArr.forEach(id => send(id, { t: "vote", q, opts }));
    }
    function mafiaNightStart() {
      const c = gameCtx; if (!c || c.kind !== "mafia") return;
      c.victim = null; c.saved = null; c.shot = null;
      send("all", { t: "card", title: "الليلة " + c.night + " 🌙", text: "الكل يغمض عينيه… اللي ليه دور الليلة هيظهرله على موبايله. محدش يبص!", small: true });
      const mafias = c.alive.filter(id => c.roles[id] === "mafia");
      targetedVote("🔪 المافيا: اختاروا ضحية الليلة", c.alive.map(id => ({ id, label: players[id] })), mafias, top => { c.victim = top; mafiaDoctor(); });
    }
    function mafiaDoctor() {
      const c = gameCtx;
      const doc = c.alive.find(id => c.roles[id] === "doctor");
      if (!doc) return mafiaDetective();
      targetedVote("💉 الطبيب: مين تحمي الليلة؟", c.alive.map(id => ({ id, label: players[id] })), [doc], top => { c.saved = top; mafiaDetective(); });
    }
    function mafiaDetective() {
      const c = gameCtx;
      const det = c.alive.find(id => c.roles[id] === "detective");
      if (!det) return mafiaSniper();
      targetedVote("🕵️ المحقق: يسأل عن مين؟", c.alive.map(id => ({ id, label: players[id] })), [det], top => {
        send(det, { t: "card", title: "🕵️ المحقق", text: c.roles[top] === "mafia" ? "أيوه — " + players[top] + " مافيا 🔪" : "لأ — " + players[top] + " بريء 🙂", btn: "تمام", small: true });
        mafiaSniper();
      });
    }
    function mafiaSniper() {
      const c = gameCtx;
      const sn = c.alive.find(id => c.roles[id] === "sniper");
      if (!sn || c.sniperUsed) return mafiaSeer();
      targetedVote("🎯 القناص: تضرب حد الليلة؟ (معاك رصاصة واحدة بس)", [...c.alive.map(id => ({ id, label: players[id] })), { id: "none", label: "مش هيضرب الليلة" }], [sn], top => {
        if (top && top !== "none") { c.shot = top; c.sniperUsed = true; }
        mafiaSeer();
      });
    }
    function mafiaSeer() {
      const c = gameCtx;
      const seer = c.alive.find(id => c.roles[id] === "seer");
      if (!seer) return mafiaDay();
      targetedVote("🔮 العرّاف: يشوف دور مين؟", c.alive.map(id => ({ id, label: players[id] })), [seer], top => {
        send(seer, { t: "card", title: "🔮 العرّاف", text: "دور " + players[top] + " هو: " + ShallaData.MAFIA_ROLES[c.roles[top]].name, btn: "تمام", small: true });
        mafiaDay();
      });
    }
    function mafiaDay() {
      const c = gameCtx;
      const died = c.victim && c.victim !== c.saved ? c.victim : null;
      const shot = c.shot && c.shot !== c.saved ? c.shot : null;
      const deaths = [...new Set([died, shot].filter(Boolean))];
      c.alive = c.alive.filter(id => !deaths.includes(id));
      const win = mafiaWin();
      if (win) return mafiaEnd(win);
      send("all", { t: "card", title: "☀️ الصبح جاه…", text: deaths.length ? deaths.map(d => "💀 " + players[d] + " مات الليلة اللي فاتت").join(" · ") : "🙌 محدش مات — الطبيب جابها في آخر لحظة!", small: true, hostBtn: { label: "اتناقشوا وصوّتوا 🗳️", act: "mafiaDayVote" } });
    }
    function mafiaWin() {
      const c = gameCtx;
      const mafias = c.alive.filter(id => c.roles[id] === "mafia").length;
      const others = c.alive.length - mafias;
      if (mafias === 0) return "village";
      if (mafias >= others) return "mafia";
      return null;
    }
    function mafiaEnd(win) {
      const c = gameCtx;
      const lines = ids().map(id => [players[id] + (c.alive.includes(id) ? "" : " ☠️"), ShallaData.MAFIA_ROLES[c.roles[id]].name]);
      send("all", { t: "result", emoji: win === "village" ? "🎉" : "🔪", title: win === "village" ? "القرية كسبت! كل المافيا اتكشفت 🏘️" : "المافيا كسبت! اللعبة بقت ليهم 😈", lines });
    }

    first();
  }
});
