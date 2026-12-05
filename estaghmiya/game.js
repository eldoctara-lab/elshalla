/* ==== data.js ==== */
/* ================= data: apartment, props, tuning, story ================= */
var CELL = 44;               /* one grid cell in engine units (=cm) */

var TUNE = {
  roundTime: 95,
  hideTime: 8,
  doorTime: 15,
  speedRun: 200,
  speedCreep: 62,
  speedMonster: 224,
  radius: 24,
  swipeRange: 88,
  swipeArc: 1.4,
  swipeCd: 0.85,
  missStun: 1.15,
  pulseCd: 14,
  pulseWindow: 2.6,
  pulseShow: 1.8,
  dashCd: 7,
  dashSpeed: 540,
  dashTime: 0.22,
  ptsCatch: 60,
  ptsSurvive: 100,
  ptsEscape: 200,
  ptsAllCaught: 150,
  maxPlayers: 8,
  minPlayers: 2
};

/* w,d,h in engine units (cm). solid = blocks movement */
var PROPS = {
  bed:      { w: 150, d: 210, h: 62,  solid: 1, name: 'سرير' },
  sofa:     { w: 220, d: 92,  h: 78,  solid: 1, name: 'كنبة' },
  table:    { w: 140, d: 92,  h: 76,  solid: 1, name: 'ترابيزة' },
  chair:    { w: 50,  d: 50,  h: 92,  solid: 1, name: 'كرسي' },
  wardrobe: { w: 122, d: 62,  h: 205, solid: 1, name: 'دولاب' },
  tv:       { w: 104, d: 16,  h: 62,  solid: 1, name: 'تلفزيون' },
  fridge:   { w: 72,  d: 70,  h: 182, solid: 1, name: 'تلاجة' },
  counter:  { w: 180, d: 62,  h: 90,  solid: 1, name: 'مطبخ' },
  sink:     { w: 62,  d: 52,  h: 90,  solid: 1, name: 'حوض' },
  pot:      { w: 42,  d: 42,  h: 40,  solid: 1, name: 'حلة' },
  shelf:    { w: 104, d: 36,  h: 124, solid: 1, name: 'رف' },
  lamp:     { w: 36,  d: 36,  h: 150, solid: 1, name: 'أباجورة' },
  plant:    { w: 46,  d: 46,  h: 118, solid: 1, name: 'نبات' },
  barrel:   { w: 56,  d: 56,  h: 92,  solid: 1, name: 'برميل' },
  crate:    { w: 60,  d: 60,  h: 58,  solid: 1, name: 'صندوق' },
  clock:    { w: 32,  d: 32,  h: 178, solid: 1, name: 'ساعة' },
  rug:      { w: 240, d: 180, h: 2,   solid: 0, name: 'سجادة' },
  bathtub:  { w: 168, d: 78,  h: 58,  solid: 1, name: 'بانيو' },
  toilet:   { w: 52,  d: 62,  h: 80,  solid: 1, name: 'تواليت' }
};

/* ---- the flat: one apartment, five rooms, real doorways ---- */
var APT = {
  w: 34, h: 26,
  rooms: [
    { id: 'kitchen', x0: 1,  y0: 1,  x1: 14, y1: 9,  name: 'المطبخ',     floor: 'tile' },
    { id: 'bedroom', x0: 17, y0: 1,  x1: 32, y1: 9,  name: 'أوضة النوم', floor: 'wood' },
    { id: 'hall',    x0: 1,  y0: 11, x1: 32, y1: 13, name: 'الطرقة',     floor: 'wood' },
    { id: 'bath',    x0: 1,  y0: 15, x1: 9,  y1: 24, name: 'الحمام',     floor: 'tile' },
    { id: 'living',  x0: 11, y0: 15, x1: 32, y1: 24, name: 'الصالة',     floor: 'wood' }
  ],
  doors: [
    { x0: 6,  y0: 10, x1: 7,  y1: 10 },
    { x0: 24, y0: 10, x1: 25, y1: 10 },
    { x0: 4,  y0: 14, x1: 5,  y1: 14 },
    { x0: 20, y0: 14, x1: 21, y1: 14 },
    { x0: 10, y0: 18, x1: 10, y1: 19 },
    { x0: 20, y0: 25, x1: 22, y1: 25 }
  ],
  exit: { x0: 20, y0: 25, x1: 22, y1: 25 },
  props: [
    /* kitchen */
    ['counter', 4, 1.6], ['counter', 6.6, 1.6], ['sink', 9.2, 1.6], ['fridge', 13, 1.9],
    ['table', 4.6, 5.2], ['chair', 3.6, 5.2], ['chair', 5.6, 5.2], ['barrel', 11, 4.6],
    ['crate', 12.6, 6.6], ['pot', 7.6, 3.2], ['plant', 1.9, 7.6], ['shelf', 12.6, 2.6],
    /* bedroom */
    ['bed', 19.6, 3], ['wardrobe', 25, 1.7], ['wardrobe', 31, 3.2], ['lamp', 18.1, 6.6],
    ['crate', 27, 6.2], ['chair', 23, 7.6], ['rug', 27, 4.6], ['plant', 31, 8], ['clock', 22.4, 1.5],
    /* hall */
    ['plant', 3, 12], ['crate', 8, 12], ['chair', 14, 12], ['barrel', 19, 12],
    ['clock', 26, 12], ['plant', 30, 12],
    /* bath */
    ['bathtub', 3, 16.6], ['toilet', 8, 16.6], ['sink', 3, 21], ['crate', 7, 22.4], ['plant', 2, 23.4],
    /* living */
    ['sofa', 16, 16.6], ['tv', 16, 15.4], ['table', 16, 19.2], ['rug', 16, 19.6],
    ['chair', 13, 19.2], ['chair', 19, 19.2], ['plant', 30, 16], ['plant', 12, 23.2],
    ['crate', 24, 23], ['barrel', 29, 22], ['shelf', 31, 19], ['lamp', 25, 23.6], ['pot', 12, 16.6]
  ],
  disguise: ['chair', 'plant', 'barrel', 'crate', 'clock', 'pot', 'lamp']
};

var LEVELS = [{ id: 'flat', name: 'الشقة', line: 'شقة واحدة، أوض متوصلة، والباب في الآخر.', w: APT.w * CELL, h: APT.h * CELL }];

var COLORS = ['#57c785', '#4aa3e8', '#f2c14e', '#e8604a', '#9b6ef3', '#38d6c4', '#ff8fb1', '#c8d64a'];
var BOT_NAMES = ['كريم', 'سلمى', 'عمر', 'نور', 'يوسف', 'مريم', 'حسام', 'جنى'];

var STORY = {
  title: 'قصر عم سطوحي',
  body: [
    'في آخر الشارع، فيه قصر قديم اسمه «قصر عم سطوحي». محدش بيدخله بالليل.',
    'آخر ليلة، الشلة دخلت تستكشف. الباب قفل وراهم، وساعتها صحيت حاجة من السرداب: الوحش «بعبع».',
    'بعبع شايف الحركة بس. أي حاجة بتتحرك… بيجري عليها. لكن الحاجات الساكنة اللي في الأوض؟ مش شايفها أصلاً.',
    'الحل الوحيد: تتخفى في شكل حاجة من حاجات الشقة، ومتتحركش وهو بيبص.',
    'الساعة ١٢ بالليل، باب الشقة بيفتح ثانية واحدة. اللي يلحق يخرج منها يبقى بره… واللي يمسكوه يروح في المقصورة.'
  ]
};

var HOWTO = [
  ['إيه اللعبة؟', 'واحد منكم بيبقى «بعبع» الوحش. الباقي مستخبيين في شقة كاملة فيها صالة ومطبخ وأوضة نوم وحمام وطرقة. المستخبيين بيقدروا يتحولوا لأي حاجة في الشقة (كرسي، برميل، نبات، صندوق…). الوحش بيلف الشقة كلها وبيلمس.'],
  ['المستخبي', 'بتتحرك بسرعة وانت في شكلك الحقيقي، وببطء شديد وانت متحول. أول ما تتحول، شكلك بيبقى زي الحاجات الحقيقية بالظبط. عيبك الوحيد إنك بتتحرك، والوحش بيشوف الحركة.'],
  ['الوحش', 'بتجري أسرع من الكل، وعندك لمسة. لو لمست مستخبي، خرج. لو لمست حاجة حقيقية، بتتهز شوية وبتخسر وقت. وعندك «صرخة» بتفضح اللي اتحرك في آخر لحظتين.'],
  ['مين يكسب؟', 'المستخبيين: لو صمدوا لحد آخر الوقت، أو خرجوا من باب الشقة لما يفتح. الوحش: لو مسك الكل.'],
  ['النقط', 'مسكة = ٦٠ للوحش · صمود للآخر = ١٠٠ للمستخبي · خروج من باب الشقة = ٢٠٠ · مسك الكل = ١٥٠ بونص للوحش.'],
  ['اللي يمسكوه', 'بيخرج من الجولة وبيشوف الباقي (مش بيلعب تاني في نفس الجولة). الجولة اللي بعدها بيرجع.'],
  ['الباب', 'باب الشقة بيفتح آخر ١٥ ثانية بس. ساعتها المستخبيين لازم يتحركوا ناحية الباب، والوحش بيقف مستني.'],
  ['اللعب مع الصحاب', 'كلكم على نفس الواي فاي أو على هوت سبوت واحد. واحد يعمل غرفة، والباقي يدخلوا. الكود بيتبادل بكود QR بالكاميرا، فمش محتاجين نت خالص. الصوت شغال من الغرفة قبل ما الجولة تبدأ.']
];

;
/* ==== engine.js ==== */
/* ================= engine: apartment rules, movement, phases ================= */
var Eng = (function () {
  var R = TUNE.radius;
  var GW = APT.w, GH = APT.h;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* ---- grid: 1 = wall ---- */
  var GRID = null;
  function grid() {
    if (GRID) return GRID;
    var g = new Uint8Array(GW * GH);
    for (var i = 0; i < g.length; i++) g[i] = 1;
    function carve(x0, y0, x1, y1) {
      for (var y = y0; y <= y1; y++) for (var x = x0; x <= x1; x++) {
        if (x >= 0 && y >= 0 && x < GW && y < GH) g[y * GW + x] = 0;
      }
    }
    for (var r = 0; r < APT.rooms.length; r++) { var rm = APT.rooms[r]; carve(rm.x0, rm.y0, rm.x1, rm.y1); }
    for (var d = 0; d < APT.doors.length; d++) { var dr = APT.doors[d]; carve(dr.x0, dr.y0, dr.x1, dr.y1); }
    GRID = g;
    return g;
  }
  function isWallCell(cx, cy) {
    var g = grid();
    if (cx < 0 || cy < 0 || cx >= GW || cy >= GH) return true;
    return g[cy * GW + cx] === 1;
  }
  /* merged horizontal wall runs (cells) for rendering */
  function wallRuns() {
    var g = grid(), out = [];
    for (var y = 0; y < GH; y++) {
      var x = 0;
      while (x < GW) {
        if (g[y * GW + x] === 1) {
          var s = x;
          while (x < GW && g[y * GW + x] === 1) x++;
          out.push({ x0: s, y0: y, x1: x - 1, y1: y });
        } else x++;
      }
    }
    return out;
  }
  function roomAtCell(cx, cy) {
    for (var i = 0; i < APT.rooms.length; i++) {
      var r = APT.rooms[i];
      if (cx >= r.x0 && cx <= r.x1 && cy >= r.y0 && cy <= r.y1) return r;
    }
    return null;
  }
  function roomAt(x, y) { return roomAtCell(Math.floor(x / CELL), Math.floor(y / CELL)); }

  /* ---- props ---- */
  function buildProps() {
    var out = [];
    for (var i = 0; i < APT.props.length; i++) {
      var p = APT.props[i], def = PROPS[p[0]];
      if (!def) continue;
      out.push({
        t: p[0], x: p[1] * CELL, y: p[2] * CELL,
        w: def.w, d: def.d, h: def.h, solid: def.solid,
        seed: (i * 37 + Math.round(p[1] * 10) + Math.round(p[2] * 10)) % 100
      });
    }
    return out;
  }

  function hitWall(S, x, y) {
    var m = R * 0.8;
    var x0 = Math.floor((x - m) / CELL), x1 = Math.floor((x + m) / CELL);
    var y0 = Math.floor((y - m) / CELL), y1 = Math.floor((y + m) / CELL);
    for (var cy = y0; cy <= y1; cy++) for (var cx = x0; cx <= x1; cx++) {
      if (isWallCell(cx, cy)) return true;
    }
    return false;
  }

  function hitProp(S, x, y) {
    for (var i = 0; i < S.props.length; i++) {
      var p = S.props[i];
      if (!p.solid) continue;
      var hw = p.w / 2 + R * .8, hh = p.d / 2 + R * .8;
      if (Math.abs(x - p.x) < hw && Math.abs(y - p.y) < hh) return true;
    }
    return false;
  }
  function blocked(S, x, y) { return hitWall(S, x, y) || hitProp(S, x, y); }

  function freeSpot(S, x, y) {
    x = clamp(x, CELL + R, S.w - CELL - R); y = clamp(y, CELL + R, S.h - CELL - R);
    if (!blocked(S, x, y)) return { x: x, y: y };
    for (var i = 0; i < 500; i++) {
      var a = Math.random() * 6.2832, r = 30 + Math.random() * 420;
      var nx = clamp(x + Math.cos(a) * r, CELL + R, S.w - CELL - R);
      var ny = clamp(y + Math.sin(a) * r, CELL + R, S.h - CELL - R);
      if (!blocked(S, nx, ny)) return { x: nx, y: ny };
    }
    return { x: S.w / 2, y: S.h / 2 };
  }

  function moveTo(S, p, dx, dy) {
    var stuck = blocked(S, p.x, p.y);
    var nx = clamp(p.x + dx, CELL + R * .6, S.w - CELL - R * .6);
    if (stuck || !blocked(S, nx, p.y)) p.x = nx;
    var ny = clamp(p.y + dy, CELL + R * .6, S.h - CELL - R * .6);
    if (stuck || !blocked(S, p.x, ny)) p.y = ny;
  }

  function fx(S, o) { o.at = S.t; S.fx.push(o); if (S.fx.length > 40) S.fx.shift(); }

  function aliveHiders(S) {
    var a = [];
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (!p.monster && p.alive && !p.escaped) a.push(p);
    }
    return a;
  }
  function byId(S, id) {
    for (var i = 0; i < S.players.length; i++) if (S.players[i].id === id) return S.players[i];
    return null;
  }

  function create(levelId, players, roundNo, monsterIdx) {
    var ex = APT.exit;
    var S = {
      levelId: 'flat', w: GW * CELL, h: GH * CELL, round: roundNo || 1,
      props: buildProps(),
      exit: { x: (ex.x0 * CELL), y: (ex.y0 * CELL), w: (ex.x1 - ex.x0 + 1) * CELL, h: CELL },
      phase: 'hide', t: 0, tLeft: TUNE.roundTime, doorOpen: false,
      players: [], fx: [], winner: null, monsterId: null, caught: 0, escaped: 0
    };
    var n = players.length;
    var mi = (typeof monsterIdx === 'number' && monsterIdx >= 0) ? (monsterIdx % n) : Math.floor(Math.random() * n);
    var liv = APT.rooms[4]; /* living room */
    for (var i = 0; i < n; i++) {
      var pl = players[i];
      var isMon = i === mi;
      var px, py;
      if (isMon) {
        var ms = freeSpot(S, 17 * CELL, 12 * CELL); /* hallway, far from the living room */
        px = ms.x; py = ms.y;
      } else {
        var k = i > mi ? i - 1 : i;
        var ang = (k / Math.max(1, n - 1)) * Math.PI * 2;
        px = (liv.x0 + 3 + (k % 3) * 5) * CELL;
        py = (liv.y0 + 2 + (k % 2) * 3) * CELL + Math.cos(ang) * 20;
        var fs = freeSpot(S, px, py); px = fs.x; py = fs.y;
      }
      S.players.push({
        id: pl.id, name: pl.name, color: pl.color, bot: !!pl.bot,
        x: px, y: py, fx: 0, fy: 1, dir: 0,
        monster: isMon, pt: APT.disguise[(i + roundNo) % APT.disguise.length],
        disguised: false, alive: true, escaped: false,
        stun: 0, swipeCd: 0, pulseCd: 0, dashCd: 0, dashT: 0, dashX: 0, dashY: 0,
        xfCd: 0, movedAt: -99, revealUntil: -99, score: 0, moving: false
      });
      if (isMon) S.monsterId = pl.id;
    }
    return S;
  }

  function doAct(S, p, act) {
    if (p.monster) {
      if (act === 'swipe' && p.swipeCd <= 0) {
        p.swipeCd = TUNE.swipeCd;
        var best = null, bd = 1e9;
        var hiders = aliveHiders(S);
        for (var i = 0; i < hiders.length; i++) {
          var h = hiders[i];
          var dx = h.x - p.x, dy = h.y - p.y, d = Math.hypot(dx, dy);
          if (d > TUNE.swipeRange) continue;
          var dot = (dx / (d || 1)) * p.fx + (dy / (d || 1)) * p.fy;
          if (Math.acos(clamp(dot, -1, 1)) > TUNE.swipeArc && d > 30) continue;
          if (d < bd) { bd = d; best = h; }
        }
        fx(S, { t: 'swipe', x: p.x + p.fx * 30, y: p.y + p.fy * 30, dur: .35, col: '#ffd166' });
        if (best) {
          best.alive = false; S.caught++;
          p.score += TUNE.ptsCatch;
          fx(S, { t: 'catch', x: best.x, y: best.y, dur: 1.3, col: best.color });
        } else {
          p.stun = TUNE.missStun;
          fx(S, { t: 'stun', x: p.x, y: p.y, dur: 1.1 });
        }
      } else if (act === 'pulse' && p.pulseCd <= 0) {
        p.pulseCd = TUNE.pulseCd;
        fx(S, { t: 'pulse', x: p.x, y: p.y, dur: 1.2 });
        var hs = aliveHiders(S);
        for (var k = 0; k < hs.length; k++) {
          if (S.t - hs[k].movedAt <= TUNE.pulseWindow) hs[k].revealUntil = S.t + TUNE.pulseShow;
        }
      }
    } else {
      if (act === 'xf' && p.xfCd <= 0) {
        p.disguised = !p.disguised; p.xfCd = .7;
        fx(S, { t: 'puff', x: p.x, y: p.y, dur: .6, col: '#d9c7a8' });
        if (!p.disguised) p.movedAt = S.t;
      } else if (act === 'dash' && p.dashCd <= 0) {
        p.dashCd = TUNE.dashCd; p.dashT = TUNE.dashTime;
        var mx = p.fx, my = p.fy, m = Math.hypot(mx, my) || 1;
        p.dashX = mx / m; p.dashY = my / m;
        fx(S, { t: 'puff', x: p.x, y: p.y, dur: .5, col: '#e7ddff' });
      }
    }
  }

  function step(S, dt, inputs) {
    if (S.phase === 'over') return;
    dt = Math.min(dt, .05);
    S.t += dt;
    S.tLeft = Math.max(0, TUNE.roundTime - S.t);
    if (S.phase === 'hide' && S.t >= TUNE.hideTime) { S.phase = 'seek'; fx(S, { t: 'go', x: S.w / 2, y: S.h / 2, dur: 1.2 }); }
    if (S.phase !== 'door' && S.tLeft <= TUNE.doorTime && S.tLeft > 0) {
      S.phase = 'door'; S.doorOpen = true;
      fx(S, { t: 'door', x: S.exit.x + S.exit.w / 2, y: S.exit.y, dur: 1.6 });
    }

    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      var inp = inputs && inputs[p.id];
      p.moving = false;
      if (!p.alive || p.escaped) { p.moving = false; continue; }
      p.stun = Math.max(0, p.stun - dt);
      p.swipeCd = Math.max(0, p.swipeCd - dt);
      p.pulseCd = Math.max(0, p.pulseCd - dt);
      p.dashCd = Math.max(0, p.dashCd - dt);
      p.xfCd = Math.max(0, p.xfCd - dt);
      p.dashT = Math.max(0, p.dashT - dt);

      var locked = p.monster && S.phase === 'hide';
      if (p.stun > 0) continue;
      if (inp && inp.act) doAct(S, p, inp.act);
      if (locked) continue;

      var mx = 0, my = 0;
      if (inp) { mx = inp.mx || 0; my = inp.my || 0; }
      var mag = Math.hypot(mx, my);
      if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
      if (mag > .06) { p.fx = mx / mag; p.fy = my / mag; p.dir = mx > .1 ? 1 : mx < -.1 ? -1 : p.dir; }
      var sp = p.monster ? TUNE.speedMonster : (p.disguised ? TUNE.speedCreep : TUNE.speedRun);
      var vx = mx * sp, vy = my * sp;
      if (p.dashT > 0) { vx = p.dashX * TUNE.dashSpeed; vy = p.dashY * TUNE.dashSpeed; }
      if (vx || vy) {
        moveTo(S, p, vx * dt, vy * dt);
        p.moving = true;
        p.movedAt = S.t;
      }
      if (S.doorOpen && !p.monster) {
        var d = S.exit;
        if (p.x > d.x - 14 && p.x < d.x + d.w + 14 && p.y > d.y - 46) {
          p.escaped = true; p.score += TUNE.ptsEscape;
          fx(S, { t: 'escape', x: p.x, y: p.y, dur: 1.4, col: p.color });
          S.escaped++;
        }
      }
    }

    S.fx = S.fx.filter(function (f) { return S.t - f.at < (f.dur || 1); });

    var left = aliveHiders(S);
    if (!left.length) {
      S.phase = 'over';
      S.winner = 'monster';
      var mon = byId(S, S.monsterId);
      if (mon && S.caught >= S.players.length - 1) mon.score += TUNE.ptsAllCaught;
      fx(S, { t: 'win', x: S.w / 2, y: S.h / 2, dur: 2, col: '#ff6b6b' });
    } else if (S.tLeft <= 0) {
      S.phase = 'over';
      S.winner = 'hiders';
      for (var j = 0; j < left.length; j++) left[j].score += TUNE.ptsSurvive;
      fx(S, { t: 'win', x: S.w / 2, y: S.h / 2, dur: 2, col: '#7dffb0' });
    }
  }

  function view(S, meId) {
    var ps = [];
    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      ps.push({
        id: p.id, name: p.name, color: p.color,
        x: Math.round(p.x * 10) / 10, y: Math.round(p.y * 10) / 10,
        d: p.disguised ? 1 : 0, pt: p.pt, a: p.alive ? 1 : 0, e: p.escaped ? 1 : 0,
        m: p.monster ? 1 : 0, st: p.stun > 0 ? 1 : 0, rv: p.revealUntil > S.t ? 1 : 0,
        dir: p.dir, sc: p.score, mv: p.moving ? 1 : 0,
        fx: +p.fx.toFixed(2), fy: +p.fy.toFixed(2),
        cd: { s: +p.swipeCd.toFixed(2), p: +p.pulseCd.toFixed(2), d: +p.dashCd.toFixed(2), x: +p.xfCd.toFixed(2) }
      });
    }
    return {
      levelId: 'flat', phase: S.phase, tLeft: Math.ceil(S.tLeft), door: S.doorOpen,
      round: S.round, players: ps,
      fx: S.fx.map(function (f) {
        return { t: f.t, x: f.x, y: f.y, age: +(S.t - f.at).toFixed(2), dur: f.dur || 1, col: f.col };
      }),
      winner: S.winner, meId: meId || null
    };
  }

  return {
    create: create, step: step, view: view, byId: byId, aliveHiders: aliveHiders,
    clamp: clamp, rnd: rnd, grid: grid, wallRuns: wallRuns, isWallCell: isWallCell,
    roomAt: roomAt, roomAtCell: roomAtCell, blocked: blocked, freeSpot: freeSpot,
    hitWall: hitWall, hitProp: hitProp, levelById: function () { return LEVELS[0]; }
  };
})();

;
/* ==== ai.js ==== */
/* ================= bots ================= */
var AI = (function () {

  function pickInRoom(S, p, mem) {
    var r = Eng.roomAt(p.x, p.y);
    if (!r) { mem.tx = p.x; mem.ty = p.y; mem.t = 1; return; }
    for (var i = 0; i < 30; i++) {
      var x = (r.x0 + 0.6 + Math.random() * (r.x1 - r.x0 - 1.2)) * CELL;
      var y = (r.y0 + 0.6 + Math.random() * (r.y1 - r.y0 - 1.2)) * CELL;
      if (!Eng.blocked(S, x, y)) { mem.tx = x; mem.ty = y; mem.t = 1.6; return; }
    }
    mem.tx = p.x; mem.ty = p.y; mem.t = 1;
  }

  /* returns an inputs object for every bot player this tick */
  function think(S, dt, mem) {
    var out = {};
    var mon = Eng.byId(S, S.monsterId);
    var hiders = Eng.aliveHiders(S);

    for (var i = 0; i < S.players.length; i++) {
      var p = S.players[i];
      if (!p.bot || !p.alive || p.escaped) continue;
      var m = mem[p.id];
      if (!m) m = mem[p.id] = { tx: p.x, ty: p.y, t: 0, lx: p.x, ly: p.y, stuck: 0 };
      m.t -= dt;

      /* stuck detection: wanted to move but did not */
      var moved = Math.hypot(p.x - m.lx, p.y - m.ly);
      m.lx = p.x; m.ly = p.y;
      if (moved < 0.6) m.stuck += dt; else m.stuck = 0;
      if (m.stuck > 0.7) { m.stuck = 0; pickInRoom(S, p, m); }

      out[p.id] = p.monster ? monsterAI(S, p, m, hiders) : hiderAI(S, p, m, mon);
    }
    return out;
  }

  function monsterAI(S, p, m, hiders) {
    var inp = { mx: 0, my: 0, act: null };
    if (S.phase === 'hide') return inp;

    var tgt = null;
    for (var i = 0; i < hiders.length; i++) {
      var h = hiders[i];
      if (h.revealUntil > S.t) { tgt = { x: h.x, y: h.y }; break; }
    }
    if (!tgt && S.phase === 'door') {
      tgt = { x: S.exit.x + S.exit.w / 2 + Math.sin(S.t * .7) * 90, y: S.exit.y - 80 };
      var near = null, nd = 1e9;
      for (var k = 0; k < hiders.length; k++) {
        var d2 = Math.hypot(hiders[k].x - (S.exit.x + S.exit.w / 2), hiders[k].y - S.exit.y);
        if (d2 < nd) { nd = d2; near = hiders[k]; }
      }
      if (near && nd < 330) tgt = { x: near.x, y: near.y };
    }
    if (!tgt) {
      if (m.t <= 0 || Math.hypot(p.x - m.tx, p.y - m.ty) < 30) pickInRoom(S, p, m);
      tgt = { x: m.tx, y: m.ty };
      for (var j = 0; j < hiders.length; j++) {
        var hh = hiders[j];
        if (!hh.disguised && Math.hypot(hh.x - p.x, hh.y - p.y) < 340) { tgt = { x: hh.x, y: hh.y }; break; }
      }
    }

    var dx = tgt.x - p.x, dy = tgt.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (d > 26) { inp.mx = dx / d; inp.my = dy / d; }
    if (p.pulseCd <= 0 && Math.random() < .02) inp.act = 'pulse';
    if (d < 62 && p.swipeCd <= 0) inp.act = 'swipe';
    return inp;
  }

  function hiderAI(S, p, m, mon) {
    var inp = { mx: 0, my: 0, act: null };
    var md = mon ? Math.hypot(mon.x - p.x, mon.y - p.y) : 999;

    if (S.phase === 'hide') {
      if (!p.disguised && Math.random() < .02) inp.act = 'xf';
      if (m.t <= 0) {
        var same = S.props.filter(function (q) { return q.t === p.pt; });
        if (same.length) {
          var pick = same[Math.floor(Math.random() * same.length)];
          m.tx = pick.x + Eng.rnd(-40, 40); m.ty = pick.y + Eng.rnd(-40, 40); m.t = 5;
        } else pickInRoom(S, p, m);
      }
      var dx = m.tx - p.x, dy = m.ty - p.y, d = Math.hypot(dx, dy);
      if (d > 22) { inp.mx = dx / d; inp.my = dy / d; }
      else if (!p.disguised) inp.act = 'xf';
      return inp;
    }

    if (S.phase === 'door') {
      if (p.disguised && S.tLeft > TUNE.doorTime - 2.5) { inp.act = 'xf'; return inp; }
      var tx = S.exit.x + S.exit.w / 2, ty = S.exit.y - 20;
      var ax = tx - p.x, ay = ty - p.y, ad = Math.hypot(ax, ay) || 1;
      inp.mx = ax / ad; inp.my = ay / ad;
      if (md < 130 && p.dashCd <= 0) inp.act = 'dash';
      else if (p.disguised && md < 160) inp.act = 'xf';
      return inp;
    }

    if (p.disguised) {
      if (md < 220) { inp.mx = 0; inp.my = 0; }
      else if (Math.random() < .35) {
        if (m.t <= 0) pickInRoom(S, p, m);
        var ddx = m.tx - p.x, ddy = m.ty - p.y, dd = Math.hypot(ddx, ddy);
        if (dd > 14) { inp.mx = ddx / dd; inp.my = ddy / dd; }
      }
      if (md < 62 && Math.random() < .05) inp.act = 'dash';
    } else {
      if (m.t <= 0) {
        var same2 = S.props.filter(function (q) { return q.t === p.pt; });
        if (same2.length) {
          var pick2 = same2[Math.floor(Math.random() * same2.length)];
          m.tx = pick2.x + Eng.rnd(-36, 36); m.ty = pick2.y + Eng.rnd(-36, 36); m.t = 3;
        } else pickInRoom(S, p, m);
      }
      var dx2 = m.tx - p.x, dy2 = m.ty - p.y, d2 = Math.hypot(dx2, dy2);
      if (d2 > 16) { inp.mx = dx2 / d2; inp.my = dy2 / d2; }
      else inp.act = 'xf';
      if (md < 95 && p.dashCd <= 0) inp.act = 'dash';
    }
    return inp;
  }

  return { think: think };
})();

;
/* ==== net.js ==== */
/* ================= net: WebRTC data + voice mesh + QR pairing ================= */
var Net = (function () {
  var ICE = { iceServers: [] };

  /* ---------- compact SDP pack (datachannel-only pc) ---------- */
  function packSdp(desc) {
    var sdp = desc.sdp, out = { type: desc.type };
    var m = /a=ice-ufrag:(\S+)/.exec(sdp); out.u = m ? m[1] : '';
    m = /a=ice-pwd:(\S+)/.exec(sdp); out.p = m ? m[1] : '';
    m = /a=fingerprint:sha-256 (\S+)/.exec(sdp); out.f = m ? m[1] : '';
    out.c = [];
    var re = /a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/g, c;
    while ((c = re.exec(sdp))) out.c.push(c[1] + ':' + c[2]);
    out.c = out.c.slice(0, 3);
    return ['EG1', out.type, out.u, out.p, out.f, out.c.join(',')].join('|');
  }

  function buildSdp(o) {
    var lines = [
      'v=0',
      'o=- ' + (Date.now() % 1e12) + ' 2 IN IP4 127.0.0.1',
      's=-', 't=0 0',
      'a=group:BUNDLE 0',
      'a=extmap-allow-mixed',
      'a=msid-semantic: WMS',
      'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
      'c=IN IP4 0.0.0.0',
      'a=ice-ufrag:' + o.u,
      'a=ice-pwd:' + o.p,
      'a=ice-options:trickle',
      'a=fingerprint:sha-256 ' + o.f,
      'a=setup:' + (o.type === 'answer' ? 'active' : 'actpass'),
      'a=mid:0',
      'a=sctp-port:5000',
      'a=max-message-size:262144'
    ];
    for (var i = 0; i < o.c.length; i++) {
      var cp = String(o.c[i]).split(':');
      if (cp.length < 2) continue;
      var port = cp.pop(), addr = cp.join(':');
      lines.push('a=candidate:' + (i + 1) + ' 1 udp ' + (2113937151 - i * 1000) + ' ' + addr + ' ' + port + ' typ host generation 0');
    }
    return lines.join('\r\n') + '\r\n';
  }

  function unpackSdp(code) {
    var p = String(code || '').trim().split('|');
    if (p[0] !== 'EG1' || p.length < 6) throw new Error('bad code');
    var o = { type: p[1], u: p[2], p: p[3], f: p[4], c: p[5] ? p[5].split(',') : [] };
    if (!o.u || !o.p || !o.f) throw new Error('bad code');
    return { type: o.type, sdp: buildSdp(o) };
  }

  function gather(pc) {
    return new Promise(function (res) {
      if (pc.iceGatheringState === 'complete') return res();
      var done = false;
      var fin = function () { if (done) return; done = true; pc.removeEventListener('icegatheringstatechange', chk); res(); };
      var chk = function () { if (pc.iceGatheringState === 'complete') fin(); };
      pc.addEventListener('icegatheringstatechange', chk);
      setTimeout(fin, 2500);
    });
  }

  /* ---------- qr ---------- */
  function qrCanvas(text, size) {
    var q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    var n = q.getModuleCount(), cell = Math.max(2, Math.floor((size || 640) / n));
    var cv = document.createElement('canvas');
    cv.width = cv.height = n * cell + cell * 4;
    var c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    c.fillStyle = '#120a22';
    for (var r = 0; r < n; r++) for (var col = 0; col < n; col++) {
      if (q.isDark(r, col)) c.fillRect(cell * 2 + col * cell, cell * 2 + r * cell, cell, cell);
    }
    return cv;
  }

  /* ---------- media ---------- */
  var mic = null, micErr = null, muted = false;
  var remoteAudio = {};   // peerId -> {el, track}
  function askMic() {
    if (mic) return Promise.resolve(mic);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { micErr = 'المتصفح مش بيدعم المايك'; return Promise.resolve(null); }
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false })
      .then(function (s) { mic = s; return s; })
      .catch(function (e) { micErr = (e && e.name) || 'رفضت المايك'; return null; });
  }
  function micTrack() { return mic ? mic.getAudioTracks()[0] : null; }
  function setMuted(v) { muted = !!v; var t = micTrack(); if (t) t.enabled = !muted; }
  function isMuted() { return muted; }

  function playTrack(peerId, track) {
    var o = remoteAudio[peerId] || (remoteAudio[peerId] = {});
    o.track = track;
    if (!o.el) { o.el = document.createElement('audio'); o.el.autoplay = true; o.el.setAttribute('playsinline', ''); document.body.appendChild(o.el); }
    o.el.srcObject = new MediaStream([track]);
    o.el.play().catch(function () { });
  }

  /* ---------- host ---------- */
  var H = null;
  function hostStart(me, cb) {
    H = { me: me, peers: {}, order: [], pending: {}, seq: 0, on: cb };
    return H;
  }

  function hostNewGuest() {
    var gid = 'g' + (++H.seq) + Math.random().toString(36).slice(2, 5);
    var pc = new RTCPeerConnection(ICE);
    var st = { id: gid, pc: pc, dc: null, name: 'لاعب', color: COLORS[H.order.length % COLORS.length] };
    H.pending[gid] = st;
    pc.onconnectionstatechange = function () {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') hostDrop(gid);
    };
    var dc = pc.createDataChannel('eg', { ordered: true });
    wireDc(st, dc);
    return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); })
      .then(function () { return gather(pc); })
      .then(function () { return packSdp(pc.localDescription); })
      .then(function (code) { st.offer = code; return { id: gid, code: code }; });
  }

  function wireDc(st, dc) {
    st.dc = dc;
    dc.onopen = function () {
      if (H.pending[st.id]) { delete H.pending[st.id]; H.peers[st.id] = st; H.order.push(st.id); }
      if (H.on) H.on('open', st);
    };
    dc.onmessage = function (e) {
      var m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (H.on) H.on('msg', st, m);
    };
    dc.onclose = function () { hostDrop(st.id); };
  }

  function hostAcceptAnswer(gid, code) {
    var st = H.pending[gid] || H.peers[gid];
    if (!st) return Promise.reject(new Error('no peer'));
    var desc;
    try { desc = unpackSdp(code); } catch (e) { return Promise.reject(e); }
    return st.pc.setRemoteDescription(desc).then(function () { return st; });
  }

  function hostDrop(gid) {
    var st = H.peers[gid] || H.pending[gid];
    if (!st) return;
    delete H.peers[gid]; delete H.pending[gid];
    H.order = H.order.filter(function (x) { return x !== gid; });
    try { st.pc.close(); } catch (e) { }
    if (H.on) H.on('drop', gid);
  }

  function hostSend(gid, obj) {
    var st = H.peers[gid] || H.pending[gid];
    if (st && st.dc && st.dc.readyState === 'open') { try { st.dc.send(JSON.stringify(obj)); } catch (e) { } }
  }
  function hostBroadcast(obj, except) {
    for (var k in H.peers) if (k !== except) hostSend(k, obj);
  }

  /* ---------- guest ---------- */
  var G = null;
  function guestJoin(code, cb) {
    G = { on: cb, pc: null, dc: null, id: null };
    var pc = new RTCPeerConnection(ICE);
    G.pc = pc;
    pc.ondatachannel = function (e) {
      G.dc = e.channel;
      G.dc.onopen = function () { if (G.on) G.on('open'); };
      G.dc.onmessage = function (ev) {
        var m; try { m = JSON.parse(ev.data); } catch (x) { return; }
        if (G.on) G.on('msg', m);
      };
      G.dc.onclose = function () { if (G.on) G.on('close'); };
    };
    pc.onconnectionstatechange = function () {
      if (pc.connectionState === 'failed') { if (G.on) G.on('close'); }
    };
    var desc;
    try { desc = unpackSdp(code); } catch (e) { return Promise.reject(e); }
    return pc.setRemoteDescription(desc)
      .then(function () { return pc.createAnswer(); })
      .then(function (a) { return pc.setLocalDescription(a); })
      .then(function () { return gather(pc); })
      .then(function () { return packSdp(pc.localDescription); });
  }
  function guestSend(obj) {
    if (G && G.dc && G.dc.readyState === 'open') { try { G.dc.send(JSON.stringify(obj)); } catch (e) { } }
  }

  /* ---------- voice mesh ---------- */
  var vpcs = {};       // peerId -> pc
  var vstate = {};     // peerId -> 'new'|'connecting'|'live'
  function voiceMake(peerId, isOfferer) {
    if (vpcs[peerId]) return vpcs[peerId];
    var pc = new RTCPeerConnection(ICE);
    vpcs[peerId] = pc; vstate[peerId] = 'connecting';
    pc.oniceconnectionstatechange = function () {
      if (pc.iceConnectionState === 'connected' || pc.iceConnectionState === 'completed') vstate[peerId] = 'live';
      if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') { vstate[peerId] = 'dead'; }
    };
    pc.ontrack = function (e) { playTrack(peerId, e.track); };
    var t = micTrack();
    if (t) {
      try { pc.addTransceiver(t, { direction: 'sendrecv', streams: [mic] }); }
      catch (err) { pc.addTransceiver('audio', { direction: 'sendrecv' }); try { pc.getSenders().forEach(function (s) { if (!s.track) s.replaceTrack(t); }); } catch (e2) { } }
    } else {
      pc.addTransceiver('audio', { direction: 'recvonly' });
    }
    return pc;
  }

  function voiceOffer(peerId, send) {
    var pc = voiceMake(peerId, true);
    return pc.createOffer().then(function (o) { return pc.setLocalDescription(o); })
      .then(function () { return gather(pc); })
      .then(function () { send({ t: 'vsig', to: peerId, kind: 'offer', sdp: pc.localDescription.sdp }); });
  }
  function voiceAnswer(peerId, sdp, send) {
    var pc = voiceMake(peerId, false);
    return pc.setRemoteDescription({ type: 'offer', sdp: sdp })
      .then(function () { return pc.createAnswer(); })
      .then(function (a) { return pc.setLocalDescription(a); })
      .then(function () { return gather(pc); })
      .then(function () { send({ t: 'vsig', to: peerId, kind: 'answer', sdp: pc.localDescription.sdp }); });
  }
  function voiceSetAnswer(peerId, sdp) {
    var pc = vpcs[peerId];
    if (!pc) return Promise.resolve();
    return pc.setRemoteDescription({ type: 'answer', sdp: sdp });
  }
  function voiceState(peerId) { return vstate[peerId] || 'none'; }
  function voiceDrop(peerId) {
    if (vpcs[peerId]) { try { vpcs[peerId].close(); } catch (e) { } delete vpcs[peerId]; }
    if (remoteAudio[peerId]) { try { remoteAudio[peerId].el.pause(); remoteAudio[peerId].el.srcObject = null; } catch (e) { } delete remoteAudio[peerId]; }
    delete vstate[peerId];
  }
  function voiceCleanup(keepIds) {
    for (var k in vpcs) if (keepIds.indexOf(k) < 0) voiceDrop(k);
  }

  return {
    packSdp: packSdp, unpackSdp: unpackSdp, buildSdp: buildSdp, qrCanvas: qrCanvas,
    askMic: askMic, micTrack: micTrack, setMuted: setMuted, isMuted: isMuted,
    micError: function () { return micErr; }, playTrack: playTrack,
    hostStart: hostStart, hostNewGuest: hostNewGuest, hostAcceptAnswer: hostAcceptAnswer,
    hostSend: hostSend, hostBroadcast: hostBroadcast, hostDrop: hostDrop,
    guestJoin: guestJoin, guestSend: guestSend,
    voiceOffer: voiceOffer, voiceAnswer: voiceAnswer, voiceSetAnswer: voiceSetAnswer,
    voiceState: voiceState, voiceStates: function () { return vstate; }, voiceDrop: voiceDrop, voiceCleanup: voiceCleanup,
    host: function () { return H; }, guest: function () { return G; }
  };
})();

;
/* ==== gfx.js ==== */
/* ================= gfx: Three.js apartment, avatars, monster, camera ================= */
var Gfx = (function () {
  var T = null, renderer = null, scene = null, camera = null;
  var world = null, staticGroup = null, charGroup = null, fxGroup = null;
  var chars = {}, fxPool = [], fxUsed = [];
  var SW = APT.w * CELL, SH = APT.h * CELL;
  var CAM_OFF = { x: 0.25, y: 3.4, z: 5.8 };
  var camPos = null, camLook = null, camReady = false;
  var myId = null, pixelRatio = 1, dpr = 1, lowQ = false;
  var mats = {}, clockMs = 0, frames = 0, fps = 60, lastFpsAt = 0;

  function wx(x) { return (x - SW / 2) / 100; }
  function wz(y) { return (y - SH / 2) / 100; }

  function mat(hex) {
    var k = String(hex);
    if (!mats[k]) mats[k] = new T.MeshLambertMaterial({ color: new T.Color(hex) });
    return mats[k];
  }
  function box(w, h, d, color, x, y, z, parent) {
    var m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(color));
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  }
  function cyl(rt, rb, h, color, x, y, z, parent, seg) {
    var m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 10), mat(color));
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  }
  function sph(r, color, x, y, z, parent, seg) {
    var m = new T.Mesh(new T.SphereGeometry(r, seg || 12, seg || 10), mat(color));
    m.position.set(x, y, z);
    (parent || scene).add(m);
    return m;
  }

  /* ---------- procedural textures ---------- */
  function tex(kind) {
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d');
    if (kind === 'wood') {
      g.fillStyle = '#8a6238'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#734f2b';
      for (var i = 0; i < 4; i++) g.fillRect(0, i * 16 + 1, 64, 2);
      g.fillStyle = 'rgba(120,80,45,.35)';
      for (var j = 0; j < 7; j++) g.fillRect(Math.random() * 64, Math.random() * 64, 14, 1.5);
    } else if (kind === 'tile') {
      g.fillStyle = '#c3cdd4'; g.fillRect(0, 0, 64, 64);
      g.strokeStyle = '#a3b0ba'; g.lineWidth = 3;
      g.strokeRect(0, 0, 32, 32); g.strokeRect(32, 32, 32, 32);
      g.strokeRect(32, 0, 32, 32); g.strokeRect(0, 32, 32, 32);
    } else {
      g.fillStyle = '#5a3f2a'; g.fillRect(0, 0, 64, 64);
    }
    var t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  }

  function faceTexture() {
    var c = document.createElement('canvas'); c.width = 128; c.height = 128;
    var g = c.getContext('2d');
    g.clearRect(0, 0, 128, 128);
    g.fillStyle = '#f7f4ff';
    g.beginPath(); g.ellipse(64, 64, 46, 54, 0, 0, 6.3); g.fill();
    g.fillStyle = '#12101a';
    g.beginPath(); g.ellipse(46, 52, 9, 12, 0, 0, 6.3); g.fill();
    g.beginPath(); g.ellipse(82, 52, 9, 12, 0, 0, 6.3); g.fill();
    g.lineWidth = 7; g.strokeStyle = '#12101a'; g.lineCap = 'round';
    g.beginPath(); g.arc(64, 70, 26, 0.25, Math.PI - 0.25); g.stroke();
    var t = new T.CanvasTexture(c);
    return t;
  }

  function labelSprite(text) {
    var c = document.createElement('canvas'); c.width = 256; c.height = 64;
    var g = c.getContext('2d');
    g.fillStyle = 'rgba(12,8,24,.65)';
    g.beginPath();
    if (g.roundRect) { g.roundRect(8, 12, 240, 40, 20); g.fill(); }
    else g.fillRect(8, 12, 240, 40);
    g.fillStyle = '#fff'; g.font = 'bold 26px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(text || '').slice(0, 12), 128, 33);
    var t = new T.CanvasTexture(c);
    var s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: true }));
    s.scale.set(0.8, 0.2, 1);
    return s;
  }

  /* ---------- prop meshes ---------- */
  var BUILD = {
    chair: function (g) {
      box(0.5, 0.07, 0.5, '#8a5a34', 0, 0.45, 0, g);
      box(0.5, 0.5, 0.07, '#8a5a34', 0, 0.7, -0.22, g);
      var leg = '#6b4423';
      box(0.06, 0.45, 0.06, leg, -0.2, 0.22, -0.2, g); box(0.06, 0.45, 0.06, leg, 0.2, 0.22, -0.2, g);
      box(0.06, 0.45, 0.06, leg, -0.2, 0.22, 0.2, g); box(0.06, 0.45, 0.06, leg, 0.2, 0.22, 0.2, g);
    },
    barrel: function (g) {
      cyl(0.28, 0.24, 0.92, '#7a4b2a', 0, 0.46, 0, g, 12);
      cyl(0.29, 0.29, 0.06, '#4d4d55', 0, 0.72, 0, g, 12);
      cyl(0.27, 0.27, 0.06, '#4d4d55', 0, 0.24, 0, g, 12);
    },
    plant: function (g) {
      cyl(0.2, 0.16, 0.3, '#b4553a', 0, 0.15, 0, g, 10);
      sph(0.26, '#3f9a55', 0, 0.55, 0, g, 8);
      sph(0.18, '#4bb463', 0.14, 0.78, 0.06, g, 8);
      sph(0.15, '#357f47', -0.13, 0.72, -0.08, g, 8);
    },
    crate: function (g) {
      box(0.6, 0.6, 0.6, '#b98a4e', 0, 0.3, 0, g);
      box(0.62, 0.06, 0.06, '#8a6534', 0, 0.5, 0.3, g);
      box(0.62, 0.06, 0.06, '#8a6534', 0, 0.1, 0.3, g);
      box(0.06, 0.62, 0.06, '#8a6534', 0.3, 0.3, 0.3, g);
    },
    clock: function (g) {
      box(0.1, 1.7, 0.1, '#6b4a2a', 0, 0.85, 0, g);
      var f = cyl(0.18, 0.18, 0.06, '#f4efe2', 0, 1.55, 0, g, 14);
      f.rotation.x = Math.PI / 2;
      box(0.02, 0.12, 0.02, '#222', 0, 1.59, 0.05, g);
      box(0.09, 0.02, 0.02, '#222', 0.03, 1.55, 0.05, g);
    },
    table: function (g) {
      box(1.4, 0.08, 0.92, '#a06f3e', 0, 0.72, 0, g);
      var l = '#7d5329';
      box(0.08, 0.72, 0.08, l, -0.62, 0.36, -0.38, g); box(0.08, 0.72, 0.08, l, 0.62, 0.36, -0.38, g);
      box(0.08, 0.72, 0.08, l, -0.62, 0.36, 0.38, g); box(0.08, 0.72, 0.08, l, 0.62, 0.36, 0.38, g);
    },
    sofa: function (g) {
      box(2.2, 0.3, 0.9, '#5b6fbf', 0, 0.32, 0, g);
      box(2.2, 0.55, 0.22, '#4a5da8', 0, 0.72, -0.34, g);
      box(0.22, 0.5, 0.9, '#4a5da8', -0.99, 0.55, 0, g);
      box(0.22, 0.5, 0.9, '#4a5da8', 0.99, 0.55, 0, g);
      box(0.9, 0.14, 0.72, '#6c82d6', -0.5, 0.54, 0.03, g);
      box(0.9, 0.14, 0.72, '#6c82d6', 0.5, 0.54, 0.03, g);
    },
    tv: function (g) {
      box(0.7, 0.06, 0.3, '#3a3a44', 0, 0.03, 0, g);
      box(0.1, 0.2, 0.1, '#3a3a44', 0, 0.14, 0, g);
      box(1.04, 0.62, 0.08, '#22222b', 0, 0.5, 0, g);
      box(0.94, 0.52, 0.03, '#4a6fa8', 0, 0.5, 0.05, g);
    },
    fridge: function (g) {
      box(0.72, 1.8, 0.7, '#dfe4e8', 0, 0.9, 0, g);
      box(0.66, 0.02, 0.02, '#9aa4ac', 0, 1.2, 0.36, g);
      box(0.04, 0.3, 0.05, '#8c969e', 0.24, 1.0, 0.37, g);
      box(0.04, 0.3, 0.05, '#8c969e', 0.24, 0.62, 0.37, g);
    },
    counter: function (g) {
      box(1.8, 0.82, 0.62, '#c9b391', 0, 0.41, 0, g);
      box(1.84, 0.08, 0.66, '#8b8377', 0, 0.86, 0, g);
      box(0.02, 0.5, 0.02, '#8b8377', -0.3, 0.4, 0.32, g);
      box(0.02, 0.5, 0.02, '#8b8377', 0.3, 0.4, 0.32, g);
    },
    sink: function (g) {
      box(0.62, 0.82, 0.52, '#c9b391', 0, 0.41, 0, g);
      box(0.56, 0.06, 0.46, '#b8bfc4', 0, 0.85, 0, g);
      cyl(0.02, 0.02, 0.22, '#9aa4ac', 0, 0.96, -0.16, g, 6);
    },
    pot: function (g) {
      cyl(0.21, 0.19, 0.34, '#8d939b', 0, 0.17, 0, g, 12);
      cyl(0.22, 0.22, 0.04, '#a9b0b8', 0, 0.35, 0, g, 12);
      sph(0.04, '#4d4d55', 0, 0.4, 0, g, 6);
    },
    lamp: function (g) {
      cyl(0.16, 0.2, 0.06, '#6b4a2a', 0, 0.03, 0, g, 10);
      cyl(0.03, 0.03, 1.1, '#6b4a2a', 0, 0.58, 0, g, 6);
      var sh = cyl(0.12, 0.24, 0.32, '#ffe9a8', 0, 1.24, 0, g, 12);
      sh.material = new T.MeshLambertMaterial({ color: new T.Color('#ffe9a8'), emissive: new T.Color('#7a6a33') });
    },
    bed: function (g) {
      box(1.5, 0.28, 2.1, '#8a5a34', 0, 0.14, 0, g);
      box(1.4, 0.22, 2.0, '#f2ede3', 0, 0.39, 0, g);
      box(1.4, 0.16, 1.3, '#5b6fbf', 0, 0.52, 0.35, g);
      box(0.7, 0.14, 0.42, '#fffdf7', -0.32, 0.53, -0.72, g);
      box(1.5, 0.7, 0.12, '#7d5329', 0, 0.35, -1.05, g);
    },
    wardrobe: function (g) {
      box(1.22, 2.0, 0.62, '#8a6134', 0, 1.0, 0, g);
      box(0.56, 1.86, 0.04, '#7a5228', -0.3, 1.0, 0.32, g);
      box(0.56, 1.86, 0.04, '#7a5228', 0.3, 1.0, 0.32, g);
      box(0.03, 0.2, 0.04, '#e8d9a8', -0.06, 1.05, 0.35, g);
      box(0.03, 0.2, 0.04, '#e8d9a8', 0.06, 1.05, 0.35, g);
    },
    shelf: function (g) {
      box(1.04, 0.06, 0.36, '#8a6134', 0, 0.02, 0, g);
      box(1.04, 0.06, 0.36, '#8a6134', 0, 0.62, 0, g);
      box(1.04, 0.06, 0.36, '#8a6134', 0, 1.2, 0, g);
      box(0.06, 1.2, 0.36, '#7a5228', -0.5, 0.6, 0, g);
      box(0.06, 1.2, 0.36, '#7a5228', 0.5, 0.6, 0, g);
      box(0.2, 0.24, 0.22, '#c95b4a', -0.3, 0.75, 0, g);
      box(0.2, 0.24, 0.22, '#4a8fc9', 0.1, 0.75, 0, g);
      box(0.2, 0.24, 0.22, '#c9b34a', 0.3, 0.14, 0, g);
    },
    rug: function (g) {
      box(2.4, 0.03, 1.8, '#b8564f', 0, 0.015, 0, g);
      box(1.9, 0.035, 1.3, '#d97a70', 0, 0.02, 0, g);
      box(1.1, 0.04, 0.8, '#f0b8a8', 0, 0.025, 0, g);
    },
    bathtub: function (g) {
      box(1.68, 0.56, 0.78, '#eef3f6', 0, 0.28, 0, g);
      box(1.5, 0.1, 0.6, '#bcd7e4', 0, 0.5, 0, g);
      box(0.08, 0.1, 0.08, '#9aa4ac', 0.72, 0.6, 0, g);
    },
    toilet: function (g) {
      box(0.42, 0.36, 0.5, '#eef3f6', 0, 0.18, 0.04, g);
      cyl(0.2, 0.18, 0.1, '#f7fafc', 0, 0.4, 0.04, g, 12);
      box(0.44, 0.5, 0.16, '#eef3f6', 0, 0.55, -0.24, g);
    }
  };

  function propMesh(type) {
    var g = new T.Group();
    (BUILD[type] || BUILD.crate)(g);
    return g;
  }

  /* ---------- apartment build ---------- */
  function buildApartment() {
    staticGroup = new T.Group();
    scene.add(staticGroup);

    /* base floor */
    var base = new T.Mesh(new T.PlaneGeometry(SW / 100 + 2, SH / 100 + 2), mat('#2a1c3a'));
    base.rotation.x = -Math.PI / 2; base.position.y = -0.02;
    staticGroup.add(base);

    /* room floors */
    for (var i = 0; i < APT.rooms.length; i++) {
      var r = APT.rooms[i];
      var w = (r.x1 - r.x0 + 1) * CELL / 100, d = (r.y1 - r.y0 + 1) * CELL / 100;
      var t = tex(r.floor === 'tile' ? 'tile' : 'wood');
      t.repeat.set(Math.max(1, Math.round(w * 2.4)), Math.max(1, Math.round(d * 2.4)));
      var m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshLambertMaterial({ map: t }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(wx((r.x0 + r.x1 + 1) / 2 * CELL), 0.001, wz((r.y0 + r.y1 + 1) / 2 * CELL));
      staticGroup.add(m);
    }

    /* walls */
    var runs = Eng.wallRuns();
    for (var k = 0; k < runs.length; k++) {
      var run = runs[k];
      var ww = (run.x1 - run.x0 + 1) * CELL / 100, dd = CELL / 100;
      var cx = wx((run.x0 + run.x1 + 1) / 2 * CELL), cz = wz((run.y0 + run.y1 + 1) / 2 * CELL);
      box(ww, 1.12, dd, '#6a5590', cx, 0.56, cz, staticGroup);
      box(ww, 0.08, dd * 1.1, '#8570b4', cx, 1.14, cz, staticGroup);
    }

    /* props */
    for (var j = 0; j < APT.props.length; j++) {
      var p = APT.props[j], def = PROPS[p[0]];
      if (!def) continue;
      var g = propMesh(p[0]);
      g.position.set(wx(p[1] * CELL), 0, wz(p[2] * CELL));
      g.rotation.y = (j % 4) * 0.06 - 0.09;
      staticGroup.add(g);
    }

    /* exit door glow */
    var ex = APT.exit;
    var door = box((ex.x1 - ex.x0 + 1) * CELL / 100, 2.0, 0.1, '#7dffb0',
      wx((ex.x0 + ex.x1 + 1) / 2 * CELL), 1.0, wz(ex.y0 * CELL) + 0.02, staticGroup);
    door.material = new T.MeshLambertMaterial({ color: new T.Color('#2f6b46'), emissive: new T.Color('#123a24') });
    door.name = 'exitDoor';
  }

  /* ---------- characters ---------- */
  function makeHider(color, name) {
    var g = new T.Group();
    var skin = '#f2c9a0';
    cyl(0.2, 0.24, 0.62, color, 0, 0.5, 0, g, 10);
    sph(0.17, skin, 0, 0.94, 0, g, 12);
    sph(0.035, '#2a2333', -0.06, 0.96, 0.15, g, 8);
    sph(0.035, '#2a2333', 0.06, 0.96, 0.15, g, 8);
    box(0.1, 0.42, 0.1, color, -0.25, 0.52, 0, g);
    box(0.1, 0.42, 0.1, color, 0.25, 0.52, 0, g);
    box(0.12, 0.2, 0.12, '#3b3348', -0.09, 0.1, 0, g);
    box(0.12, 0.2, 0.12, '#3b3348', 0.09, 0.1, 0, g);
    var lab = labelSprite(name);
    lab.position.set(0, 1.45, 0);
    lab.name = 'label';
    g.add(lab);
    g.rotation.y = Math.PI;
    return g;
  }

  function makeMonster() {
    var g = new T.Group();
    var black = '#141220';
    cyl(0.3, 0.4, 1.5, black, 0, 0.95, 0, g, 12);
    sph(0.3, black, 0, 1.95, 0, g, 14);
    /* white smiling face */
    var face = new T.Mesh(new T.PlaneGeometry(0.5, 0.58),
      new T.MeshBasicMaterial({ map: faceTexture(), transparent: true }));
    face.position.set(0, 1.96, 0.29);
    g.add(face);
    /* red tie */
    box(0.1, 0.34, 0.04, '#d1303f', 0, 1.42, 0.3, g);
    box(0.16, 0.12, 0.04, '#d1303f', 0, 1.62, 0.3, g);
    /* long arms */
    var armL = box(0.11, 0.95, 0.11, black, -0.42, 1.0, 0, g);
    var armR = box(0.11, 0.95, 0.11, black, 0.42, 1.0, 0, g);
    armL.name = 'armL'; armR.name = 'armR';
    box(0.14, 0.3, 0.14, black, -0.16, 0.15, 0, g);
    box(0.14, 0.3, 0.14, black, 0.16, 0.15, 0, g);
    return g;
  }

  function shadowBlob(parent, r) {
    var m = new T.Mesh(new T.CircleGeometry(r, 14),
      new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.012;
    parent.add(m);
    return m;
  }

  function ensureChar(p) {
    if (chars[p.id]) return chars[p.id];
    var c = { id: p.id, human: null, mon: null, disguises: {}, ring: null, lastPt: null, lastD: -1, lastM: -1 };
    if (p.m) {
      c.mon = makeMonster();
      shadowBlob(c.mon, 0.42);
      charGroup.add(c.mon);
    } else {
      c.human = makeHider(p.color, p.name);
      shadowBlob(c.human, 0.28);
      charGroup.add(c.human);
    }
    c.ring = new T.Mesh(new T.RingGeometry(0.34, 0.46, 20),
      new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9, side: T.DoubleSide }));
    c.ring.rotation.x = -Math.PI / 2; c.ring.position.y = 0.02; c.ring.visible = false;
    charGroup.add(c.ring);
    chars[p.id] = c;
    return c;
  }

  function disguiseMesh(c, pt) {
    if (c.disguises[pt]) return c.disguises[pt];
    var g = propMesh(pt);
    g.visible = false;
    charGroup.add(g);
    c.disguises[pt] = g;
    return g;
  }

  /* ---------- fx rings ---------- */
  function getFx(i) {
    if (fxPool[i]) return fxPool[i];
    var m = new T.Mesh(new T.RingGeometry(0.6, 1, 26),
      new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, side: T.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.visible = false;
    fxGroup.add(m);
    fxPool[i] = m;
    return m;
  }

  /* ---------- init ---------- */
  function init(canvas) {
    T = window.THREE;
    if (!T) throw new Error('THREE missing');
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    pixelRatio = Math.min(dpr, 1.75);
    renderer = new T.WebGLRenderer({ canvas: canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(pixelRatio);
    renderer.setClearColor(0x1b1030, 1);
    if (T.sRGBEncoding) renderer.outputEncoding = T.sRGBEncoding;

    scene = new T.Scene();
    scene.fog = new T.Fog(0x1b1030, 13, 30);
    camera = new T.PerspectiveCamera(54, 1, 0.1, 90);

    scene.add(new T.HemisphereLight(0xf4e9ff, 0x3a2a55, 0.8));
    var dir = new T.DirectionalLight(0xffffff, 0.62);
    dir.position.set(6, 12, 5);
    scene.add(dir);
    var dir2 = new T.DirectionalLight(0xc9b6ff, 0.28);
    dir2.position.set(-7, 6, -6);
    scene.add(dir2);

    charGroup = new T.Group(); scene.add(charGroup);
    fxGroup = new T.Group(); scene.add(fxGroup);
    buildApartment();

    camPos = new T.Vector3(0, 3, 6);
    camLook = new T.Vector3(0, 1, 0);
    resize();
    return true;
  }

  function resize() {
    if (!renderer) return;
    var w = window.innerWidth, h = window.innerHeight;
    var cv = renderer.domElement;
    if (cv.clientWidth) { w = cv.clientWidth; h = cv.clientHeight; }
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }

  function setPixelRatio(v) { pixelRatio = v; if (renderer) renderer.setPixelRatio(v); }

  /* ---------- per-frame ---------- */
  function wallAtWorld(px, py) {
    var cx = Math.floor(px / CELL), cy = Math.floor(py / CELL);
    return Eng.isWallCell(cx, cy);
  }

  function update(v, smooth, dt, myIdIn) {
    if (!renderer || !v) return;
    myId = myIdIn;
    clockMs += dt * 1000;

    /* fps tracking -> auto quality */
    frames++;
    if (clockMs - lastFpsAt > 1500) {
      fps = frames / ((clockMs - lastFpsAt) / 1000);
      frames = 0; lastFpsAt = clockMs;
      if (fps < 42 && pixelRatio > 1) { setPixelRatio(1); lowQ = true; }
      else if (fps < 30 && pixelRatio > 0.8) setPixelRatio(0.8);
    }

    var seen = {};
    var me = null;
    for (var i = 0; i < v.players.length; i++) {
      var p = v.players[i];
      var sm = smooth[p.id] || p;
      var c = ensureChar(p);
      seen[p.id] = 1;
      var X = wx(sm.x), Z = wz(sm.y);
      var active = p.a && !p.e;
      if (p.id === myId) me = { X: X, Z: Z };

      /* choose body */
      var showHuman = !p.m && !p.d;
      var showMon = !!p.m;
      var dg = (!p.m && p.d) ? disguiseMesh(c, p.pt) : null;

      if (c.human) c.human.visible = !!showHuman && !!active;
      if (c.mon) c.mon.visible = !!showMon && !!active;
      for (var key in c.disguises) c.disguises[key].visible = (dg === c.disguises[key]) && !!active;

      if (c.human) {
        var lb = c.human.getObjectByName('label');
        if (lb) lb.visible = (p.id !== myId);
      }
      var node = showMon ? c.mon : (dg || c.human);
      if (node) {
        node.position.set(X, 0, Z);
        if (active) {
          var ang = Math.atan2(p.fx || 0, p.fy || 0);
          if (p.mv) node.rotation.y = ang;
          else if (node.rotation.y === 0 && p.fy) node.rotation.y = ang;
        }
        /* walk bob */
        if (p.mv && active) {
          var b = Math.sin(clockMs / 110) * 0.045;
          node.position.y = Math.abs(b);
          if (showHuman) node.rotation.z = Math.sin(clockMs / 110) * 0.05;
          if (showMon) {
            var aL = c.mon.getObjectByName('armL'), aR = c.mon.getObjectByName('armR');
            if (aL) aL.rotation.x = Math.sin(clockMs / 110) * 0.5;
            if (aR) aR.rotation.x = -Math.sin(clockMs / 110) * 0.5;
          }
        } else {
          node.position.y = 0;
          if (showHuman) node.rotation.z = 0;
        }
        if (p.st) node.rotation.z = Math.sin(clockMs / 70) * 0.14;
      }
      c.ring.visible = !!p.rv && !!active;
      if (c.ring.visible) c.ring.position.set(X, 0.02, Z);
    }

    /* hide chars that left */
    for (var id in chars) {
      if (!seen[id]) {
        var cc = chars[id];
        if (cc.human) cc.human.visible = false;
        if (cc.mon) cc.mon.visible = false;
        for (var kk in cc.disguises) cc.disguises[kk].visible = false;
        cc.ring.visible = false;
      }
    }

    /* fx */
    fxUsed.length = 0;
    for (var f = 0; f < v.fx.length && f < 24; f++) {
      var e = v.fx[f];
      if (e.t !== 'catch' && e.t !== 'pulse' && e.t !== 'escape' && e.t !== 'win') continue;
      var prog = Math.min(1, e.age / (e.dur || 1));
      var m = getFx(fxUsed.length);
      fxUsed.push(m);
      var maxR = e.t === 'pulse' ? 4.2 : (e.t === 'win' ? 5 : 1.3);
      var sc = 0.4 + prog * maxR;
      m.position.set(wx(e.x), 0.03, wz(e.y));
      m.scale.set(sc, sc, sc);
      m.material.opacity = Math.max(0, 0.85 * (1 - prog));
      m.material.color.set(e.t === 'catch' ? '#ff6b6b' : e.t === 'pulse' ? '#b98cff' : e.t === 'escape' ? '#7dffb0' : '#ffffff');
      m.visible = true;
    }
    for (var q = fxUsed.length; q < fxPool.length; q++) fxPool[q].visible = false;

    /* exit door pulse when open */
    var door = staticGroup.getObjectByName('exitDoor');
    if (door) {
      var on = v.door;
      door.material.emissive.set(on ? '#2f9d63' : '#123a24');
      door.material.color.set(on ? '#7dffb0' : '#2f6b46');
    }

    /* camera */
    if (me) {
      var k = 1 - Math.exp(-7 * Math.min(dt, 0.05) * 60 / 60 * 7);
      var lim = { x: SW / 200 - 0.2, z: SH / 200 - 0.2 };
      var desired = new T.Vector3(
        Math.max(-lim.x, Math.min(lim.x, me.X + CAM_OFF.x)),
        CAM_OFF.y,
        Math.max(-lim.z, Math.min(lim.z, me.Z + CAM_OFF.z))
      );
      var lerp = 1 - Math.exp(-9 * Math.min(dt, 0.06));
      camPos.lerp(desired, camReady ? lerp : 1);
      camLook.lerp(new T.Vector3(me.X, 0.75, me.Z), camReady ? lerp : 1);
      camReady = true;
      camera.position.copy(camPos);
      camera.lookAt(camLook);
    }

    renderer.render(scene, camera);
  }

  return {
    init: init, update: update, resize: resize, setPixelRatio: setPixelRatio,
    fps: function () { return fps; }, lowQ: function () { return lowQ; }
  };
})();

;
/* ==== ui.js ==== */
/* ================= ui: screens, hud, input, flow ================= */
var A = {
  me: { id: 'me', name: '', color: COLORS[0] },
  mode: null, S: null, view: null, smooth: {},
  round: 1, totalRounds: 3, scores: {}, roster: [],
  input: { mx: 0, my: 0, act: null },
  myNetId: 'host', settled: {}, pendingGuest: null, camStop: null,
  voiceReady: false, showRes: false, startedAt: 0
};

function $(s) { return document.querySelector(s); }
function mk(t, c, h) { var e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; }
function ui() { return document.getElementById('ui'); }
function esc(s) { return String(s).replace(/[<>&"]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]; }); }

function toast(msg, ms) {
  var box = document.getElementById('toast');
  var t = mk('div', 'toast', esc(msg));
  box.appendChild(t);
  setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, ms || 2200);
}

function savePrefs() {
  try {
    localStorage.setItem('eg_name', A.me.name);
    localStorage.setItem('eg_color', A.me.color);
  } catch (e) { }
}
function loadPrefs() {
  try {
    var n = localStorage.getItem('eg_name'); if (n) A.me.name = n;
    var c = localStorage.getItem('eg_color'); if (c) A.me.color = c;
  } catch (e) { }
}

/* ---------------- screens ---------------- */
function scr(html, cls) {
  var u = ui(); u.innerHTML = '';
  var s = mk('div', 'scr' + (cls ? ' ' + cls : ''), html);
  u.appendChild(s);
  return s;
}

function home() {
  stopCam(); teardown();
  A.mode = null; A.S = null; A.view = null;
  var s = scr(
    '<div class="logo"><div class="big">استغماية</div><div class="sub">شلة · تحوّل · استخبى · الوحش بيدور</div></div>' +
    '<div class="wrap">' +
    '<button class="btn go" id="bSolo">العب لوحدك 🤖</button>' +
    '<button class="btn" id="bFriends">العب مع صحابك 📶</button>' +
    '<div class="row"><button class="btn sec sm" id="bStory">القصة</button><button class="btn sec sm" id="bHow">إزاي تلعب</button></div>' +
    '<div class="tiny center">صفر تكلفة · من غير نت · صوت بين اللاعبين</div>' +
    '</div>');
  $('#bSolo').onclick = soloSetup;
  $('#bFriends').onclick = friendsScreen;
  $('#bStory').onclick = storyScreen;
  $('#bHow').onclick = howScreen;
}

function storyScreen() {
  var h = '<div class="wrap"><h1>🏰 ' + STORY.title + '</h1>';
  for (var i = 0; i < STORY.body.length; i++) h += '<div class="card"><div class="sub">' + STORY.body[i] + '</div></div>';
  h += '<button class="btn" id="bk">رجوع</button></div>';
  scr(h); $('#bk').onclick = home;
}

function howScreen() {
  var h = '<div class="wrap"><h1>إزاي تلعب؟</h1>';
  for (var i = 0; i < HOWTO.length; i++) h += '<div class="card"><h3>' + HOWTO[i][0] + '</h3><div class="sub">' + HOWTO[i][1] + '</div></div>';
  h += '<button class="btn" id="bk">رجوع</button></div>';
  scr(h); $('#bk').onclick = home;
}

function nameBlock() {
  var cs = '';
  for (var i = 0; i < COLORS.length; i++) cs += '<i data-c="' + COLORS[i] + '" style="background:' + COLORS[i] + '" class="' + (A.me.color === COLORS[i] ? 'on' : '') + '"></i>';
  return '<div class="card"><h3>اسمك ولونك</h3>' +
    '<input type="text" id="nm" maxlength="14" placeholder="اكتب اسمك" value="' + esc(A.me.name) + '">' +
    '<div class="colors" style="margin-top:12px">' + cs + '</div></div>';
}
function bindName(root) {
  root.querySelectorAll('.colors i').forEach(function (el) {
    el.onclick = function () {
      A.me.color = el.getAttribute('data-c');
      root.querySelectorAll('.colors i').forEach(function (x) { x.classList.remove('on'); });
      el.classList.add('on');
    };
  });
}
function readName(root) {
  var v = root.querySelector('#nm').value.trim().slice(0, 14);
  A.me.name = v || 'لاعب';
  savePrefs();
  return A.me.name;
}

function soloSetup() {
  var h = '<div class="wrap"><h1>لعب فردي</h1>' + nameBlock() +
    '<div class="card"><h3>عدد البوتات</h3><div class="row">' +
    '<button class="btn sec sm" data-b="1">١</button><button class="btn sec sm" data-b="2">٢</button>' +
    '<button class="btn sec sm" data-b="3">٣</button><button class="btn sec sm" data-b="5">٥</button></div></div>' +
    '<button class="btn go" id="go">ابدأ</button><button class="btn sec" id="bk">رجوع</button></div>';
  var s = scr(h); bindName(s);
  var bots = 3;
  s.querySelectorAll('[data-b]').forEach(function (b) {
    b.onclick = function () { bots = +b.getAttribute('data-b'); s.querySelectorAll('[data-b]').forEach(function (x) { x.classList.remove('go'); }); b.classList.add('go'); };
  });
  s.querySelectorAll('[data-b]')[2].classList.add('go');
  $('#go').onclick = function () { readName(s); startSolo(bots); };
  $('#bk').onclick = home;
}

/* ---------------- solo / host game control ---------------- */
function makePlayers(extra) {
  var ps = [{ id: A.me.id, name: A.me.name, color: A.me.color }];
  var used = {};
  for (var i = 0; i < extra; i++) {
    var n = BOT_NAMES[i % BOT_NAMES.length];
    ps.push({ id: 'b' + i, name: n, color: COLORS[(i + 1) % COLORS.length], bot: true });
  }
  return ps;
}

function startSolo(bots) {
  A.mode = 'solo';
  A.roster = makePlayers(bots);
  A.round = 1; A.scores = {}; A.settled = {};
  A.roster.forEach(function (p) { A.scores[p.id] = 0; });
  nextRound();
}

function nextRound() {
  var lvl = LEVELS[(A.round - 1) % LEVELS.length].id;
  var mi = A.round % A.roster.length;
  A.S = Eng.create(lvl, A.roster, A.round, mi);
  A.myNetId = A.me.id;
  A.showRes = false;
  gameScreen();
  var p = Eng.byId(A.S, A.me.id);
  toast(p && p.monster ? 'انت الوحش! 😈' : 'انت مستخبي — اتخفى! 🫣', 2600);
}

function teardown() {
  if (A.mode === 'host') {
    var h = Net.host();
    if (h) for (var k in h.peers) Net.hostSend(k, { t: 'bye' });
  } else if (A.mode === 'guest') {
    Net.guestSend({ t: 'bye' });
  }
  Net.voiceCleanup([]);
  A.voiceReady = false;
  stopCam();
}

/* ---------------- friends ---------------- */
function friendsScreen() {
  var h = '<div class="wrap"><h1>مع صحابك</h1>' + nameBlock() +
    '<div class="card"><div class="sub">كل اللاعبين على نفس الواي فاي أو على هوت سبوت واحد. مفيش نت مطلوب: الكود بيتبادل بكود QR بالكاميرا.</div></div>' +
    '<button class="btn go" id="bHost">اعمل غرفة (أنا المضيف)</button>' +
    '<button class="btn" id="bJoin">انضم لغرفة</button>' +
    '<button class="btn sec" id="bk">رجوع</button></div>';
  var s = scr(h); bindName(s);
  $('#bHost').onclick = function () { readName(s); hostLobby(); };
  $('#bJoin').onclick = function () { readName(s); joinScreen(); };
  $('#bk').onclick = home;
}

/* ---------------- host ---------------- */
function hostLobby() {
  Net.askMic();
  A.mode = 'host';
  A.myNetId = 'host';
  A.roster = [{ id: 'host', name: A.me.name, color: A.me.color }];
  A.round = 1; A.scores = {}; A.settled = {};
  Net.hostStart(A.me, hostEvent);
  renderLobby();
}

function renderLobby() {
  var h = '<div class="wrap"><h1>الغرفة</h1><div class="card"><h3>اللاعبين (' + A.roster.length + ')</h3><div class="plist">';
  for (var i = 0; i < A.roster.length; i++) {
    var p = A.roster[i];
    h += '<div class="pl"><span class="dot" style="background:' + p.color + '"></span><span class="nm">' + esc(p.name) + '</span>' +
      (p.id === 'host' ? '<span class="tg host">المضيف</span>' : '') + '</div>';
  }
  h += '</div></div>';
  if (A.roster.length < TUNE.maxPlayers) h += '<button class="btn" id="bAdd">➕ ضيف لاعب (كود QR)</button>';
  h += '<button class="btn go" id="bStart" ' + (A.roster.length < 2 ? 'disabled' : '') + '>ابدأ اللعب</button>';
  h += '<button class="btn sec sm" id="bMic">' + (Net.micError() ? 'المايك مقفول — دوس للمحاولة' : '🎙️ المايك شغال') + '</button>';
  h += '<button class="btn sec" id="bOut">خروج</button>';
  h += '<div class="tiny center">لسه محتاج لاعب تاني على الأقل</div></div>';
  scr(h);
  var add = $('#bAdd'); if (add) add.onclick = hostAddGuest;
  $('#bStart').onclick = hostBegin;
  $('#bOut').onclick = home;
  $('#bMic').onclick = function () { Net.askMic().then(function () { renderLobby(); }); };
}

function hostAddGuest() {
  Net.hostNewGuest().then(function (r) {
    A.pendingGuest = r.id; A.lastOffer = r.code;
    var h = '<div class="wrap"><h1>ضيف جديد</h1>' +
      '<div class="card"><div class="step"><span class="num">١</span><div>خلي صاحبك يفتح اللعبة → <b>مع صحابك</b> → <b>انضم لغرفة</b> → يمسح الكود ده بكاميرته.</div></div></div>' +
      '<div class="qrbox" id="qrb"></div>' +
      '<div class="card"><div class="step"><span class="num">٢</span><div>بعد ما يمسح، هو هيطلعله كود تاني. دوس تحت وامسحه <b>انت</b>.</div></div>' +
      '<button class="btn go" id="bScan">📷 امسح كود الرد</button></div>' +
      '<button class="btn sec" id="bk">رجوع</button>' +
      '<div class="tiny center">لو الكاميرا مش شغالة عند حد، فيه خيار «لصق الكود» جوه شاشة المسح.</div></div>';
    scr(h);
    $('#qrb').appendChild(Net.qrCanvas(r.code, 620));
    $('#bScan').onclick = function () {
      scanScreen(function (code) {
        Net.hostAcceptAnswer(A.pendingGuest, code).then(function () {
          toast('تمام، بنستنى اتصال اللاعب');
          setTimeout(renderLobby, 900);
        }).catch(function () { toast('الكود مش مفهوم، جرب تاني'); renderLobby(); });
      });
    };
    $('#bk').onclick = renderLobby;
  }).catch(function (e) { toast('حصلت مشكلة في تجهيز الكود'); });
}

function hostEvent(kind, st, m) {
  A.hostLog = A.hostLog || []; if (A.hostLog.length < 60 && !(m && m.t === 'in')) A.hostLog.push(kind + (m && m.t ? ':' + m.t : '') + '@' + (st && st.id));
  if (kind === 'open') {
    toast('لاعب دخل الغرفة');
  } else if (kind === 'msg') {
    if (m.t === 'join') {
      var ex = null;
      for (var i = 0; i < A.roster.length; i++) if (A.roster[i].id === st.id) ex = A.roster[i];
      if (!ex) A.roster.push({ id: st.id, name: (m.name || 'لاعب').slice(0, 14), color: m.color || COLORS[A.roster.length % COLORS.length] });
      st.name = m.name;
      broadcastRoster();
      setupVoice(A.roster);
      renderLobby();
    } else if (m.t === 'in') {
      A.remoteInputs = A.remoteInputs || {};
      A.remoteInputs[st.id] = m;
    } else if (m.t === 'vsig') {
      if (m.to && m.to !== 'host') { m.from = st.id; Net.hostSend(m.to, m); }
      else voiceSig('host', st.id, m);
    }
  } else if (kind === 'drop') {
    A.roster = A.roster.filter(function (p) { return p.id !== st; });
    if (A.remoteInputs) delete A.remoteInputs[st];
    Net.voiceDrop(st);
    broadcastRoster();
    if (A.mode === 'host' && !A.S) renderLobby(); else toast('لاعب خرج');
  }
}

function broadcastRoster() {
  var list = A.roster.map(function (p, i) { return { id: p.id, idx: i, name: p.name, color: p.color }; });
  for (var i = 0; i < A.roster.length; i++) {
    var p = A.roster[i];
    if (p.id === 'host') continue;
    Net.hostSend(p.id, { t: 'roster', list: list, you: p.id, round: A.round });
  }
}

function hostBegin() {
  if (A.roster.length < 2) return;
  A.round = 1; A.scores = {}; A.settled = {};
  A.roster.forEach(function (p) { A.scores[p.id] = 0; });
  Net.askMic();
  broadcastRoster();
  setTimeout(function () { setupVoice(A.roster); }, 400);
  hostStartRound();
}

function hostStartRound() {
  var lvl = LEVELS[(A.round - 1) % LEVELS.length].id;
  var mi = A.round % A.roster.length;
  A.S = Eng.create(lvl, A.roster, A.round, mi);
  A.myNetId = 'host';
  A.showRes = false;
  A.remoteInputs = {};
  if (A.mode === 'host') {
    for (var i = 0; i < A.roster.length; i++) {
      if (A.roster[i].id === 'host') continue;
      Net.hostSend(A.roster[i].id, { t: 'start', round: A.round, levelId: lvl, you: A.roster[i].id });
    }
  }
  gameScreen();
  var me = Eng.byId(A.S, 'host');
  toast(me && me.monster ? 'انت الوحش! 😈' : 'انت مستخبي — اتخفى! 🫣', 2600);
}

/* ---------------- guest ---------------- */
function joinScreen() {
  var h = '<div class="wrap"><h1>انضم لغرفة</h1>' +
    '<div class="card"><div class="sub">المضيف بيعمل غرفة وبيطلعله كود QR. امسحه بكاميرتك.</div></div>' +
    '<button class="btn go" id="bScan">📷 امسح كود المضيف</button>' +
    '<button class="btn sec" id="bk">رجوع</button></div>';
  scr(h);
  $('#bScan').onclick = function () { scanScreen(guestWithCode); };
  $('#bk').onclick = home;
}

function guestWithCode(code) {
  scr('<div class="wrap"><div class="card"><div class="spin"></div><div class="center sub" style="margin-top:10px">بنجهز كود الرد…</div></div></div>');
  Net.guestJoin(code, guestEvent).then(function (answer) {
    A.lastAnswer = answer;
    var h = '<div class="wrap"><h1>كود الرد</h1>' +
      '<div class="card"><div class="step"><span class="num">١</span><div>خلي <b>المضيف</b> يمسح الكود ده بكاميرته.</div></div></div>' +
      '<div class="qrbox" id="qrb"></div>' +
      '<div class="card center"><div class="spin"></div><div class="sub" style="margin-top:10px">مستنيين اتصال المضيف…</div></div>' +
      '<button class="btn sec" id="bk">إلغاء</button></div>';
    scr(h);
    $('#qrb').appendChild(Net.qrCanvas(answer, 620));
    $('#bk').onclick = home;
  }).catch(function (err) {
    A.lastErr = String(err && err.message || err);
    toast('الكود مش مفهوم، امسح تاني');
    joinScreen();
  });
}

function guestEvent(kind, m) {
  A.msgLog = A.msgLog || []; if (A.msgLog.length < 60 && !(m && m.t === 'snap')) A.msgLog.push(kind + (m && m.t ? ':' + m.t : ''));
  if (kind === 'open') {
    Net.askMic();
    Net.guestSend({ t: 'join', name: A.me.name, color: A.me.color });
  } else if (kind === 'close') {
    toast('الاتصال قطع');
    home();
  } else if (kind === 'msg') {
    if (m.t === 'roster') {
      A.roster = m.list.map(function (p) { return { id: p.id, name: p.name, color: p.color }; });
      A.myNetId = m.you;
      A.round = m.round || 1;
      if (!A.S) { renderGuestLobby(); setupVoice(m.list); }
    } else if (m.t === 'start') {
      A.mode = 'guest'; A.S = null; A.showRes = false;
      A.round = m.round; A.levelId = m.levelId;
      A.view = null;
      gameScreen();
    } else if (m.t === 'snap') {
      A.view = m.v; A.lastSnap = performance.now();
      onView();
    } else if (m.t === 'vsig') {
      voiceSig(A.myNetId, m.from, m);
    } else if (m.t === 'bye') {
      toast('المضيف خرج من اللعبة'); home();
    }
  }
}

function renderGuestLobby() {
  var h = '<div class="wrap"><h1>الغرفة</h1><div class="card"><h3>اللاعبين (' + A.roster.length + ')</h3><div class="plist">';
  for (var i = 0; i < A.roster.length; i++) {
    var p = A.roster[i];
    h += '<div class="pl"><span class="dot" style="background:' + p.color + '"></span><span class="nm">' + esc(p.name) + '</span>' +
      (p.id === 'host' ? '<span class="tg host">المضيف</span>' : '') + (p.id === A.myNetId ? '<span class="tg">انت</span>' : '') + '</div>';
  }
  h += '</div></div><div class="card center"><div class="spin"></div><div class="sub" style="margin-top:10px">مستنيين المضيف يبدأ</div></div>' +
    '<button class="btn sec" id="bOut">خروج</button></div>';
  scr(h);
  $('#bOut').onclick = home;
}

/* ---------------- voice mesh ---------------- */
function setupVoice(list) {
  var me = A.myNetId, myIdx = -1;
  for (var i = 0; i < list.length; i++) if (list[i].id === me) myIdx = i;
  if (myIdx < 0) return;
  A.voicePeers = A.voicePeers || {};
  Net.askMic().then(function () {
    for (var j = 0; j < list.length; j++) {
      var p = list[j];
      if (p.id === me || A.voicePeers[p.id]) continue;
      A.voicePeers[p.id] = 1;
      if (myIdx < j) Net.voiceOffer(p.id, sendSig);
    }
    if (Net.micError() && !A.micWarned) { A.micWarned = 1; toast('من غير مايك: اللعبة شغالة بس مش هتتكلم', 3200); }
  });
}
function sendSig(msg) {
  if (A.mode === 'host') { msg.from = 'host'; Net.hostSend(msg.to, msg); }
  else { msg.from = A.myNetId; Net.guestSend(msg); }
}
function voiceSig(meId, fromId, m) {
  if (m.kind === 'offer') Net.voiceAnswer(fromId, m.sdp, sendSig);
  else if (m.kind === 'answer') Net.voiceSetAnswer(fromId, m.sdp);
}

/* ---------------- scanner ---------------- */
function scanScreen(onCode) {
  var h = '<div class="wrap"><h1>امسح الكود</h1>' +
    '<div id="scanbox"><video id="vid" playsinline muted></video><div class="frame"></div></div>' +
    '<div class="tiny center">وجّه الكاميرا ناحية كود QR على شاشة صاحبك</div>' +
    '<button class="btn sec" id="bk">إلغاء</button>' +
    '<button class="btn sec sm" id="paste">مش شغالة؟ الصق الكود</button></div>';
  scr(h);
  $('#bk').onclick = function () { stopCam(); home(); };
  $('#paste').onclick = function () {
    stopCam();
    var s2 = scr('<div class="wrap"><h1>الصق الكود</h1><div class="card"><div class="sub">لو صاحبك قدر يبعتلك الكود (واتساب مثلاً)، الصقه هنا.</div>' +
      '<textarea id="tx" rows="3" style="width:100%;border-radius:12px;padding:10px;background:#170e2b;color:#fff;border:2px solid #4a2f77;font-size:13px;direction:ltr"></textarea>' +
      '<button class="btn go" id="ok" style="margin-top:10px">اتصال</button></div><button class="btn sec" id="bk2">رجوع</button></div>');
    $('#ok').onclick = function () { onCode($('#tx').value.trim()); };
    $('#bk2').onclick = home;
  };
  startCam(function (code) { stopCam(); onCode(code); });
}

function startCam(cb) {
  var vid = document.getElementById('vid');
  if (!vid) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('المتصفح مش بيدعم الكاميرا'); return; }
  navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
    .then(function (stream) {
      A.camStop = function () { stream.getTracks().forEach(function (t) { t.stop(); }); };
      vid.srcObject = stream;
      vid.setAttribute('playsinline', '');
      vid.play().catch(function () { });
      var cv = document.createElement('canvas'), ctx = cv.getContext('2d', { willReadFrequently: true });
      var stop = false;
      A.camLoop = true;
      function frame() {
        if (!A.camLoop) return;
        if (vid.readyState >= 2 && vid.videoWidth) {
          var w = Math.min(vid.videoWidth, 640), h = Math.round(vid.videoHeight * (w / vid.videoWidth));
          cv.width = w; cv.height = h;
          ctx.drawImage(vid, 0, 0, w, h);
          try {
            var img = ctx.getImageData(0, 0, w, h);
            var res = jsQR(img.data, w, h, { inversionAttempts: 'dontInvert' });
            if (res && res.data) { A.camLoop = false; cb(res.data); return; }
          } catch (e) { }
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    })
    .catch(function (e) {
      toast('مش قادر أفتح الكاميرا — استخدم «الصق الكود»', 3500);
    });
}
function stopCam() {
  A.camLoop = false;
  if (A.camStop) { try { A.camStop(); } catch (e) { } A.camStop = null; }
  var v = document.getElementById('vid');
  if (v) { try { v.srcObject = null; } catch (e) { } }
}

/* ---------------- game screen + hud ---------------- */
function monsterFace() {
  return '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">' +
    '<circle cx="32" cy="32" r="30" fill="#141220"/>' +
    '<ellipse cx="32" cy="33" rx="21" ry="24" fill="#f7f4ff"/>' +
    '<ellipse cx="24" cy="27" rx="4.4" ry="5.6" fill="#141220"/>' +
    '<ellipse cx="41" cy="27" rx="4.4" ry="5.6" fill="#141220"/>' +
    '<path d="M21 40 Q32 51 43 40" stroke="#141220" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
    '<path d="M32 56 l6 6 -12 0 z" fill="#d1303f"/>' +
    '</svg>';
}

function gameScreen() {
  var u = ui();
  u.innerHTML = '';
  var hud = mk('div', '', '');
  hud.id = 'hud';
  hud.innerHTML =
    '<div class="topbar">' +
      '<div class="badge"><div class="face">' + monsterFace() + '</div><div class="num" id="hT">1:35</div></div>' +
      '<div class="rightcol">' +
        '<div class="chip" id="hPh">استخبوا</div>' +
        '<div class="chip mic" id="hMic">🎙️</div>' +
      '</div>' +
    '</div>' +
    '<div class="roomchip" id="hRoom">الشقة</div>' +
    '<div class="rolechip" id="hRole">—</div>' +
    '<div id="dead" style="display:none"></div>' +
    '<div id="stick"><div class="knob"></div></div>' +
    '<button id="bMain" class="mainbtn"><span class="lbl">استغماية</span><i class="cd" id="cdMain"></i></button>' +
    '<button id="bAlt" class="altbtn"><span id="altLbl">جري</span><i class="cd" id="cdAlt"></i></button>';
  u.appendChild(hud);
  bindStick();
  $('#hMic').onclick = function () {
    Net.setMuted(!Net.isMuted());
    $('#hMic').textContent = Net.isMuted() ? '🔇' : '🎙️';
    $('#hMic').style.borderColor = Net.isMuted() ? '#ff6b6b' : '#4a2f77';
  };
  $('#bMain').onclick = function () { A.input.act = isMeMonster() ? 'swipe' : 'xf'; };
  $('#bAlt').onclick = function () { A.input.act = isMeMonster() ? 'pulse' : 'dash'; };
}

function buildActs() { }

function isMeMonster() {
  var v = A.view;
  if (!v) return false;
  for (var i = 0; i < v.players.length; i++) if (v.players[i].id === A.myNetId) return !!v.players[i].m;
  return false;
}

/* joystick */
function bindStick() {
  var st = $('#stick');
  if (!st) return;
  var knob = st.querySelector('.knob'), id = null, cx = 0, cy = 0;
  function set(x, y) {
    var dx = x - cx, dy = y - cy, r = 60, m = Math.hypot(dx, dy);
    if (m > r) { dx = dx / m * r; dy = dy / m * r; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    A.input.mx = dx / r; A.input.my = dy / r;
  }
  st.addEventListener('pointerdown', function (e) {
    var b = st.getBoundingClientRect();
    cx = b.left + b.width / 2; cy = b.top + b.height / 2;
    id = e.pointerId; st.setPointerCapture(id); set(e.clientX, e.clientY);
  });
  st.addEventListener('pointermove', function (e) { if (e.pointerId === id) set(e.clientX, e.clientY); });
  function up(e) {
    if (e.pointerId !== id) return;
    id = null; knob.style.transform = 'translate(0,0)'; A.input.mx = 0; A.input.my = 0;
  }
  st.addEventListener('pointerup', up);
  st.addEventListener('pointercancel', up);
}

/* keyboard (desktop testing / laptop) */
window.__EG = A;
window.addEventListener('keydown', function (e) {
  if (!A.view) return;
  var k = e.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') A.input.my = -1;
  if (k === 's' || k === 'arrowdown') A.input.my = 1;
  if (k === 'a' || k === 'arrowleft') A.input.mx = -1;
  if (k === 'd' || k === 'arrowright') A.input.mx = 1;
  if (k === ' ') { A.input.act = isMeMonster() ? 'swipe' : 'xf'; e.preventDefault(); }
  if (k === 'q') A.input.act = isMeMonster() ? 'pulse' : 'dash';
});
window.addEventListener('keyup', function (e) {
  var k = e.key.toLowerCase();
  if (k === 'w' || k === 'arrowup') A.input.my = 0;
  if (k === 's' || k === 'arrowdown') A.input.my = 0;
  if (k === 'a' || k === 'arrowleft') A.input.mx = 0;
  if (k === 'd' || k === 'arrowright') A.input.mx = 0;
});

/* hud refresh */
function hudUpdate(v) {
  if (!v || !$('#hT')) return;
  var t = Math.max(0, v.tLeft);
  var hT = $('#hT');
  hT.textContent = fmtTime(t);
  hT.classList.toggle('warn', t <= 15);
  var ph = { hide: 'استخبوا 🫣', seek: 'الوحش بيدور 👀', door: 'الباب فتح! 🚪', over: 'خلصت' }[v.phase] || '';
  $('#hPh').textContent = ph;
  var role = $('#hRole');
  var mine = null;
  for (var i = 0; i < v.players.length; i++) if (v.players[i].id === A.myNetId) mine = v.players[i];
  if (!mine) return;
  var sm = A.smooth[A.myNetId] || mine;
  var rm = Eng.roomAt(sm.x, sm.y);
  var rc = $('#hRoom');
  if (rc && rm) rc.textContent = rm.name;

  var mon = !!mine.m;
  if (mon) { role.textContent = 'انت الوحش 😈'; role.className = 'rolechip mon'; }
  else if (!mine.a) { role.textContent = 'اتمسكت 💀 — بتتفرج'; role.className = 'rolechip'; }
  else if (mine.e) { role.textContent = 'خرجت من باب الشقة 🎉'; role.className = 'rolechip'; }
  else { role.textContent = mine.d ? ('متخفي: ' + (PROPS[mine.pt] ? PROPS[mine.pt].name : 'حاجة')) : 'شكلك الحقيقي — اتخفى!'; role.className = 'rolechip'; }

  var dead = $('#dead');
  if (dead) {
    dead.style.display = (!mine.a && !mon) ? 'block' : 'none';
    if (!mine.a && !mon) dead.textContent = 'اتمسكت! بتتفرج على الباقي';
  }

  var cds = mine.cd || {};
  var bMain = $('#bMain'), cdMain = $('#cdMain');
  var bAlt = $('#bAlt'), cdAlt = $('#cdAlt'), altLbl = $('#altLbl');
  var mainCd = mon ? (cds.s || 0) : (cds.x || 0);
  var altCd = mon ? (cds.p || 0) : (cds.d || 0);
  if (altLbl) altLbl.textContent = mon ? 'صرخة' : 'جري';
  if (bMain) {
    bMain.classList.toggle('mon', mon);
    bMain.disabled = mainCd > 0.05 || (!mine.a && !mon);
  }
  if (cdMain) cdMain.textContent = mainCd > 0.05 ? mainCd.toFixed(1) : '';
  if (bAlt) bAlt.disabled = altCd > 0.05 || (!mine.a && !mon);
  if (cdAlt) cdAlt.textContent = altCd > 0.05 ? altCd.toFixed(1) : '';
}
function fmtTime(s) { var m = Math.floor(s / 60); var r = s % 60; return m + ':' + (r < 10 ? '0' : '') + r; }

/* ---------------- results ---------------- */
function onView() {
  var v = A.view;
  if (!v) return;
  if (v.phase === 'over' && !A.showRes) {
    A.showRes = true;
    settle(v);
    setTimeout(function () { if (A.showRes) results(); }, 2200);
  }
}
function settle(v) {
  var key = 'r' + v.round;
  if (A.settled[key]) return;
  A.settled[key] = 1;
  for (var i = 0; i < v.players.length; i++) {
    var p = v.players[i];
    A.scores[p.id] = (A.scores[p.id] || 0) + (p.sc || 0);
  }
}
function results() {
  var v = A.view;
  var rows = v.players.slice().sort(function (a, b) { return b.sc - a.sc; });
  var h = '<div class="wrap"><h1>الجولة ' + v.round + ' خلصت</h1>' +
    '<div class="card center"><h3>' + (v.winner === 'monster' ? 'الوحش كسب 😈' : 'المستخبيين كسبوا 🎉') + '</h3>' +
    '<div class="sub">' + (v.winner === 'monster' ? 'مسك الكل قبل ما الوقت يخلص' : 'صمدوا لحد آخر الوقت') + '</div></div>' +
    '<div class="card"><h3>النقط</h3><div class="plist">';
  for (var i = 0; i < rows.length; i++) {
    var p = rows[i];
    h += '<div class="pl"><span class="dot" style="background:' + p.color + '"></span><span class="nm">' + esc(p.name) + '</span>' +
      '<span class="tg">+' + (p.sc || 0) + '</span><span class="tg host">' + (A.scores[p.id] || 0) + '</span></div>';
  }
  h += '</div><div class="tiny">الجولة: +النقط · الأصفر: المجموع</div></div>';
  var canNext = (A.mode === 'solo' || A.mode === 'host');
  if (canNext && A.round < A.totalRounds) h += '<button class="btn go" id="bNext">الجولة الجاية</button>';
  if (canNext && A.round >= A.totalRounds) h += '<button class="btn go" id="bFinal">النتيجة النهائية</button>';
  h += '<button class="btn sec" id="bOut">خروج</button></div>';
  scr(h);
  if (canNext && A.round < A.totalRounds) $('#bNext').onclick = function () { A.round++; hostStartRound(); };
  if (canNext && A.round >= A.totalRounds) $('#bFinal').onclick = finalScreen;
  $('#bOut').onclick = function () { teardown(); home(); };
}

function finalScreen() {
  var ids = Object.keys(A.scores).sort(function (a, b) { return A.scores[b] - A.scores[a]; });
  var h = '<div class="wrap"><h1>🏆 النتيجة النهائية</h1><div class="card"><div class="plist">';
  for (var i = 0; i < ids.length; i++) {
    var p = null;
    for (var j = 0; j < A.roster.length; j++) if (A.roster[j].id === ids[i]) p = A.roster[j];
    h += '<div class="pl"><span class="badge">' + (i + 1) + '</span><span class="nm">' + esc(p ? p.name : ids[i]) + '</span>' +
      '<span class="tg host">' + A.scores[ids[i]] + '</span></div>';
  }
  h += '</div></div><button class="btn go" id="bAgain">جولة جديدة</button><button class="btn sec" id="bHome">الرئيسية</button></div>';
  scr(h);
  $('#bAgain').onclick = function () { A.round = 1; A.scores = {}; A.settled = {}; A.roster.forEach(function (p) { A.scores[p.id] = 0; }); hostStartRound(); };
  $('#bHome').onclick = function () { teardown(); home(); };
}

;
/* ==== main.js ==== */
/* ================= main: 3D render bridge + game loop + embed api ================= */
var Render = (function () {
  var inited = false, cv = null, err = null;

  function setup(canvas) {
    cv = canvas;
    try {
      Gfx.init(canvas);
      inited = true;
    } catch (e) {
      err = e;
      try { console.log('gfx init failed: ' + (e && e.message)); } catch (x) { }
    }
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 250); });
  }
  function resize() { if (inited) { try { Gfx.resize(); } catch (e) { } } }
  function draw(v, dt) {
    if (!inited || !v) return;
    try { Gfx.update(v, A.smooth, dt, A.myNetId); } catch (e) { if (!err) { err = e; try { console.log('gfx draw: ' + e.message); } catch (x) { } } }
  }
  return { setup: setup, draw: draw, resize: resize, ready: function () { return inited; }, error: function () { return err; } };
})();

/* ---------------- game loop ---------------- */
var Loop = (function () {
  var last = 0, botMem = {}, lastSnap = 0, lastIn = 0, running = false, raf = 0;

  function start() {
    if (running) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

  function tick(ts) {
    if (!running) return;
    var dt = Math.min(.05, (ts - last) / 1000) || .016;
    last = ts;

    if ((A.mode === 'solo' || A.mode === 'host') && A.S) {
      var inputs = {};
      var mine = { mx: A.input.mx, my: A.input.my };
      if (A.input.act) { mine.act = A.input.act; A.input.act = null; }
      inputs[A.myNetId] = mine;
      if (A.mode === 'host' && A.remoteInputs) {
        for (var rid in A.remoteInputs) {
          var ri = A.remoteInputs[rid];
          inputs[rid] = { mx: ri.mx, my: ri.my };
          if (ri.act) { inputs[rid].act = ri.act; ri.act = null; }
        }
      }
      var botIn = AI.think(A.S, dt, botMem);
      for (var bid in botIn) inputs[bid] = botIn[bid];

      Eng.step(A.S, dt, inputs);
      A.view = Eng.view(A.S, A.myNetId);
      if (A.mode === 'host' && ts - lastSnap > 66) {
        lastSnap = ts;
        Net.hostBroadcast({ t: 'snap', v: A.view });
      }
      onView();
    } else if (A.mode === 'guest') {
      if (ts - lastIn > 50) {
        lastIn = ts;
        var msg = { t: 'in', mx: A.input.mx, my: A.input.my };
        if (A.input.act) { msg.act = A.input.act; A.input.act = null; }
        Net.guestSend(msg);
      }
    }

    var v = A.view;
    if (v) {
      var k = A.mode === 'guest' ? .34 : .5;
      for (var i = 0; i < v.players.length; i++) {
        var p = v.players[i];
        var sm = A.smooth[p.id];
        if (!sm) { A.smooth[p.id] = { x: p.x, y: p.y }; continue; }
        var dx = p.x - sm.x, dy = p.y - sm.y;
        if (Math.abs(dx) > 240 || Math.abs(dy) > 240) { sm.x = p.x; sm.y = p.y; }
        else { sm.x += dx * k; sm.y += dy * k; }
      }
    }
    Render.draw(v, dt);
    hudUpdate(v);
    requestAnimationFrame(tick);
  }

  return { start: start, stop: stop };
})();

/* ---------------- embed api ---------------- */
(function () {
  function mount(root) {
    root = root || document.getElementById('app') || document.body;
    if (!document.getElementById('cv')) {
      var c = document.createElement('canvas'); c.id = 'cv'; root.appendChild(c);
    }
    if (!document.getElementById('ui')) { var u = document.createElement('div'); u.id = 'ui'; root.appendChild(u); }
    if (!document.getElementById('toast')) { var t = document.createElement('div'); t.id = 'toast'; root.appendChild(t); }
    var b = document.getElementById('boot');
    if (b && b.parentNode) b.parentNode.removeChild(b);
    Render.setup(document.getElementById('cv'));
    loadPrefs();
    home();
    Loop.start();
  }
  function unmount() {
    Loop.stop(); stopCam(); teardown();
    var u = document.getElementById('ui'); if (u) u.innerHTML = '';
  }
  window.Estaghmiya = { mount: mount, unmount: unmount, version: 'demo-3d' };
  if (!window.__EG_NOAUTO && (document.getElementById('cv') || document.getElementById('app'))) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { mount(); });
    else mount();
  }
})();
