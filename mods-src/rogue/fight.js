

  /* ================= IdleOn's own effect sprites: "set:animation" ================= */
  var fxs = {};
  function fx(k) {
    if (fxs[k]) return fxs[k]; var p = k.split(":"), fr = [], ms = 90;
    if (p[0] === "item") { var c = asset(p[1] + "_x1"); fr = [c || cv(2, 2)]; }
    else { var h = C["com.stencyl.Data"].get().resources.get(+p[0]).animations.h, a = null; Object.keys(h).forEach(function (i) { if (h[i].animName === p[1]) a = h[i]; }); if (a) { if (!a.graphicsLoaded) a.loadGraphics(); fr = a.frames.slice(0, a.frameCount || a.frames.length).map(toCanvas); } }
    return (fxs[k] = measure({ f: fr, ms: ms }));
  }
  function measure(s) { return s; }
  /* many of IdleOn's effects hold two things: how it flies, and how it goes off. [first, last, first, last] */
  var FR = { "199:2": [0, 6, 7, 14], "8:2": [0, 4, 5, 7], "8:16": [2, 10, 11, 14], "8:24": [5, 5], "8:25": [1, 5, 6, 11], "8:30": [1, 1, 8, 13], "199:9": [2, 4, 5, 8], "199:13": [2, 4, 5, 8], "8:22": [8, 15], "199:10": [15, 20], "479:5": [0, 1] };
  var pieces = {}; function piece(key, a, b) {  /* these frames, without the empty space around them */
    var id = key + "/" + a + "-" + b; if (pieces[id]) return pieces[id]; var F = fx(key).f, l = F.slice(a, Math.min(b, F.length - 1) + 1), B = [9999, 9999, 0, 0];
    l.forEach(function (q) { var d = q.getContext("2d").getImageData(0, 0, q.width, q.height).data; for (var y = 0; y < q.height; y++) for (var x = 0; x < q.width; x++) if (d[(y * q.width + x) * 4 + 3] > 40) { if (x < B[0]) B[0] = x; if (y < B[1]) B[1] = y; if (x >= B[2]) B[2] = x + 1; if (y >= B[3]) B[3] = y + 1; } }); if (!B[2]) B = [0, 0, 2, 2];
    return (pieces[id] = l.map(function (q) { var c = cv(B[2] - B[0], B[3] - B[1]); c.getContext("2d").drawImage(q, -B[0], -B[1]); return c; }));
  }
  function flying(k) { var p = FR[k]; return p ? piece(k, p[0], p[1]) : piece(k, 0, 99); }
  /* an effect that plays once, where something hits */
  var plays = []; function play(key, a, b, x, y, k, o) { if (plays.length < 80) plays.push(Object.assign({ f: piece(key, a, b), x: x, y: y, k: k, t: Date.now(), ms: 55 }, o)); }
  function hitAt(s, x, y) { var p = FR[s.look]; if (p && p.length > 2) play(s.look, p[2], p[3], x, y, s.k); else puff(x, y); }
  function burst(x, y, rad) { play("263:Nuke", 0, 11, x, y, clamp(Math.round(rad / 14) / 2, 1.5, 5), { ms: 45 }); }
  function tall(q) { return (q.big ? 215 : Math.max(26, (face_(q.key) || { height: 18 }).height * (Math.abs(num(q.a.realScaleY)) || 2))); }
  function ember(q) { var f = piece("199:10", 11, 18)[3]; play("199:10", 11, 18, at(q).x, at(q).y + 2, clamp(tall(q) * 1.25 / f.height, .25, 8), { foot: true, ms: 60, on: q }); }  /* the fire is as big as who burns, and stays on them */
  /* what a mob drops in IdleOn is what it throws here */
function dropOf(key) { return "item:" + { carrotO: "Jungle3", poopBig: "Sewers1b", acorn: "TreeInterior2", crabcake: "DesertA3b" }[key]; }

  /* ================= how mobs fight: always a warning first, then the attack =================
     R.acts: things that happen in a place. R.shots: things that fly. All in the world's own coordinates */
  function hurt(n) {
    if (R.dash) dodged(); if (R.base && R.base.name === "Warrior" && has_t("w_iron")) n *= .85; var now = Date.now(); if (now < R.safe || R.state !== "fight" || G.PlayerHP <= 0 || num(G.TakeDmgTimer) >= .01) return;
    n = Math.max(1, Math.round(n)); mine = true; try { A124._customBlock_DealDmgToPlayer(n, "none", "none"); } finally { mine = false; } 
  }
  var mine = false, touched = 0;  /* bumping into mobs hurts only every few seconds: what should kill you is their attacks */
  function power(q) { return num(G.CustomMaps.h.DungMobs.h[q.key][1]); }
  function floorAt(x, y) { for (var i = 0; i < G.NodeNeighbors.length; i++) if (Math.abs(num(G.NodeY[i]) - y) < 30 && x > num(G.NodeX[i]) - 14 && x < num(G.NodeLength[i]) + 14) return true; return false; }  /* nothing comes out of thin air */
  function area(q, x, y, w, h, o) { var a = { q: q, x: x, y: y, w: w, h: h, t: Date.now(), warn: 800, len: 420, look: null, k: 2, dmg: power(q) }; for (var k in o) a[k] = o[k]; R.acts.push(a); return a; }
  function shot(q, x, y, vx, vy, look, o) { var s = { q: q, x: x, y: y, vx: vx, vy: vy, look: look, k: 2, r: 11, g: 0, home: 0, life: 5000, dmg: power(q), t: Date.now(), wait: 0 }; for (var k in o) s[k] = o[k]; if (/^item/.test(look)) s.k *= .62; if (R.shots.length < 90) R.shots.push(s); return s; }
  function at(q) { return { x: q.a.getXCenter(), y: footY(q.node) }; }
  function delay(q, ms, f) { var n = q.cut | 0; later(ms, function () { if (R.state === "fight" && alive(q) && (q.cut | 0) === n) f(); }); }
  function same(q) { return Math.abs(footY(q.node) - pc().y) < 40; }
  function lo(q) { return num(G.NodeX[q.node]) + 20; } function hi(q) { return num(G.NodeLength[q.node]) - 30; }
  function side(q) { return pc().x < at(q).x ? -1 : 1; }
  /* the verbs every pattern is made of */
  function tell(q, ms, f) { ms *= 1.25; q.mark = Date.now() + ms; q.still = Math.max(q.still || 0, q.mark); q.a.setXVelocity(0); delay(q, ms, f); var far = q.lane || LANE[q.key]; if (far) { var x = at(q).x, d = side(q), to = clamp(x + d * far, lo(q), hi(q)); if (Math.abs(to - x) > 50) area(q, (x + to) / 2, at(q).y, Math.abs(to - x), 20, { warn: ms, len: 1, soft: true, lane: d }); } }
  var LANE = { beanG: 230, mimicA: 400, steak: 390, sheep: 270, penguin: 600 };  /* how far the ones that run will run */
  function dash(q, v, ms, f, trail) { v *= .85; ms /= .85; q.run = { d: side(q), v: v, end: Date.now() + ms, lo: lo(q), hi: hi(q), f: f, trail: trail }; }
  /* a jump: you can walk through under it, only the landing hurts. A circle shows where that will be */
  function hop(q, reach, h, ms, f) { var a = at(q), to = clamp(a.x + clamp(pc().x - a.x, -reach, reach), lo(q), hi(q)); ms = (ms || 600) * 1.35; h = Math.max(125, h * 1.1); q.leap = { t: Date.now(), ms: ms, x0: q.a.getX(), dx: to - a.x, h: h, then: f }; circle(q, to, a.y, q.big ? 170 : 76, ms); }
  function high(q) { if (q.push) return 99; if (!q.leap) return 0; var k = clamp((Date.now() - q.leap.t) / q.leap.ms, 0, 1); return q.leap.h * 4 * k * (1 - k); }
  function aim(q, look, v, off, o) { var a = at(q), p = pc(), y = a.y - (q.big ? 110 : 36), an = Math.atan2(p.y - 32 - y, p.x - a.x) + (off || 0); v *= .82; return shot(q, a.x, y, Math.cos(an) * v, Math.sin(an) * v, look, o); }
  function lob(q, look, dx, o) { var a = at(q), p = pc(), T = between(.95, 1.2), y = a.y - (q.big ? 120 : 44), tx = p.x + dx; circle(q, tx, p.y, 64, T * 1000); return shot(q, a.x, y, (tx - a.x) / T, (p.y - 14 - y - 450 * T * T) / T, look, Object.assign({ g: 900, r: 13, floor: p.y, spin: 7 }, o)); }
  /* up in a high arc and straight down on the mark: harmless until it falls, so the space between two of them is free all the way down */
  function mortar(q, look, tx, o) { var a = at(q), p = pc(), T = 1.35, y = a.y - (q.big ? 120 : 44), g = 1500; circle(q, tx, p.y, 64, T * 1000); return shot(q, a.x, y, 0, (p.y - 14 - y - g / 2 * T * T) / T, look, Object.assign({ g: g, r: 13, floor: p.y, spin: 7, arc: { x: a.x, dx: tx - a.x, ms: T * 620 } }, o)); }
  function circle(q, x, y, w, ms) { if (!floorAt(x, y)) return; area(q, x, y, w, 20, { warn: ms, len: 1, soft: true }); }
  function rise(q, look, x, ms, o) { var p = pc(); if (x !== null && !floorAt(x, o && o.y || p.y)) return; return area(q, x === null ? p.x : x, p.y, 62, 84, Object.assign({ warn: ms || 720, look: look }, o)); }  /* something comes out of the ground */
  function fall(q, look, x, o) { var p = pc(); if (!floorAt(x, p.y)) return; circle(q, x, p.y, 56, 800); return shot(q, x, p.y - 430, 0, 620, look, Object.assign({ wait: Date.now() + 250, floor: p.y, r: 14 }, o)); }
  function roll(q, look, d, o) { return shot(q, at(q).x + d * 26, footY(q.node) - 18, d * 245, 0, look, Object.assign({ r: 16, life: 2100, solid: true, ground: q.node, k: 2 }, o)); }  /* along the ground: jump over it */
  function ring(q, look, n, v, o) { v *= .82; var a = at(q), s = Math.random() * 6; for (var i = 0; i < n; i++) shot(q, a.x, a.y - (q.big ? 90 : 36), Math.cos(s + i / n * 6.283) * v, Math.sin(s + i / n * 6.283) * v, look, o); }
  /* red marks are where it hits, green ones where it doesn't: every place above the ground, until the jump and its dust are over */
  function safeSpots(q, wait) { var ok = reachable(), y = footY(q.node), now = Date.now(); if (!R.green || R.green.until < now) R.green = { t: now }; R.green.q = q; R.green.cut = q.cut | 0; R.green.until = now + wait + 1080 + 900; R.green.at = nodes().filter(function (n) { return ok[n[0]] && n[0] !== q.node && y - footY(n[0]) > 45; }).map(function (n) { return { n: n[0], a: num(G.NodeX[n[0]]), b: num(G.NodeLength[n[0]]), y: footY(n[0]), near: y - footY(n[0]) < 165 && (G.NodeNeighbors[q.node] || []).some(function (k) { return (k | 0) === n[0]; }) }; }); }  /* near: one low step up, quick enough to get there once he starts */
  var greens = {};
  function green(c, k) { if (!greens[k]) { var o = cv(c.width, c.height), g = o.getContext("2d"), im = c.getContext("2d").getImageData(0, 0, c.width, c.height), d = im.data; for (var i = 0; i < d.length; i += 4) { var v = Math.max(d[i], d[i + 1], d[i + 2]), low = Math.min(d[i], d[i + 1], d[i + 2]); d[i] = Math.round(low + (v - low) * .25); d[i + 1] = v; d[i + 2] = Math.round(low + (v - low) * .3); } g.putImageData(im, 0, 0); greens[k] = o; } return greens[k]; }
  function paintGreen(g, now) {
    var z = R.green; if (!z || !z.at || now > z.until || R.state !== "fight" || !alive(z.q) || (z.q.cut | 0) !== z.cut) return; var on = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0, p = pc(), F = piece("199:3", 0, 7), ring = green(F[4], "ring"), arrow = green(art("PortalArrow5"), "arrow"), fade = clamp(Math.min((now - z.t) / 180, (z.until - now) / 300), 0, 1);
    z.at.forEach(function (s) { var w = Math.min(54, s.b - s.a), k = w / ring.width, up = Math.abs(Math.sin(now / 160)) * 6, mid = (s.a + s.b) / 2; g.globalAlpha = fade * (.75 + .25 * Math.sin(now / 130)); g.drawImage(ring, Math.round(mid - w / 2), Math.round(s.y + 2 - ring.height * k / 2), Math.round(w), ring.height * k); g.globalAlpha = 1; if (s.near && (s.n !== on || Math.abs(p.y - s.y) > 30)) stamp(g, arrow, mid, s.y - 24 - up, 1, { turn: Math.PI, a: fade }); });
  }
  function times(q, n, gap, f) { for (var i = 0; i < n; i++) (function (k) { delay(q, k * gap, function () { f(k); }); })(i); }
  /* ---------- for the elites ---------- */
  var ELITE = { frogBIG: 1, poopBig: 1, pincermin: 1, cactus: 1, mamoth: 1, iceknight: 1 };
  function charge(q, far, ms, f) { q.lane = far; tell(q, ms, f); q.lane = 0; }  /* a warning that shows which way it will run */
  function needles(q, n, v, from, k, look) { var a = at(q); for (var i = 0; i < n; i++) { var w = (i + (k % 2) * .5) / n * 6.283; shot(q, a.x + Math.cos(w) * from, a.y - 36 + Math.sin(w) * from, Math.cos(w) * v, Math.sin(w) * v, look || MINE, { r: 9, life: 3200 }); } }
  function lobTo(q, look, x, T, o) { var a = at(q), p = pc(), y = a.y - 44; return shot(q, a.x, y, (x - a.x) / T, (p.y - 14 - y - 450 * T * T) / T, look, Object.assign({ g: 900, r: 8, floor: p.y, spin: 5 }, o)); }
  function stink(q, ms) { q.mark = Date.now() + ms; q.still = Date.now() + ms + 1500; q.a.setXVelocity(0); [-1, 0, 1].forEach(function (k) { if (floorAt(at(q).x + k * 92, at(q).y)) area(q, at(q).x + k * 92, at(q).y, 96, 78, { warn: ms, len: 1000, look: CLOUD, loop: true }); }); delay(q, ms, function () { S.startShakingScreen(.006, .15); }); }
  function dive(q, n, ms, w, look) {  /* into the ground, and up again under your feet */
    tell(q, 450, function () { q.hideUntil = Date.now() + n * (ms + 350) + 500; q.still = q.hideUntil; q.a.fadeTo(0, .25); q.hidden = true; play(look, 0, 9, at(q).x, at(q).y + 3, 2.4, { foot: true, ms: 45 }); times(q, n, ms + 350, function (k) { var x = clamp(pc().x, lo(q) + 20, hi(q) - 20); area(q, x, at(q).y, w, 96, { warn: ms, look: look, k: 2.6, then: function () { boomQuake(); q.a.setX(q.a.getX() + x - at(q).x); if (k === n - 1) { surface(q); hopUp(q); } } }); }); });
  }
  function surface(q) { q.a.fadeTo(1, .12); q.hidden = false; q.hideUntil = 0; q.still = Date.now() + 1100; }
  function hopUp(q) { q.push = { x0: q.a.getXCenter(), dx: 0, drop: 0, h: 62, t: Date.now(), ms: 420 }; }
  function grand(q) {  /* an elite makes an entrance: it falls out of the sky */
    var now = Date.now(); q.elite = true; if (R.wave) { var id_ = idOf(q); G.MonsterHP[id_] = q.full = Math.max(1, Math.round(q.full * .55)); q.m._MonsterHPtot = q.full; } q.turn = Math.floor(Math.random() * 4); q.push = { x0: q.a.getXCenter(), dx: 0, drop: 330, h: 0, t: now, ms: 620 }; q.a.setY(q.y0 - 330); q.still = now + 2200; q.next = now + 3200; circle(q, at(q).x, at(q).y, 90, 620); delay(q, 620, function () { boomQuake(); [-30, 30].forEach(function (x) { play("199:9", 0, 9, at(q).x + x, at(q).y + 3, 1.6, { foot: true, ms: 45, flip: x > 0 }); }); banner = { text: title(q.key), sub: R.wave ? "Once more, and alone!" : "Hit it when it gets tired!", t: Date.now() }; });
  }
  function plateOf(g, q, now) {  /* name, health and a glow */
    var a = at(q), k = clamp(health(q) / Math.max(1, num(q.full)), 0, 1), w = 116, x = Math.round(a.x - w / 2), y = Math.round(a.y + 9), c = q.mad ? "#ff8a3d" : "#e5484d"; if (q.hidden) return; q.seen = q.seen === undefined ? k : q.seen + (k - q.seen) * .12; g.fillStyle = "#17131f"; g.fillRect(x - 2, y - 2, w + 4, 11); g.fillStyle = "#3a2530"; g.fillRect(x, y, w, 7); g.fillStyle = "#ffe9c9"; g.fillRect(x, y, Math.round(w * q.seen), 7); g.fillStyle = c; g.fillRect(x, y, Math.round(w * k), 7); g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x, y, Math.round(w * k), 2); word(g, title(q.key), a.x, y + 25, 16, q.mad ? "#ffb14a" : "#ffe9a8");
  }
  function boomQuake() { S.startShakingScreen(.012, .25); }

  var ROCK = "199:1", FIREBALL = "199:2", DUST = "199:9", FLAME = "199:10", MINE = "199:12", FROST = "199:13", ICE = "199:14", ICICLE = "199:15", BOULDER = "199:16", SABRE = "199:17", CLOUD = "479:6", STAR = "8:1", SPORE = "8:2", SHARD = "8:30", GEYSER = "479:2", EYE = "479:5", TWISTER = "8:31", DARKORB = "8:16", GHOSTSKULL = "8:22", NUT = "8:33", STONE = "479:0", STARS = "479:4", WAVES = "8:25", EXPLODE = "263:Nuke", COLD = "8:24";
  /* every mob has a way of its own: [seconds between attacks, what it does] */
  var WAYS = {
    /* Blunder Hills */
    mushG: [4, function (q) { tell(q, 550, function () { hop(q, 150, 70, 520, function () { var a = at(q); area(q, a.x, a.y, 110, 44, { warn: 350, len: 1500, look: CLOUD, loop: true }); }); }); }],  /* lands and leaves a cloud */
    frogG: [3.4, function (q) { tell(q, 500, function () { hop(q, 210, 130, 560, function () { delay(q, 220, function () { hop(q, 210, 130, 560); }); }); }); }],  /* two leaps in a row */
    beanG: [4, function (q) { tell(q, 650, function () { dash(q, 430, 520, function () { delay(q, 250, function () { dash(q, 430, 620); }); }); }); }],  /* runs past you and comes back */
    slimeG: [3.6, function (q) { tell(q, 550, function () { hop(q, 170, 150, 680, function () { [-1, 1].forEach(function (d) { shot(q, at(q).x, at(q).y - 20, d * 210, -330, SPORE, { g: 900, floor: at(q).y, r: 10 }); }); }); }); }],  /* splashes to both sides */
    carrotO: [3.4, function (q) { tell(q, 600, function () { aim(q, dropOf("carrotO"), 340, 0, { spin: 9 }); }); }],  /* one straight carrot */
    goblinG: [3.6, function (q) { tell(q, 550, function () { aim(q, STAR, 400, 0, { back: 750, r: 12, life: 1900 }); }); }],  /* a throwing star that comes back */
    acorn: [4.2, function (q) { tell(q, 500, function () { var x = pc().x; times(q, 3, 260, function (k) { fall(q, dropOf("acorn"), x + (k - 1) * 90, { land: 30 }); }); }); }],  /* acorns from above, one after the other */
    plank: [4.2, function (q) { tell(q, 600, function () { var d = side(q), x = at(q).x; times(q, 5, 150, function (k) { rise(q, ROCK, x + d * (70 + k * 74), 420, { y: at(q).y }); }); }); }],  /* stakes run through the ground towards you */
    poopSmall: [3.6, function (q) { tell(q, 600, function () { lob(q, dropOf("poopBig"), 0); }); }],
    /* elites: one of each comes with its friends, the other one alone. Four moves each, and a rest after every one. What hits right next to them warns for longer */
    frogBIG: [4.2, [
      function (q) { tell(q, 900, function () { hop(q, 290, 200, 880, function () { boomQuake(); if (q.mad) [-1, 1].forEach(function (d) { roll(q, DUST, d, { vx: d * 190 }); }); }); }); },  /* one big jump */
      function (q) { tell(q, 800, function () { var x = pc().x; (q.mad ? [-85, 85] : [0]).forEach(function (o) { mortar(q, SPORE, x + o, { k: 3, r: 10 }); delay(q, 1330, function () { if (floorAt(x + o, pc().y)) area(q, x + o, at(q).y, 96, 40, { warn: 260, len: 1500, look: CLOUD, loop: true, k: 2 }); }); }); }); },  /* spits a puddle */
      function (q) { tell(q, 700, function () { (function small(n) { hop(q, 140, 90, 560, function () { puff(at(q).x - 20, at(q).y - 8); puff(at(q).x + 20, at(q).y - 8); if (n) delay(q, 480, function () { small(n - 1); }); }); })(q.mad ? 2 : 1); }); },  /* hops after you */
      function (q) { tell(q, 900, function () { times(q, q.mad ? 3 : 2, 900, function () { [-1, 1].forEach(function (d) { roll(q, WAVES, d, { k: 1.7, life: 1900, vx: d * 190 }); }); }); }); }]],  /* croaks: jump over every wave */
    poopBig: [4.2, [
      function (q) { tell(q, 850, function () { var x = pc().x, n = q.mad ? 4 : 3; times(q, n, 200, function (k) { mortar(q, dropOf("poopBig"), x + (k - (n - 1) / 2) * 160, { k: 2.6 }); }); }); },  /* a salvo with wide gaps */
      function (q) { charge(q, 340, 950, function () { dash(q, 360, 850, null, function (x) { area(q, x, at(q).y, 40, 30, { warn: 420, len: 700, look: CLOUD, loop: true }); }); }); },  /* runs and leaves a bad smell */
      function (q) { stink(q, q.mad ? 1500 : 1900); },  /* get away from him */
      function (q) { tell(q, 700, function () { times(q, q.mad ? 5 : 3, 650, function () { fall(q, dropOf("poopBig"), pc().x, { k: 2.4, spin: 4 }); }); }); }]],  /* it comes from above: keep walking */
    /* YumYum Desert */
    jarSand: [3.8, function (q) { tell(q, 600, function () { roll(q, DUST, side(q)); }); }],  /* a wave of sand */
    mimicA: [3.6, function (q) { q.a.setXVelocity(0); q.still = Date.now() + 1300; delay(q, 700, function () { tell(q, 420, function () { dash(q, 640, 650); }); }); }],  /* sits still, then bites very fast */
    crabcake: [3.8, function (q) { tell(q, 600, function () { [-120, 0, 120].forEach(function (x) { lob(q, dropOf("crabcake"), x, { land: 34 }); }); }); }],
    coconut: [4.6, function (q) { tell(q, 650, function () { times(q, 3, 150, function () { aim(q, NUT, 390, between(-.05, .05), { r: 9 }); }); }); }],  /* a burst of coconuts */
    sandcastle: [3.8, function (q) { tell(q, 450, function () { times(q, 3, 420, function () { rise(q, ROCK, null, 640); }); }); }],  /* follows you with towers */
    potato: [4, function (q) { tell(q, 600, function () { hop(q, 240, 160, 700, function () { boomQuake(); [-85, 85].forEach(function (x) { rise(q, ROCK, at(q).x + x, 260, { y: at(q).y }); }); }); }); }],
    steak: [3.8, function (q) { tell(q, 650, function () { dash(q, 500, 800, null, function (x) { area(q, x, at(q).y, 40, 60, { warn: 1, len: 1500, look: FLAME, loop: true }); }); }); }],  /* leaves the floor burning */
    moonman: [3.6, function (q) { tell(q, 600, function () { aim(q, STARS, 220, 0, { home: 1.6, life: 3600, r: 12 }); }); }],  /* stars that follow you */
    sandgiant: [4.4, function (q) { tell(q, 750, function () { hop(q, 200, 150, 760, function () { boomQuake(); times(q, 4, 160, function (k) { fall(q, STONE, pc().x + between(-200, 200), { spin: 5 }); }); }); }); }],  /* rocks come down */
    pincermin: [4, [
      function (q) { charge(q, 230, 800, function () { times(q, q.mad ? 3 : 2, 1050, function () { dash(q, 560, 420); }); }); },  /* stab, stab */
      function (q) { tell(q, 800, function () { times(q, q.mad ? 2 : 1, 900, function () { aim(q, SABRE, 320, 0, { back: 950, spin: 12, r: 15, life: 2600 }); }); }); },  /* a thrown blade that comes back */
      function (q) { dive(q, 1, 1500, 100, DUST); },  /* digs itself in and comes up where you were */
      function (q) { var p = pc(), y = p.y; [-1, 1].forEach(function (d) { area(q, p.x + d * 190, y, 300, 20, { warn: 1500, len: 1, soft: true, lane: -d }); }); q.still = Date.now() + 2200; q.mark = Date.now() + 1500; delay(q, 1500, function () { (q.mad ? [-1, 1] : [at(q).x < p.x ? -1 : 1]).forEach(function (d) { shot(q, p.x + d * 350, y - 20, -d * 215, 0, SABRE, { spin: 12, r: 13, life: 2900, k: 1.7 }); }); }); }]],  /* a blade along the ground: jump */
    cactus: [4.2, [
      function (q) { tell(q, 850, function () { times(q, q.mad ? 2 : 1, 1100, function (k) { needles(q, 8, 120, 74, k); }); }); },  /* the needles start outside: right next to it nothing can hit you */
      function (q) { tell(q, 850, function () { [-.5, 0, .5].forEach(function (a) { aim(q, MINE, 230, a, { r: 8 }); }); if (q.mad) delay(q, 1100, function () { [-.25, .25].forEach(function (a) { aim(q, MINE, 230, a, { r: 8 }); }); }); }); },  /* three needles: one step to the side is enough */
      function (q) { tell(q, 800, function () { (q.mad ? [-110, 110] : [0]).forEach(function (o) { var x = pc().x + o, y = pc().y; lobTo(q, MINE, x, 1.3, { k: 2.6 }); delay(q, 2200, function () { burstSmall(x, y - 14); [-1, -.45, .45, 1].forEach(function (v) { shot(q, x, y - 20, v * 150, -130, MINE, { r: 8, life: 900 }); }); }); area(q, x, y, 70, 20, { warn: 2200, len: 1, soft: true }); }); }); },  /* a ball that bursts a moment after it lands */
      function (q) { tell(q, 1000, function () { var x = at(q).x; [-1, 1].forEach(function (d) { times(q, q.mad ? 5 : 3, 240, function (k) { rise(q, ROCK, x + d * (110 + k * 88), 820, { y: at(q).y }); }); }); }); }]],  /* spikes run away from it: stay close */
    /* Frostbite Tundra */
    sheep: [3.6, function (q) { tell(q, 600, function () { dash(q, 560, 500, function () { dash(q, 560, 500, function () { dash(q, 560, 500); }); }); }); }],  /* back and forth */
    flake: [3.4, function (q) { tell(q, 600, function () { [-.32, 0, .32].forEach(function (a) { aim(q, SHARD, 300, a, { r: 10 }); }); }); }],
    stache: [3.4, function (q) { tell(q, 450, function () { hop(q, 160, 90, 380, function () { hop(q, 160, 90, 380, function () { hop(q, 220, 170, 620); }); }); }); }],  /* hop, hop, big hop */
    bloque: [3.8, function (q) { tell(q, 550, function () { var x = pc().x; [0, -90, 90, -180, 180].forEach(function (d, i) { delay(q, i * 110, function () { rise(q, ICE, x + d, 620); }); }); }); }],  /* spreads out from where you stood */
    snowball: [3.4, function (q) { tell(q, 600, function () { roll(q, "item:SnowB5", side(q), { spin: 8, k: 2.4, r: 24, vx: side(q) * 380 }); }); }],
    penguin: [3.4, function (q) { tell(q, 550, function () { dash(q, 700, 900, null, function (x) { area(q, x, at(q).y, 46, 26, { warn: 1, len: 700, look: FROST }); }); }); }],  /* a long slide */
    thermostat: [3.6, function (q) { var hot = (q.n = (q.n || 0) + 1) % 2; tell(q, 600, function () { if (hot) times(q, 2, 260, function () { aim(q, FIREBALL, 230, 0, { home: 1.3, life: 3200, r: 14, k: 1.4 }); }); else rise(q, ICE, null, 560); }); }],  /* hot, then cold */
    glass: [3.6, function (q) { tell(q, 550, function () { hop(q, 200, 140, 640, function () { [-150, -50, 50, 150].forEach(function (v) { shot(q, at(q).x, at(q).y - 20, v, -430, SHARD, { g: 900, floor: at(q).y, r: 9 }); }); }); }); }],
    snakeB: [3.8, function (q) { tell(q, 600, function () { times(q, 4, 170, function (k) { lob(q, COLD, (k - 1.5) * 110, { k: 1.6 }); }); }); }],
    speaker: [3.8, function (q) { tell(q, 650, function () { times(q, 3, 330, function () { [-1, 1].forEach(function (d) { roll(q, WAVES, d, { k: 1.6, life: 1500 }); }); }); }); }],  /* three beats */
    mamoth: [4.2, [
      function (q) { tell(q, 900, function () { hop(q, 260, 170, 850, function () { boomQuake(); if (q.mad) [-1, 1].forEach(function (d) { roll(q, FROST, d, { vx: d * 180 }); }); }); }); },
      function (q) { charge(q, 560, 1150, function () { dash(q, 450, 1250, function () { boomQuake(); times(q, q.mad ? 3 : 2, 420, function () { fall(q, ICICLE, pc().x); }); }); }); },  /* runs until it hits the end */
      function (q) { tell(q, 850, function () { times(q, q.mad ? 2 : 1, 1500, function () { var d = side(q); roll(q, "item:SnowB5", d, { spin: 7, k: 2.8, r: 22, vx: d * 215, life: 3400 }); }); }); },  /* a big snowball: jump */
      function (q) { var d = side(q), x = at(q).x, y = at(q).y; q.still = Date.now() + 2600; area(q, x + d * 220, y, 270, 20, { warn: 1500, len: 1, soft: true }); tell(q, 1200, function () { times(q, 4, 110, function (k) { if (floorAt(x + d * (100 + k * 72), y)) area(q, x + d * (100 + k * 72), y, 76, 54, { warn: 60, len: 600, look: FROST }); }); }); }]],  /* icy breath to one side: go behind it */
    iceknight: [4, [
      function (q) { tell(q, 800, function () { var x = at(q).x, d = side(q); times(q, q.mad ? 6 : 4, 200, function (k) { rise(q, ICE, x + d * (84 + k * 78), 700, { y: at(q).y }); }); }); },  /* ice runs to one side */
      function (q) { charge(q, 300, 850, function () { dash(q, 560, 540, function () { if (q.mad) aim(q, COLD, 280, 0, { spin: 12, r: 14 }); }); }); },
      function (q) { tell(q, 800, function () { hop(q, 240, 190, 800, function () { boomQuake(); var x = at(q).x; (q.mad ? [-120, 120] : []).forEach(function (o) { rise(q, ICE, x + o, 800, { y: at(q).y }); }); }); }); },  /* one leap */
      function (q) { tell(q, 850, function () { times(q, q.mad ? 2 : 1, 1100, function (k) { needles(q, 7, 130, 74, k, SHARD); }); }); }]],  /* a ring with wide gaps. Close to him you are safe */
    /* bosses: a round of moves, faster and meaner below half health */
    frogGR: [4.2, [  /* slow and heavy. Whoever stands on a tree is safe from his jump: they light up green */
      function (q) { safeSpots(q, 875); tell(q, 700, function () { (function jump(n) { safeSpots(q, 0); hop(q, 420, 220, 800, function () { boomQuake(); [-1, 1].forEach(function (d) { roll(q, DUST, d, { k: 2.4 }); }); if (n) { safeSpots(q, 750); delay(q, 750, function () { jump(n - 1); }); } }); })(q.mad ? 2 : 0); }); },
      function (q) { tell(q, 700, function () { times(q, q.mad ? 9 : 6, 230, function () { lob(q, BOULDER, between(-240, 240), { k: 1.4, r: 20 }); }); }); },
      function (q) { tell(q, 700, function () { [-1, 0, 1].forEach(function (i) { var x = clamp(pc().x + i * 210, lo(q), hi(q)); area(q, x, at(q).y, 150, 50, { warn: 1250, len: 2600, look: CLOUD, loop: true, k: 2.4 }); }); }); },
      function (q) { froges(q, q.mad ? 5 : 3); }]],
    snakeZ: [2.5, [
      function (q) { tell(q, 450, function () { var p = pc(), off = between(-50, 50); [0, 1].slice(0, q.mad ? 2 : 1).forEach(function (r) { delay(q, r * 900, function () { for (var i = -4; i < 5; i++) if (floorAt(p.x + off + r * 82 + i * 165, p.y)) area(q, p.x + off + r * 82 + i * 165, p.y, 74, 190, { warn: 950, len: 620, look: GEYSER, k: 2.6 }); }); }); }); },
      function (q) { tell(q, 600, function () { times(q, q.mad ? 5 : 3, 330, function () { aim(q, EYE, 230, between(-.5, .5), { home: 1.6, life: 3800, r: 15, k: 1.8 }); }); }); },
      function (q) { q.still = Date.now() + 3600; q.a.fadeTo(0, .35); q.hidden = true; times(q, q.mad ? 3 : 2, 1050, function () { var x = clamp(pc().x, lo(q) + 40, hi(q) - 40); area(q, x, footY(q.node), 170, 130, { warn: 850, look: DUST, k: 3.4, then: function () { boomQuake(); q.a.setX(q.a.getX() + x - at(q).x); } }); }); delay(q, q.mad ? 3300 : 2250, function () { q.a.fadeTo(1, .2); q.hidden = false; q.still = Date.now() + 700; }); },
      function (q) { tell(q, 700, function () { var d = side(q); times(q, q.mad ? 3 : 2, 900, function () { roll(q, TWISTER, d, { k: 2.2, r: 26, vx: d * 230, life: 4200 }); }); }); },
      function (q) { call(q, "jarSand", 2); }]],
    iceBossZ: [2.4, [
      function (q) { tell(q, 500, function () { times(q, q.mad ? 16 : 11, 180, function (k) { fall(q, ICICLE, k % 3 ? pc().x + between(-380, 380) : pc().x); }); }); },
      function (q) { tell(q, 650, function () { var x = at(q).x; [-1, 1].forEach(function (d) { times(q, 10, 95, function (k) { rise(q, ICE, x + d * (90 + k * 76), 420, { y: at(q).y }); }); }); }); },
      function (q) { tell(q, 700, function () { times(q, q.mad ? 3 : 1, 420, function () { ring(q, SHARD, 16, 215, { r: 11 }); }); }); },
      function (q) { var d = side(q); tell(q, 1000, function () { times(q, 9, 80, function (k) { if (floorAt(at(q).x + d * (120 + k * 66), at(q).y)) area(q, at(q).x + d * (120 + k * 66), at(q).y, 70, 50, { warn: 60, len: 700, look: FROST }); }); }); area(q, at(q).x + d * 390, at(q).y, 620, 20, { warn: 1000, len: 1, soft: true }); },
      function (q) { call(q, "flake", 2); }]]
  };
  function call(q, pet, n) { var live = 0; Object.keys(R.mobs).forEach(function (i) { if (alive(R.mobs[i])) live++; }); if (live > 3) { q.next = Date.now() + 200; return; } tell(q, 500, function () { for (var i = 0; i < n; i++) spawn(pet, true); }); }

  /* Froge, IdleOn's critter frog: they hop around, hurt when they touch you and die from one hit. Only there to be in the way */
  function froges(q, n) { var live = 0; each(function (z) { if (z.toy) live++; }); if (live > 3) { q.next = Date.now() + 200; return; } tell(q, 500, function () { for (var i = 0; i < n; i++) { spawn("frogG", true); var z = R.mobs[R.count]; if (!z) continue; z.toy = 1; z.next = 9e15; G.MonsterHP[idOf(z)] = 1; z.m._MonsterHPtot = 1; z.a.disableActorDrawing(); } }); }
  function paintFroge(g, q, now) { var F = piece("357:Critter1", 0, 10), v = q.a.getXVelocity(), up = q.push ? q.y0 - q.a.getY() : 0; if (Math.abs(v) > .5) q.fd = v < 0 ? -1 : 1; stamp(g, F[Math.abs(v) > .5 ? 5 + Math.floor(now / 90) % 6 : Math.floor(now / 160) % 5], at(q).x, at(q).y + 3 - up, 1.5, { flip: q.fd < 0, foot: true }); }

  /* a mob that was left far behind comes after you */
  function fetch_(q, p) {
    var n = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0, a = num(G.NodeX[n]) + 24, b = num(G.NodeLength[n]) - 44; q.lost = Date.now(); if (b - a < 90) return; var x = clamp(p.x + (Math.random() < .5 ? -1 : 1) * between(210, 330), a, b); if (Math.abs(x - p.x) < 90) x = p.x - a > b - p.x ? a : b; if (Math.abs(x - p.x) < 60) return;
    puff(at(q).x, at(q).y - 24); q.y0 += footY(n) - footY(q.node); q.node = n; q.m._MonsterNODE = n; q.a.setX(q.a.getX() + x - q.a.getXCenter()); q.a.setY(q.y0); q.next = Date.now() + 1200; puff(x, footY(n) - 24);
  }
  /* getting onto a platform makes room: a landing throws everything near you back, and at the end of a rope you shove them off */
  var ROOM = 250, REACH = 230;
  function arrive_(now, p) {
    var P = player().behaviors.getBehavior("ActorEvents_20"), u = user(), n = P._PlayerNode | 0, how = num(G.PlayerMoveMaps[0].h[u]), to = num(G.PlayerMoveMaps[2].h[u]) | 0, w = R.way_ = R.way_ || { n: n, how: how, y: p.y, at: {} };
    if (n !== w.n) { if ((w.how === 3 || w.how === 4) && wide(n)) room_(n, w.how === 4, now, p, w); w.n = n; }
    else if (how === 4 && to !== n && wide(to) && Math.abs(p.y - footY(to)) < 48) room_(to, true, now, p, w);  /* just before you get off the rope */
    w.how = how;
  }
  function wide(n) { return num(G.NodeLength[n]) - num(G.NodeX[n]) > 40; }
  function room_(n, rope, now, p, w) {
    if (now - num(w.at[n]) < 5000 || now - num(w.any) < 900) return; var hit = 0, y = footY(n); each(function (q) { if (!q.big && Math.abs(footY(q.node) - y) < 24 && Math.abs(at(q).x - p.x) < REACH) { shove(q, p.x, now); hit++; } }); if (!hit) return;
    w.at[n] = w.any = now; touched = Math.max(touched, now - 1700); if (rope) return; play("199:9", 0, 9, p.x - 34, y + 3, 1.5, { foot: true, ms: 45 }); play("199:9", 0, 9, p.x + 34, y + 3, 1.5, { foot: true, ms: 45 }); S.startShakingScreen(.006, .15);
  }
  /* many maps have leftover platforms far below the picture. Nobody can get there, so nothing may ever land on them */
  function real(n) { if (!R.real || R.real.room !== R.room || Date.now() - R.real.t > 1500) { var ok = reachable(); if (!ok[n] && R.real && R.real.room === R.room) Object.keys(R.real.ok).forEach(function (k) { ok[k] = 1; }); R.real = { room: R.room, t: Date.now(), ok: ok }; } return !!R.real.ok[n]; }
  function rescue(q) {  /* whatever put it there: back to the widest place near you */
    var p = pc(), l = nodes().filter(function (n) { return real(n[0]) && n[1] > 120; }).sort(function (a, b) { return Math.abs(footY(a[0]) - p.y) - Math.abs(footY(b[0]) - p.y); }), n = l[0] && l[0][0]; if (n === undefined) return; var a = num(G.NodeX[n]) + 24, b = num(G.NodeLength[n]) - 44, x = clamp(p.x + (p.x - a > b - p.x ? -1 : 1) * 190, a, b);
    q.cut = (q.cut | 0) + 1; q.run = q.leap = q.push = null; q.mark = 0; q.y0 += footY(n) - footY(q.node); q.node = n; q.m._MonsterNODE = n; q.a.setX(q.a.getX() + x - q.a.getXCenter()); q.a.setY(q.y0); q.lost = q.apart = Date.now(); q.still = Date.now() + 500; q.next = Date.now() + 1800; puff(x, footY(n) - 24);
  }
  function below(n, x, d) {  /* the next platform under this one, on that side */
    var best = null, y = footY(n), edge = d < 0 ? num(G.NodeX[n]) - 45 : num(G.NodeLength[n]) + 45, i, k, gx, l; l = num(G.NodeX.length) || 30; for (i = 0; i < l; i++) { if (i === n || !wide(i) || !real(i) || footY(i) < y + 24) continue; for (k = 0; k < 3; k++) { gx = edge + d * k * 60; if (Math.abs(gx - x) < 110 || gx < num(G.NodeX[i]) + 24 || gx > num(G.NodeLength[i]) - 30) continue; if (!best || footY(i) < footY(best.n)) best = { n: i, x: gx }; break; } } return best;
  }
  function shove(q, x, now) {  /* away from you; over your head to the other side if there is no space behind it */
    var m = q.a.getXCenter(), d = m < x ? -1 : 1, a = lo(q), b = hi(q), space = d < 0 ? x - a : b - x, other = d < 0 ? b - x : x - a, over = space < 130 && other > space; if (over) d = -d; var goal = clamp(x + d * Math.max(ROOM, Math.abs(m - x) + 130), a, b), drop = 0, down = Math.abs(goal - x) < 130 ? below(q.node, x, d) || below(q.node, x, -d) : null;
    if (down) { goal = down.x; drop = footY(down.n) - footY(q.node); if (q.leap) { q.a.setY(q.y0); q.leap = null; } q.y0 += drop; q.node = down.n; q.m._MonsterNODE = down.n; q.lost = q.apart = now; }  /* no space at all: off the platform with it */
    if (q.leap) q.a.setY(q.y0 - drop); q.cut = (q.cut | 0) + 1; q.run = q.leap = null; q.mark = 0; R.acts = R.acts.filter(function (z) { return z.q !== q || now - z.t >= z.warn; }); q.push = { x0: m, dx: goal - m, drop: drop, h: over || drop ? 95 : 34, t: now, ms: drop ? 620 : over ? 520 : 380 }; q.still = Math.max(q.still || 0, now + 1100); q.next = Math.max(q.next, now + 1500); puff(m, at(q).y - 20);
  }
  function director() {
    var now = Date.now(), p = pc(), left = 0, dt = clamp((now - (R.last || now)) / 1000, 0, .05); R.last = now; arrive_(now, p);
    Object.keys(R.mobs).forEach(function (id) {
      var q = R.mobs[id]; if (!alive(q)) { if (!q.dead) { q.dead = true; R.kills++; if (!q.toy) { gainXp(q); perkKill(); leech(q); fell(q); } if (q.a.fadeTo && q.hidden) q.a.fadeTo(1, .1); if (q.toy) puff(at(q).x, at(q).y - 14); } return; } if (q.toy) { if (R.boss && !alive(R.boss)) { puff(at(q).x, at(q).y - 14); q.dead = true; hush(q.a, q.m); return; } q.a.disableActorDrawing(); } else left++; if (!q.toy && !q.push && !real(q.node)) rescue(q);
      if (q.run) { if (now > q.run.end || q.a.getXCenter() < q.run.lo && q.run.d < 0 || q.a.getXCenter() > q.run.hi && q.run.d > 0) { var rf = q.run.f; q.run = null; q.a.setXVelocity(0); q.still = now + 350; if (rf) rf(); } else { if (q.run.trail && now > (q.run.tt || 0)) { q.run.tt = now + 110; q.run.trail(at(q).x); } q.a.setX(q.a.getX() + q.run.d * q.run.v * dt); q.a.setXVelocity(q.run.d * .01); face(q, q.run.d); if (Math.abs(q.a.getXCenter() - p.x) < 34 && Math.abs(footY(q.node) - p.y) < 40) hurt(power(q)); } }
      if (q.leap) { var k = (now - q.leap.t) / q.leap.ms; if (k >= 1) { q.a.setX(q.leap.x0 + q.leap.dx); q.a.setY(q.y0); var f = q.leap.then; q.leap = null; q.still = now + 350; if (f) f(); } else { q.a.setX(q.leap.x0 + q.leap.dx * k); q.a.setY(q.y0 - q.leap.h * 4 * k * (1 - k)); face(q, q.leap.dx < 0 ? -1 : 1); if (k > .55 && high(q) < (q.big ? 60 : 36) && Math.abs(q.a.getXCenter() - p.x) < (q.big ? 80 : 32) && Math.abs(footY(q.node) - p.y) < 40) hurt(power(q)); } }
      if (q.push) { var z = (now - q.push.t) / q.push.ms, ez = 1 - (1 - Math.min(1, z)) * (1 - Math.min(1, z)); q.a.setX(q.a.getX() + q.push.x0 + q.push.dx * ez - q.a.getXCenter()); q.a.setXVelocity(0); if (z >= 1) { q.a.setY(q.y0); q.push = null; } else { q.a.setY(q.y0 - q.push.drop * (1 - z * z) - q.push.h * 4 * z * (1 - z)); return; } }
      if (q.elite) {  /* out of breath after every attack: that is the moment to hit it */
        if (q.mark > now || q.run || q.leap || q.push || q.hidden || R.shots.some(function (s) { return s.q === q; }) || R.acts.some(function (a) { return a.q === q && now - a.t < a.warn; })) q.busy = now; if (q.acted && now - num(q.busy) > 650) { q.acted = 0; q.tired = now + 2100; q.still = Math.max(q.still || 0, q.tired); q.next = Math.max(q.next, q.tired + 1100); } }
      if (q.hideUntil && now > q.hideUntil) surface(q); if (q.elite && !q.leap && !q.push && Math.abs(q.a.getY() - q.y0) > 4) q.a.setY(q.y0);
      if (q.stun > now && !q.leap) { q.a.setXVelocity(0); return; }
      if (!q.toy && !q.run && !q.leap && !(q.mark > now)) { var lost = Math.abs(q.a.getXCenter() - p.x) > 560 || Math.abs(footY(q.node) - p.y) > 230; if (left > 2 || q.node === (player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0) || !q.apart) q.apart = now; else if (now - q.apart > 14000 && !q.big) { q.apart = now; fetch_(q, p); }  /* the last ones do not hide on another platform forever */
        if (!lost) q.lost = now; else if (now - (q.lost || now) > (left > 2 ? 9000 : 4500)) fetch_(q, p); }
      if (now < q.still && !q.run && !q.leap) q.a.setXVelocity(0); if (q.big && !q.leap && !q.run && now > q.still) { var d = p.x - at(q).x; if (Math.abs(d) > 130 && same(q)) { q.a.setXVelocity(d < 0 ? -5 : 5); face(q, d); } else q.a.setXVelocity(0); }
      if (q.elite && !q.mad && health(q) < q.full / 2) { q.mad = true; banner = { text: title(q.key) + " is angry!", sub: "", t: now }; S.startShakingScreen(.01, .35); q.next = Math.max(q.next, now + 900); }
      if (q.big && !q.mad && health(q) < q.max / 2) { q.mad = true; banner = { text: title(q.key) + " is angry!", sub: "", t: now }; S.startShakingScreen(.015, .5); }
      if (now > q.next && now > R.safe && Math.abs(at(q).x - p.x) < 620 && !q.run && !q.leap) {
        var w = WAYS[q.key] || WAYS.beanG, gap = w[0] * 1000 * between(1, 1.5) * R.f.gap, act = w[1]; if (act.length && typeof act !== "function") { q.turn = ((q.turn === undefined ? -1 : q.turn) + 1) % act.length; act = act[q.turn]; if (q.mad) gap *= q.key === "frogGR" ? .85 : q.elite ? .92 : .72; }
        var busy = 0; Object.keys(R.mobs).forEach(function (i) { if (R.mobs[i].mark > now) busy++; }); if (!q.big && (busy >= 2 + R.world || Math.abs(footY(q.node) - p.y) > 260)) { q.next = now + 600; return; }
        q.next = now + gap; if (q.elite) { q.acted = now; q.busy = now; q.tired = 0; } else if (R.kind === "tough" && Object.keys(R.mobs).some(function (i) { return R.mobs[i].elite && alive(R.mobs[i]); })) q.next += gap * .8; try { act(q); } catch (e) { fail(e); }
      }
    });
    R.left = left;
    R.acts = R.acts.filter(function (a) { var e = now - a.t; if (!a.soft && !alive(a.q)) return false; if (e < a.warn) return true; if (!a.did) { a.did = true; if (a.then) a.then(); } if (!a.soft && e < a.warn + (a.loop ? a.len - 260 : Math.max(200, a.len * .62)) && Math.abs(p.x - a.x) < a.w / 2 + 3 && p.y > a.y - a.h && p.y - 50 < a.y + 2) hurt(a.dmg); return e < a.warn + a.len; });
    R.shots = R.shots.filter(function (s) {
      if (now < s.wait) return true; if (now - s.t > s.life) return false; if (s.back && now - s.t > s.back) { var m = at(s.q), bd = Math.hypot(m.x - s.x, m.y - 36 - s.y) || 1; if (bd < 24 || !alive(s.q)) return false; s.vx = (m.x - s.x) / bd * 430; s.vy = (m.y - 36 - s.y) / bd * 430; } s.vy += s.g * dt; if (s.home) { var d = Math.hypot(p.x - s.x, p.y - 32 - s.y) || 1; s.vx += ((p.x - s.x) / d * 240 - s.vx) * s.home * dt; s.vy += ((p.y - 32 - s.y) / d * 240 - s.vy) * s.home * dt; } if (s.arc) s.x = s.arc.x + s.arc.dx * Math.sin(Math.min(1, (now - s.t) / s.arc.ms) * 1.5708); s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.ground !== undefined && (s.x < num(G.NodeX[s.ground]) || s.x > num(G.NodeLength[s.ground]))) return false; if (!s.land && !(s.arc && now - s.t < s.arc.ms) && Math.abs(p.x - s.x) < 13 + s.r && Math.abs(p.y - 30 - s.y) < 24 + s.r) { hurt(s.dmg); if (!s.solid) { hitAt(s, s.x, s.y); return false; } } if (s.floor !== undefined && s.y > s.floor - 4 && s.vy > 0) { hitAt(s, s.x, s.floor - 12); if (s.land && Math.abs(p.x - s.x) < s.land && Math.abs(p.y - s.floor) < 26) hurt(s.dmg); return false; }  /* land: only the mark on the ground hurts, not the way there */ return true;
    });
    if (R.state === "fight" && R.waves && now > R.coming + 900 && !left) { if (R.wave < R.waves.length - 1) nextWave(); else cleared(); }
  }
  function face(q, d) { try { var k = num(q.m._SizeMulti) || 1; q.a.growTo((d < 0 ? -1 : 1) * k, k, .01); } catch (e) { /* stays as it is */ } }

  /* ================= painting: warnings, shots and words, on a sheet of their own above the map ================= */
  var air = { bmp: null, cv: null }, puffs = [], banner = null, FONT = "'IR',sans-serif";
  function puff(x, y) { if (puffs.length < 30) puffs.push({ x: x, y: y, t: Date.now() }); }
  function word(g, s, x, y, size, c, al) { g.font = size + "px " + FONT; g.textAlign = al || "center"; g.lineJoin = "round"; g.lineWidth = Math.max(4, size / 5); g.strokeStyle = "#17131f"; g.strokeText(s, x, y); g.fillStyle = c; g.fillText(s, x, y); }
  function pose(k, t, loop) { var a = fx(k), n = Math.floor(t / a.ms); return a.f[loop ? n % a.f.length : Math.min(a.f.length - 1, n)]; }
  function stamp(g, c, x, y, k, o) { if (!c) return; o = o || {}; g.save(); g.translate(Math.round(x), Math.round(y)); if (o.flip) g.scale(-1, 1); if (o.turn) g.rotate(o.turn); g.globalAlpha = o.a === undefined ? 1 : o.a; g.drawImage(c, Math.round(-c.width * k / 2), Math.round(o.foot ? -c.height * k : -c.height * k / 2), c.width * k, c.height * k); g.restore(); }
  /* where it will hit: IdleOn's own red mark, as wide as the hit is going to be. It grows into a ring until it happens */
  function zone(g, a, k, now) {
    var w = a.w, i; if (a.lane) { var c = art("PortalArrow5"), n = Math.max(1, Math.floor(w / 40)), go_ = now / 90 % n; for (i = 0; i < n; i++) stamp(g, c, a.x + a.lane * ((i + .5) * w / n - w / 2), a.y - 12, 1, { turn: a.lane * 1.571, a: clamp(1 - Math.abs(i - go_) * .28, .3, 1) }); return; }
    var F = piece("199:3", 0, 7), f = F[k > .9 ? 5 : Math.floor(k / .9 * 5)], many = a.soft ? Math.max(1, Math.round(w / 100)) : Math.max(1, Math.round(w / 64)), z = w / many / f.width; for (i = 0; i < many; i++) g.drawImage(f, Math.round(a.x - w / 2 + i * w / many), Math.round(a.y + 2 - f.height * z / 2), w / many, f.height * z);
    if (!a.soft && a.h > 60 && Math.floor(now / 130) % 2) stamp(g, fx("199:8").f[0], a.x, a.y - 28, 2);
  }
  function grow_(g, a, e, now) {
    var p = FR[a.look], F = a.loop && p ? piece(a.look, p[0], p[1]) : piece(a.look, 0, 99), n = a.loop ? Math.floor(e / 100) % F.length : Math.min(F.length - 1, Math.floor(e / a.len * F.length)), k = clamp(Math.round(a.w * 1.04 / F[0].width * 2) / 2, 1, 5); stamp(g, F[n], a.x, a.y + 4, k, { foot: true, a: a.loop ? clamp(Math.min(e / 150, (a.len - e) / 260), 0, 1) : clamp((a.len - e) / 90, 0, 1) });
  }
  function paint(g) {
    var now = Date.now(), ox = S.getScreenX(), oy = S.getScreenY(); g.clearRect(0, 0, 960, 540); if (!R) { if (choosing()) menu(g); say(g, now); return; } if (R.ask && R.ask.open) { topBar(g); if (R.book) paintBook(g); else paintCards(g); return; } g.save(); g.beginPath(); g.rect(0, 0, 960, 475); g.clip(); g.translate(-Math.round(ox), -Math.round(oy)); g.imageSmoothingEnabled = false;
    paintGreen(g, now); R.acts.forEach(function (a) { var e = now - a.t; if (e < a.warn) { if (a.warn > 60) zone(g, a, e / a.warn, now); } else if (a.look) grow_(g, a, e - a.warn, now); });
    R.shots.forEach(function (s) {
      if (now < s.wait) return; var F = flying(s.look), t = now - s.t, c = F[Math.floor(t / 80) % F.length], floor_ = s.ground !== undefined, y = floor_ ? s.y + 22 : s.y, fade = clamp((s.life - t) / 220, 0, 1), turn = s.spin ? t / 1000 * s.spin * (s.vx < 0 ? -1 : 1) : /^(8:30|8:20)$/.test(s.look) ? Math.atan2(s.vy, s.vx) - .7 : 0, o = { flip: !s.spin && s.vx < 0 && !turn, turn: turn, foot: floor_ && !s.spin };
      if (floor_ && s.spin) y = s.y + 22 - c.height * s.k / 2; s.tr = s.tr || []; if (!s.tl || now - s.tl > 45) { s.tl = now; s.tr.push([s.x, y]); if (s.tr.length > 3) s.tr.shift(); }
      s.tr.forEach(function (q, i) { o.a = .13 * (i + 1) * fade; stamp(g, c, q[0], q[1], s.k, o); }); o.a = fade; stamp(g, c, s.x, y, s.k * Math.min(1, .5 + t / 160), o); });
    plays = plays.filter(function (q) { var n = Math.floor((now - q.t) / q.ms); if (n < 0) return true; if (n >= q.f.length) return false; if (q.on && alive(q.on)) { q.x = at(q.on).x; q.y = at(q.on).y + 2; } stamp(g, q.f[n], q.x, q.y, q.k, { foot: q.foot, flip: q.flip }); return true; });
    each(function (q) { if (q.elite) { if (!q.hidden) halo(g, at(q).x, at(q).y - tall(q) / 2 - high(q) % 99, tall(q) * .95 + 16, q.mad ? "#ff5a20" : "#b06bff", .3 + .1 * Math.sin(now / 230)); plateOf(g, q, now); } });
    each(function (q) { if (q.toy) paintFroge(g, q, now); if (q.run && now > (q.run.pf || 0)) { q.run.pf = now + 140; puff(at(q).x - q.run.d * 16, at(q).y - 10); } if (q.stun > now || q.tired > now) { var S_ = piece("479:4", 0, 3); stamp(g, S_[Math.floor(now / 110) % 4], at(q).x, at(q).y - (q.big ? 205 : q.elite ? tall(q) + 14 : 58), q.elite ? 1.4 : 1); if (q.tired > now) word(g, "Tired!", at(q).x, at(q).y - tall(q) - 34, 19, "#7dffa0"); } });
    Object.keys(R.mobs).forEach(function (i) { var q = R.mobs[i]; if (alive(q) && q.mark > now && !q.hidden) { var h = q.big ? 215 : Math.max(46, num(G.MonsterDefinitionsGET.h[q.key].h.HeightOfMonster) * 2); stamp(g, fx("199:8").f[0], at(q).x, at(q).y - h - 16 - Math.abs(Math.sin(now / 70)) * 5, 2); } });
    paintLoot(g, now); paintCombos(g, now); paintTalents(g, now); paintMega(g, now); if (R.event) paintEvent(g, now); else if (R.kind === "shop" && R.stall && R.state === "clear") glow(g, R.stall.x, R.stall.y, "#ffcf5c", now, .7); paintDash(g, now);
    gains = gains.filter(function (h) { var e = (now - h.t) / 900, p = pc(); if (e >= 1) return false; g.globalAlpha = Math.min(1, 2 - 2 * e); word(g, h.s || "+" + (h.n < 10 && Math.round(h.n * 10) % 10 ? h.n.toFixed(1) : Math.round(h.n)), p.x + 26, p.y - 62 - 30 * e, 22, h.c || "#6dff94"); g.globalAlpha = 1; return true; });
    puffs = puffs.filter(function (s) { var n = Math.floor((now - s.t) / 60), l = fx("199:4").f; if (n >= l.length) return false; stamp(g, l[n], s.x, s.y, 1.5); return true; }); g.restore();
    var q = R.boss; if (q && (alive(q) || now < R.coming)) { R.show = R.show === undefined ? health(q) : R.show + (health(q) - R.show) * .15; g.fillStyle = "#17131f"; g.fillRect(257, 68, 446, 22); g.fillStyle = "#8d90a0"; g.fillRect(259, 70, 442, 18); g.fillStyle = "#2a2533"; g.fillRect(261, 72, 438, 14); g.fillStyle = q.mad ? "#e0602a" : "#d8404e"; var bw = Math.round(438 * clamp(R.show / q.max, 0, 1)); g.fillRect(261, 72, bw, 14); g.fillStyle = q.mad ? "#ffb14a" : "#ff7a7a"; g.fillRect(261, 72, bw, 6); word(g, title(q.key), 480, 66, 22, "#ffffff"); }
    paintShine(g, now); if (R.state !== "over") topBar(g);
    if (R.state === "over") {
      var e = now - R.over; g.fillStyle = "rgba(12,8,22," + Math.min(.8, e / 900) + ")"; g.fillRect(0, 0, 960, 540); g.imageSmoothingEnabled = false; var L = fx(R.won ? "263:Victory" : "263:Defeat").f, n = Math.min(L.length - 1 - (R.won ? 0 : 5), Math.floor(Math.max(0, e - 500) / 90)); stamp(g, L[n], 480, 200, 3);
      if (e > 1800) { word(g, (R.won ? "All three worlds are beaten! " : "You got to " + WORLDS[R.world].name + ", map " + (R.step + 1) + ". ") + R.kills + " mobs in " + Math.floor((R.over - R.t0) / 60000) + ":" + ("0" + Math.floor((R.over - R.t0) / 1000) % 60).slice(-2) + " minutes.", 480, 300, 26, "#ffffff"); word(g, "+" + num(R.earned) + " Flurbos. You have " + store().flurbo + " to spend on talents.", 480, 366, 22, "#ffe27a"); word(g, "+" + Math.round(num(R.xp)) + " XP. " + R.base.name + " is level " + levelOf(R.base.name) + (R.ups ? ", " + R.ups + (R.ups === 1 ? " level" : " levels") + " more than before!" : "."), 480, 392, 20, "#7dffa0"); if (R.trophy) word(g, "New trophy: " + R.trophy + "!", 480, 428, 28, "#ffd84d"); word(g, "This was run " + num(R.stats && R.stats.runs) + ". Choose your next class in a moment.", 480, 334, 20, "#c3c7d4"); } return; }
    if (R.gym) { paintGym(g, now); return; } say(g, now); if (R.drill) paintDrill(g, now); if (R.book) paintBook(g); else if (R.talk && R.event) paintTalk(g, now); else if (R.route) paintRoute(g); else if (R.wheel) paintWheel(g, now); else if (R.jobAsk && R.choose) paintJobs(g, now); else if ((R.swaps || []).length && now > R.free) paintSwap(g); else { paintTut(g, now); paintButtons(g); }
  }
  function say(g, now) {
    if (banner) { var e = now - banner.t; if (e < 0) e = 0; if (e > 2600) banner = null; else { g.globalAlpha = clamp(Math.min(e / 200, (2600 - e) / 400), 0, 1); word(g, banner.text, 480, 196, 44, "#ffffff"); if (banner.sub) word(g, banner.sub, 480, 228, 22, "#ffe27a"); g.globalAlpha = 1; } }
    if (note) { e = now - note.t; if (e > note.ms) note = null; else if (e > 0) word(g, note.text, 480, R && R.state === "clear" ? 408 : 458, 22, "#ffffff"); }
  }
  /* the character screen shows the three classes; this only adds the headline */
  /* the volume you set in a run is kept for the next one: the game itself only knows the one from the save */
  function volume(scene) {
    if (!safe || !window.__idleonSave.ready()) return; var O = G.OptionsListAccount, s = store(), now = Date.now(); if (!O || O.length < 53) return;
    if (R && R.inside) { if (now - num(volume.t) < 500) return; volume.t = now; var v = [num(O[50]), num(O[51]), num(O[52])]; if (String(v) !== String(s.snd)) { s.snd = v; keep(); } return; }
    if (R || !s.snd || scene !== 10 && scene !== 20) return; for (var i = 0; i < 3; i++) O[50 + i] = s.snd[i]; if (s.snd[0] <= 5 || s.snd[1] <= 5) S.stopSoundOnChannel(0);
  }
  /* a computer without a save starts in the tutorial. LOG IN, up there on the right, leads to the classes */
  function skipTutorial() { if (!safe) return; if (E.isTransitioning && E.isTransitioning()) { skipTutorial.t = 0; return; } if (!skipTutorial.t) skipTutorial.t = Date.now(); if (Date.now() - skipTutorial.t > 400) E.behaviors.behaviors.forEach(function (b) { if (b.script && b.script._loginval === 0) b.script._loginval = 1; }); }
  function choosing() { return !R && safe && E.scene && E.scene.ID === 10; }
  function tidy() {  /* three classes and PLAY: no locked places, no pages, no new characters */
    var s = E.behaviors.behaviors[0] && E.behaviors.behaviors[0].script, I = s && s._PlayerCreationInfo, L = s && s._ImgInstList; if (!I || !L) return;
    I[18] = 1; I[22] = NaN;  /* the account level: fresh characters have none, and PLAY refuses a low one */
    s._ShowPgArrows = 0; [3, 4, 5].forEach(function (i) { if (L[2] && L[2][i]) L[2][i].set_alpha(0); var a = s._Characters && s._Characters[i]; if (a) a.disableActorDrawing(); }); [0, 1].forEach(function (i) { if (L[3] && L[3][i]) L[3][i].set_alpha(0); });
  }
  /* our sheet lies right above the game's own canvas: nothing has to be sent to the graphics card every frame, and words stay sharp on a big screen */
  function onTop() {
    var now = Date.now(); if (air.cv && now - air.t < 300) return; air.t = now; var c = document.querySelector("canvas"), r = c.getBoundingClientRect(), k = Math.min(r.width / 960, r.height / 540), res = clamp(Math.ceil(k * (window.devicePixelRatio || 1) * 2) / 2, 1, 2);
    if (!air.cv) { air.cv = cv(960, 540); air.g = air.cv.getContext("2d"); air.cv.style.cssText = "position:fixed;pointer-events:none;z-index:5"; } var home = document.fullscreenElement && document.fullscreenElement !== c ? document.fullscreenElement : document.body; if (air.cv.parentNode !== home) home.appendChild(air.cv);
    var s = air.cv.style; s.left = r.left + (r.width - 960 * k) / 2 + "px"; s.top = r.top + (r.height - 540 * k) / 2 + "px"; s.width = 960 * k + "px"; s.height = 540 * k + "px"; if (air.res !== res) { air.res = res; air.cv.width = 960 * res; air.cv.height = 540 * res; air.g.setTransform(res, 0, 0, res, 0, 0); }
  }
  function curtain(g) {  /* until everything is in its place, nobody sees the map as IdleOn made it */
    if (!R || R.state === "over") return; var now = Date.now(), e = now - num(R.moved), a = R.state === "travel" ? e > 9000 ? 0 : clamp(e / 220, 0, 1) : clamp(1 - (now - num(R.came) - 240) / 320, 0, 1); if (a <= 0) return; g.save(); g.globalAlpha = a; g.fillStyle = "#0c0a18"; g.fillRect(0, 0, 960, 540);
    if (e > 350 && R.at) { g.globalAlpha = a * clamp((e - 350) / 250, 0, 1); word(g, R.kind === "event" ? "???" : R.kind === "camp" ? "Training" : R.kind === "shop" ? "The shop" : String(G.CustomLists.h.MapDispName[R.at[0]]).replace(/_/g, " "), 480, 262, 40, "#ffffff"); if (!R.drill) word(g, WORLDS[R.world].name + "  " + ((R.kind === "boss" ? ROOMS : R.step) + 1) + "/" + (ROOMS + 1), 480, 294, 20, "#aab8ea"); } g.restore();
  }
  function draw() {
    var need = R || note || banner || puffs.length || choosing(); if (!need) { if (air.cv) air.cv.style.display = "none"; return; }
    var hide = menuOpen() && !(R && /over|travel/.test(R.state)) || E.scene.ID === 10 && !choosing(); if (hide && R && R.cls && Date.now() - page.t < 250 && R.state !== "travel") { onTop(); air.cv.style.display = "block"; air.g.clearRect(0, 0, 960, 540); paintStats(air.g); return; } if (hide) { if (air.cv) air.cv.style.display = "none"; return; } onTop(); air.cv.style.display = "block";
    paint(air.g); curtain(air.g);
  }

  /* ================= hooks into the game ================= */
  var vals = null;
  function wrap() {
    A345._customBlock_Dungon = (function (old) { return function () { if (!R || R.gone) return old.apply(this, arguments); var h = G.DNSM.h; if (!h.dmgCritSpdUVAL) { vals = vals || { dmgCritSpdUVAL: smap({}), blockStackVAL: 0, sneakCRVAL: 0, skillingDmgVAL: 0 }; Object.keys(vals).forEach(function (k) { if (h[k] === undefined) h[k] = vals[k]; }); } return 1.5; }; })(A345._customBlock_Dungon);  /* 1.5: dungeon rules, but none of the real dungeons */
    A345._customBlock_DungeonStat = (function (old) { return function (n) { if (R) A345._customBlock_Dungon(); var v = old.apply(this, arguments); return R && R.cls ? n === "HP" ? Math.max(5, Math.round((1 + tsum("hpp") / 100) * (perkOn("skin2") ? 1.15 : 1) * (perkOn("glassm") ? .9 : 1) * (rel("glass") ? .7 : 1) * (v + R.cls.hp + 5 * R.world + (R.boon ? R.boon.hp : 0) + (rel("grow") ? num(R.grown) : 0) + tsum("hp") + tsum("hp_" + R.base.name) + souls()) * (R.boon ? R.boon.part : 1))) : n === "MP" ? staMax() : n === "CRITCHANCE" ? v + own("LUCK") + (num(G.DungItems.h[45]) > 0 ? 40 : 0) + tsum("crit") : n === "CRITDMG" ? v + tsum("critd") / 100 : n === "DEF" ? v + tsum("block") : n === "DMG" ? v * R.cls.might * talPower() * (R.boon ? R.boon.dmg : 1) * relicDmg() : n === "cash" ? v * (1 + own("CASH") / 100) * (job("coins") ? 1.25 : 1) * (1 + tsum("cash") / 100) * (perkOn("collect") ? 1.25 : 1) : v : v; }; })(A345._customBlock_DungeonStat);
    A345._customBlock_DungeonCalc = (function (old) { return function (n) { return R && n === "TraitBonus" ? 0 : R && n === "NpcShopCost" ? num(arguments[1]) > 2 && num(arguments[1]) < 6 ? relicCost(num(arguments[1])) : Math.round(old.apply(this, arguments) * PRICE[arguments[1]] * [1, 2.6, 4.5][R.world] * (job("plunder") ? .7 : 1) * (1 - Math.min(60, tsum("shop")) / 100)) : old.apply(this, arguments); }; })(A345._customBlock_DungeonCalc);
    A266._customBlock_CardBonusREAL = (function (old) { return function (n) { return R && (n >= 61 && n <= 74 || n === 86) ? 0 : old.apply(this, arguments); }; })(A266._customBlock_CardBonusREAL);
    A266._customBlock_EtcBonuses = (function (old) { return function (n) { return R && num(n) >= 31 && num(n) <= 41 ? 0 : old.apply(this, arguments); }; })(A266._customBlock_EtcBonuses);
    A12._customBlock_TotalStats = (function (old) { return function (n) { if (!R || R.gone || !(n in COUNTED)) return old.apply(this, arguments); return own(n); }; })(A12._customBlock_TotalStats);
    Object.keys(C).forEach(function (k) { var c = C[k]; if (!c || typeof c._customBlock_DialogueETC !== "function") return;  /* nobody tells you to swap players in a run */
      c._customBlock_DialogueETC = (function (old) { return function (n) { return R && n === "Lava_Flame2" ? "" : old.apply(this, arguments); }; })(c._customBlock_DialogueETC); });
    S.switchScene = (function (old) { return function (id) { if (R && !hopping) { if (id === 10) location.reload(); else stay(); return; }
      var cls = E.scene && E.scene.ID === 10 && safe && id === S.getIDForScene(G.CustomLists.h.MapName[num(G.CurrentMap) | 0]) && CLASSES.filter(function (c) { return c.name === user(); })[0]; if (!R && cls) { begin(cls); return; } return old.apply(this, arguments); }; })(S.switchScene);
    A124._customBlock_DealDmgToPlayer = (function (old) { return function (n) {
      if (R && R.cls && mine) { if (guarded()) return ""; var was = num(G.PlayerHP), v_ = old.apply(this, arguments); wounded(was); return v_; } if (!R || R.gone || mine || !(num(n) > 0)) return old.apply(this, arguments);
      var now = Date.now(), p = pc(), rush = R.mobs && Object.keys(R.mobs).some(function (k) { var q = R.mobs[k]; return q && q.a && (q.run || q.leap) && alive(q) && Math.abs(at(q).x - p.x) < 90; });
      var close = Object.keys(R.mobs || {}).map(function (k) { return R.mobs[k]; }).filter(function (q) { return q && q.a && alive(q) && Math.abs(at(q).x - p.x) < 75 && Math.abs(at(q).y - p.y) < 60; }); if (close.length && close.every(function (q) { return high(q) > 36; })) return "";  /* it flies over your head */
      var real = close.filter(function (q) { return !((q.big || q.elite) && !q.run && !q.leap) && high(q) <= 36; }); if (close.length && !real.length) return "";  /* a boss only hurts with what he does, not by standing there */
      if (close.length && real.length < close.length) arguments[0] = Math.min(num(n), Math.max.apply(null, real.map(power)));
      if (R.state !== "fight" || now < R.safe || now - touched < (rush ? 1300 : 2600)) return "";
      if (guarded()) { touched = now; return ""; } var hp = num(G.PlayerHP), r = old.apply(this, arguments); if (num(G.PlayerHP) < hp) { touched = now; wounded(hp); } return r;
    }; })(A124._customBlock_DealDmgToPlayer);
    var ach = owner("_customBlock_Reg_ach_add_status"); if (ach) ach._customBlock_Reg_ach_add_status = (function (old) { return function () { return safe ? "" : old.apply(this, arguments); }; })(ach._customBlock_Reg_ach_add_status);  /* the three fresh characters earn no achievements */
    /* how long a swing takes: the game would add the attack speed of your whole account (meals, chips, bubbles) */
    var pace = owner("_customBlock_ActionWaitTime"); pace._customBlock_ActionWaitTime = (function (old) { return function (n) { var v = old.apply(this, arguments), sp = num(G.EquipmentMap[0] && G.EquipmentMap[0][1] && G.EquipmentMap[0][1].h && G.EquipmentMap[0][1].h.Speed), base = { SPEAR: .95, FISTICUFF: .95, BOW: .8, WAND: 1.36 }[n]; if (!R || !R.cls || base === undefined) return v; return Math.max(.25, (base + (10 - sp - num(G.DummyNumbersStatManager.h.WaitTimeSPD)) / 5) * .62 / (1 + tsum("atk") / 100)); }; })(pace._customBlock_ActionWaitTime);
    /* what is bought in the shop comes on cards, not on the floor */
    var drop = owner("_customBlock_DropSomething"), P = C["scripts.ActorEvents_498"].prototype; drop._customBlock_DropSomething = (function (old) { return function (n) { if (R && !R.gone && (R.shop && /^Dung(Enhancer|RNG)/.test(n) || !/^(Dung(?!eon|Enhancer)|Cash|FoodHealth\dd)/.test(n))) return "";  /* and no statues, potions or gems: they are worth nothing in a run */
      return old.apply(this, arguments); }; })(drop._customBlock_DropSomething);
    P._customEvent_DungeonStuffs2 = (function (old) { return function () { if (R && R.shop && /^fg/.test(this._TRIGGEREDtext)) return; return old.apply(this, arguments); }; })(P._customEvent_DungeonStuffs2);
    var paper = C["com.stencyl.graphics.G"].prototype; paper.drawString = (function (old) { return function (s, x, y) { if (R && this.x === 0 && this.y === 0 && (gone(s, x, y) || statText(String(s), x, y))) return; if (R && R.base && /^歯\d+$/.test(s)) arguments[0] = s = "歯" + levelOf(R.base.name); if (R && R.here && this.x === 0 && this.y === 0 && Math.abs(y - 521) < 2 && x < 400 && /^[\d.,A-Z]+\/[\d.,A-Z]+$/i.test(s)) { arguments[1] = x + (this.font.getTextWidth(s) - this.font.getTextWidth(s = xpText())) / 2 / num(C["com.stencyl.Engine"].SCALE || 1); arguments[0] = s; } return old.apply(this, arguments); }; })(paper.drawString);
    var tal = owner("_customBlock_GetTalentNumber"); tal._customBlock_GetTalentNumber = (function (old) { return function (n, t) { var v = old.apply(this, arguments); return R && R.lv ? grown(num(n), num(t) | 0, v) : v; }; })(tal._customBlock_GetTalentNumber);
    var cast = owner("_customBlock_CastAttackofID1"); cast._customBlock_CastAttackofID1 = castHook(cast._customBlock_CastAttackofID1);
    /* Combustion and Serrated Swipe only work for somebody who is on fire: whoever casts them here is */
    var buff = owner("_customBlock_GetBuffBonuses"); buff._customBlock_GetBuffBonuses = (function (old) { return function (n, m) { if (R && num(n) === 135 && num(m) === 1 && /^(COMBUSTION|SERRATED_SWIPE)$/.test(casting || "")) return 1; return old.apply(this, arguments); }; })(buff._customBlock_GetBuffBonuses);
    /* clicking a mob again and again started a new swing every time: the next one has to wait for its turn */
    var act = owner("_customBlock_ActionBlock"); act._customBlock_ActionBlock = (function (old) { return function (n) { if (R && n === "anyBasicAttack") R.swing = Date.now(); return old.apply(this, arguments); }; })(act._customBlock_ActionBlock);
    Object.keys(C).forEach(function (k) { var p = C[k] && C[k].prototype; if (p && Object.prototype.hasOwnProperty.call(p, "_customEvent_TalkToNPC")) p._customEvent_TalkToNPC = (function (old) { return function () { if (R) return; return old.apply(this, arguments); }; })(p._customEvent_TalkToNPC); });  /* nobody in a map sells you another class */
    wrapImages();
    A124._customBlock_CreateDmgPixel = hitHook(A124._customBlock_CreateDmgPixel); deafPortals(); wrapBars(); safeTravel(); steady();
  }
  function stay() { var a = player(), M = G.PlayerMoveMaps, u = user(); if (!a) return; M[0].h[u] = 0; M[1].h[u] = 0; }
  /* only what was found in this run counts */
  var COUNTED = { STR: 1, AGI: 1, WIS: 1, LUK: 1, Defence: 1, Dung_Power: 1, Weapon_Power: 1, Drop_Rarity: 1 };
  function own(n) {
    var t = 0, key = /Power/.test(n) ? "Weapon_Power" : n; if (n === "Drop_Rarity") return 1 + num(G.DNSM.h.DungeonStats && G.DNSM.h.DungeonStats.h.DropRarity) / 100;
    for (var i = 0; i < 8; i++) { var k = G.EquipmentOrder[0][i], d = G.ItemDefinitionsGET.h[k], m = G.EquipmentMap[0][i]; if (!d || String(k).indexOf("Dung") !== 0 || key === "Weapon_Power" && i !== 1) continue; t += num(d.h[key]) + num(m && m.h && m.h[key]); }
    if (n === "AGI") t += swift(); return n === "Defence" ? t + num(A345._customBlock_DungeonStat("DEF")) : t;
  }

  /* the portals of a map lead nowhere in a run: they are gone, with the little arrows above them, and clicks there do nothing */
  function noPortals() {
    [47, 112].forEach(function (t) { (S.getActorsOfType(S.getActorType(t)) || []).forEach(function (a) { if (a && !a.dead && !a.recycled && (t === 47 || a.getAnimation() === "Silver")) a.disableActorDrawing(); }); }); cleanRoom();
    var B = (S.getActorsOfType(S.getActorType(29)) || [])[0]; B = B && B.behaviors.getBehavior("ActorEvents_29") || {}; (B._ImgInstList || []).forEach(function (l) { (l && l.length !== undefined ? l : []).forEach(function (im) { var q = im && (im.img || im); if (q && q.set_visible) q.set_visible(false); }); });  /* how many kills the door still wants */
  }
  function deafPortals() { Object.keys(C).forEach(function (k) { var p = C[k] && C[k].prototype; if (p && k.indexOf("scripts.") === 0) Object.keys(p).forEach(function (f) { if (/^_event_Portal\d*$/.test(f) && typeof p[f] === "function") p[f] = (function (old) { return function () { if (R && !R.gone) return; return old.apply(this, arguments); }; })(p[f]); }); }); }
  function update() {
    if (!ready) return; tick(); var scene = E.scene && E.scene.ID; volume(scene); if (R && scene !== 10) try { noPortals(); } catch (e) { /* the map is just being changed */ } if (!R) { if (scene === 20) skipTutorial(); if (choosing()) tidy(); draw(); return; }
    if (scene === 10 && R.inside && R.state !== "over") { R = null; location.reload(); return; }
    if (R.state === "travel") { try { hideTop(); } catch (e) {} if (!hopping && player() && !(E.isTransitioning && E.isTransitioning()) && scene === S.getIDForScene(G.CustomLists.h.MapName[R.at[0]]) && G.PixelHelperActor[9] && num(S.getValueForScene(G.SceneEvents_n, "_NumberOfNodes")) >= 0 && Date.now() - R.moved > 1700) arrive(); }
    else if (R.state !== "over") { for (var x = 0; x < G.Exp0.length; x++) G.Exp0[x] = 0;  /* nobody levels up in a run */
      if ((R.kind === "shop" || R.kind === "camp") && (num(G.MenuType) > 6 || num(G.MenuType) < 1 && num(G.MenuType2) !== 0 || num(G.MenuType) === 1 && num(G.MenuType2) !== 0)) { G.MenuType = 0; G.MenuType2 = 0; }  /* the chest, the forge and the rest of a town stay shut: only the shop is open */
      if (R.state === "ready" || R.state === "fight" || R.kind === "event") quiet(); if (!R.sweep || Date.now() - R.sweep > 700) { R.sweep = Date.now(); noGifts(); } if (G.PlayerHP <= 0 && R.cls && Date.now() - R.moved > 3000) { finish(false); } else { if (R.cls && num(G.CharacterClass) !== R.cls.id) G.CharacterClass = R.cls.id; swingTurn(); hideTop(); askTick(); shopTick(); dashTick(); relicTick(); comboTick(); talTick(); tutTick(); director(); } }
    draw();
  }

  function swingTurn() {  /* the next swing comes when it is time, no matter how often you click: neither sooner nor later */
    var A = num(G.ActionTimer), now = Date.now(), s = R.sw = R.sw || { a: 0, t: 0 }; if (R.swing !== s.of) { s.of = R.swing; s.a = 0; } if (A <= 0) return;
    if (R.swing && now - R.swing < swingTime() * 1000 - 30) A = .01; else if (now - s.t < 450 && s.a > 0) A = Math.max(A, s.a + Math.min(.1, (now - s.t) / 1000)); s.a = A; s.t = now; G.ActionTimer = A;
  }
  function swingTime() { return num(owner("_customBlock_ActionWaitTime")._customBlock_ActionWaitTime({ Warrior: "SPEAR", Archer: "BOW", Mage: "WAND" }[R.cls.name])); }
  function ground() { var l = S.getActorsOfType(S.getActorType(67)), a = null; for (var i = 0; l && i < l.length; i++) if (l[i] && !l[i].dead && !l[i].recycled) a = l[i]; return a; }
  function init(a) {
    api = a; C = window.__idleonClasses; E = window.__idleonEngine; if (ready || !C || !E) return; S = C["com.stencyl.behavior.Script"]; G = E.gameAttributes.h; BD = C["openfl.display.BitmapData"]; A124 = C["scripts.ActorEvents_124"]; A345 = C["scripts.ActorEvents_345"]; A266 = C["scripts.ActorEvents_266"]; A12 = C["scripts.ActorEvents_12"];
    var st = document.createElement("style"); st.textContent = "@font-face{font-family:IR;src:url(FONTURL) format('woff2')}"; document.head.appendChild(st); try { document.fonts.load("20px IR"); } catch (e) { /* falls back */ }
    wrap(); listen(); dashKeys(); treeKeys(); ready = true; api.log("roguelike ready");
  }
  IdleonMods.register({ id: "roguelike", onInit: init, onUpdate: function (a) { api = a; if (!ready) init(a); try { update(); } catch (e) { if (Date.now() - (fail.t || 0) > 3000) { fail.t = Date.now(); fail(e); } } } });
  takeOver();
/*TEST*/})();
