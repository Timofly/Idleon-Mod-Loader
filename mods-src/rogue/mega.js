
  /* ================= mega attacks: two combos, so four attacks, become one =================
     of: the numbers of the two combos. c.all: the damage of all four attacks together */
  function cn(n) { return COMBO.map(function (q) { return q.n; }).indexOf(n); }
  function suck(x, y, far, ms) {  /* pulls everything that is not too heavy to one place */
    for (var i = 0; i < ms / 30; i++) later(i * 30, function () { each(function (q) { if (q.big || q.elite || q.toy || q.hidden || q.leap || q.run || q.push || Math.abs(at(q).y - y) > 70 || Math.abs(at(q).x - x) > far || Math.abs(at(q).x - x) < 26) return; var o = q.a.getXCenter(), to = clamp(o + (x < o ? -9 : 9), Math.min(o, lo(q)), Math.max(o, hi(q))); q.a.setX(q.a.getX() + to - o); q.a.setXVelocity(0); }); });
  }
  function huge(t, k, c) { var make = S.createRecycledActor, made = []; S.createRecycledActor = function () { var a = make.apply(this, arguments), l = S.getLastCreatedActor(); if (l) made.push(l); return a; }; try { c.cast(t); } finally { S.createRecycledActor = make; } later(40, function () { made.forEach(function (a) { if (!a.dead && !a.recycled) a.growTo(a.realScaleX * k, a.realScaleY * k, .01); }); }); }
  function targets(c, far, n) { return near(c.x, c.y, far, function (q) { return !q.toy; }).slice(0, n || 99); }
  function flash() { if (shine_) shine_.w = Date.now(); }
  var MEGA = [
    { k: "Warrior", of: ["Whirlwind Strike", "Burning Slashes"], n: "Firestorm", t: "Burning whirlwinds suck all mobs in. Then you slash through the pile, and everything explodes.", go: function (c) {
      suck(c.x, c.y, 460, 1100); [-1, 1].forEach(function (d) { twister(Object.assign({}, c, { d: d, big: 1.35, up: function () { return 0; } }), "fire", c.all * .05, ember); });
      for (var i = 0; i < 9; i++) (function (i) { later(850 + i * 105, function () { var p = pc(), d = i % 2 ? 1 : -1, x = p.x + d * (40 + i * 9); play("576:2", 0, 9, x, p.y - 34, 2.6, { flip: d < 0, ms: 30 }); play("576:3", 0, 6, x + d * 24, p.y, 3, { foot: true, ms: 50 }); S.startShakingScreen(.008, .12); zoneHit(p.x, p.y - 26, 200, c.all * .11, ember); }); })(i);
      later(1950, function () { var p = pc(); flash(); S.startShakingScreen(.03, .6); [0, -150, 150, -290, 290].forEach(function (o, i) { later(i * 50, function () { burst(p.x + o, p.y - 40, 190 - i * 14); }); }); zoneHit(p.x, p.y - 26, 400, c.all * .9, function (q) { if (!alive(q)) heal(maxHP() * .02, true); else ignite(q); }); }); } },
    { k: "Warrior", of: ["Bear Axes", "Dagger Wave"], n: "Bear With Me", t: "A huge bear claw tears over the whole screen. Axes and daggers rain down behind it.", go: function (c) {
      huge("BEAR_SWIPE", 2.6, c); S.startShakingScreen(.025, .5); flash(); targets(c, 620).forEach(function (q, i) { later(160 + i * 35, function () { if (!alive(q)) return; play("8:10", 0, 8, at(q).x, at(q).y - 30, q.big ? 4 : 2.6, { flip: c.d < 0 }); strike(q, c.all * 1.15); }); });
      for (var i = 0; i < 22; i++) (function (i) { later(420 + i * 75, function () { var l = targets(c, 560), q = l.length ? l[i % l.length] : null, x = q && i % 3 ? at(q).x + between(-26, 26) : c.x + between(-430, 430), y = q ? at(q).y : c.y; bolt({ x: x - 40 * c.d, y: y - 330, vx: 70 * c.d, vy: 250, g: 900, pic: [asset(i % 2 ? "AxeToss" : "Swordrang")], k: 1.25, spin: 15, r: 22, life: 1500, pierce: 2, floor: y - 4, dmg: c.all * .25, end: function (x, y) { puff(x, y - 8); } }); }); })(i); } },
    { k: "Archer", of: ["Marked Prey", "Sniper Trap"], n: "Open Season", t: "Every mob gets trapped and marked. Then one giant shot hits them all at once.", go: function (c) {
      var l = targets(c, 660); l.forEach(function (q, i) { later(i * 45, function () { if (!alive(q)) return; play("8:27", 1, 5, at(q).x, at(q).y, q.big ? 4 : 2.2, { foot: true, ms: 90 }); q.free = 0; freeze(q, 3); q.aimed = Date.now() + 1700 - i * 45; }); later(500 + i * 45, function () { if (!alive(q)) return; [-1, 1].forEach(function (s) { play("8:8", 0, 8, at(q).x + s * 62, at(q).y - 48, 2, { flip: s > 0, ms: 55 }); }); strike(q, c.all * .35); }); });
      later(1550, function () { var p = pc(); flash(); S.startShakingScreen(.03, .5); bolt({ x: p.x - c.d * 60, y: p.y - 40, vx: c.d * 1500, vy: 0, pic: [asset("AttackArrow")], left: true, k: 5, r: 1, ghost: true, life: 700, dmg: 0 }); l.forEach(function (q, i) { later(40 + Math.abs(at(q).x - p.x) * .35, function () { if (!alive(q)) return; play("8:26", 5, 12, at(q).x, at(q).y - 30, q.big ? 5 : 3, { ms: 45 }); strike(q, c.all * 1.9); }); }); }); } },
    { k: "Archer", of: ["Whale Fiesta", "Cluster Bomb"], n: "Whale Apocalypse", t: "Whales rain from the sky, and every one bursts into bombs and nachos.", go: function (c) {
      for (var i = 0; i < 13; i++) (function (i) { later(i * 165, function () { var l = targets(c, 560), q = l.length ? l[i % l.length] : null, x = q && i % 4 ? at(q).x + between(-20, 20) : c.x + between(-400, 400), y = q ? at(q).y : c.y; whale(x, y, c.all * .24, function () {
        burst(x, y - 20, 80); zoneHit(x, y - 20, 90, c.all * .12); if (i % 4 === 0) box(x, y, c.all * .03); for (var j = 0; j < 3; j++) bolt({ x: x, y: y - 12, vx: between(-230, 230), vy: between(-400, -260), g: 950, pic: [asset("FireBomb")], k: 1, spin: 8, r: 12, life: 2200, wait2: 180, pierce: 1, floor: y + 10, dmg: 0, end: function (x, y) { play("576:3", 0, 6, x, y + 12, 1.6, { foot: true, ms: 50 }); zoneHit(x, y, 58, c.all * .07); } }); }); }); })(i);
      later(2300, function () { flash(); S.startShakingScreen(.02, .4); }); } },
    { k: "Mage", of: ["Thunder Fireball", "Ice Volcanoes"], n: "Bad Weather", t: "Everything freezes. Volcanoes erupt below it, and lightning shatters the ice.", go: function (c) {
      var l = targets(c, 660); S.startShakingScreen(.008, 1.4); l.forEach(function (q, i) { later(i * 30, function () { if (!alive(q)) return; q.free = 0; freeze(q, 3.4); play("8:30", 6, 13, at(q).x, at(q).y + 4, q.big ? 5 : 2.6, { foot: true, ms: 90 }); });
        later(420 + i * 40, function () { if (!alive(q)) return; bolt({ x: at(q).x, y: at(q).y, vx: 0, vy: 0, pic: i % 2 ? tint(piece("8:29", 0, 11), "ice") : piece("8:29", 0, 11), ms: 110, once: true, foot: true, k: 2.6, r: 1, ghost: true, life: 1400, sit: true, dmg: 0 }); later(420, function () { if (alive(q)) strike(q, c.all * .5); }); });
        later(1500 + i * 55, function () { if (!alive(q)) return; arc(at(q).x + between(-60, 60), at(q).y - 320, at(q).x, at(q).y - 24); zap(q, "8:35"); play("8:30", 6, 13, at(q).x, at(q).y - 20, 2, { ms: 45 }); strike(q, c.all * 1.5); }); }); later(1480, function () { flash(); S.startShakingScreen(.025, .5); }); } },
    { k: "Mage", of: ["Skull Circle", "Thunder Meteors"], n: "Doomsday", t: "One gigantic meteor. Burning skulls keep circling where it lands.", go: function (c) {
      var l = targets(c, 560), best = null, n = -1; l.forEach(function (q) { var k = near(at(q).x, at(q).y, 260).length + (q.big ? 20 : q.elite ? 6 : 0); if (k > n) { n = k; best = q; } }); var x = best ? at(best).x : c.x + c.d * 160, y = best ? at(best).y : c.y;
      later(260, function () { play("576:12", 0, 12, x, y + 10, 7, { foot: true, ms: 95 }); }); later(760, function () { flash(); S.startShakingScreen(.045, .8); [0, -130, 130, -250, 250].forEach(function (o, i) { later(i * 45, function () { burst(x + o, y - 40, 210 - i * 20); }); }); zoneHit(x, y - 24, 440, c.all * 1.2, ignite); for (var i = 0; i < 6; i++) bolt({ x: x, y: y - 50, vx: (i % 2 ? -1 : 1) * (200 + i * 40), vy: -260 - i * 45, g: 700, in: [x - 280, x + 280, y], pic: piece("8:22", 0, 7), ms: 70, k: 2, r: 28, life: 6500, every: 550, dmg: c.all * .045 }); }); } }
  ];
  MEGA.forEach(function (q) { var a = COMBO[cn(q.of[0])], b = COMBO[cn(q.of[1])]; q.mega = true; q.a = a.a; q.b = a.b; q.rest = [b.a, b.b]; q.cd = 32; q.two = [a, b]; });
  var MID = 154, shine_ = null;
  function within(q, k) { return q.b === k || !!q.rest && q.rest.indexOf(k) !== -1; }  /* is this attack a part of it, without a place of its own? */
  function megas() { return Object.keys(R.combos || {}).filter(function (k) { return R.combos[k].q.mega; }).length; }
  /* you have two or three of the four attacks of a mega attack: these are the ones you still need */
  function missing() {
    if (!R || !R.base || levelOf(R.base.name) < 10 || megas() >= (levelOf(R.base.name) >= 45 ? 2 : 1)) return []; var best = [];
    MEGA.forEach(function (q) { if (q.k !== R.base.name) return; var l = [], lost = false; q.two.forEach(function (z) { var done = combo(z.a) && combo(z.a).q === z; [z.a, z.b].forEach(function (k) { if (done) return; if (combo(k) || spent(k)) lost = true; else if (R.attacks.indexOf(k) === -1) l.push(k); }); }); if (!lost && l.length && l.length < 3 && (!best.length || l.length < best.length)) best = l; });
    return best;
  }
  function toMega(l) { var o = levelOf(R.base.name) < 10 || megas() ? [] : l.filter(function (z) { return MEGA.some(function (q) { return q.k === R.base.name && q.two.indexOf(z) !== -1; }); }); return o.length ? o : l; }
  function joined(z) { return !!combo(z.a) && combo(z.a).q === z; }
  function megaReady() {  /* one finished combo, and both attacks of the other one */
    return levelOf(R.base.name) < 10 || megas() >= (levelOf(R.base.name) >= 45 ? 2 : 1) ? [] : MEGA.filter(function (q) { return q.two.some(joined) && q.two.every(function (z) { return joined(z) || [z.a, z.b].every(function (k) { return R.attacks.indexOf(k) !== -1 && !combo(k) && !spent(k); }); }); });
  }
  function megaIcon(q) {
    var id = "M" + q.n; if (split[id]) return split[id]; var l = [q.a, q.b].concat(q.rest).map(function (k) { return asset("UISkillIcon" + talent(k)); }); if (!l.every(Boolean)) return l[0]; var n = l[0].width, h = n / 2, c = cv(n, n), g = c.getContext("2d"); g.drawImage(l[0], 0, 0); l.forEach(function (p, i) { var x = i % 2 * h, y = (i >> 1) * h; g.drawImage(p, x, y, h, h, x, y, h, h); });
    g.fillStyle = "#17131f"; g.fillRect(h - 2, 3, 4, n - 6); g.fillRect(3, h - 2, n - 6, 4); g.fillStyle = "#ffd84d"; g.fillRect(h - 1, 2, 2, n - 4); g.fillRect(2, h - 1, n - 4, 2); g.fillStyle = "#17131f"; g.beginPath(); g.moveTo(h, h - 7); g.lineTo(h + 7, h); g.lineTo(h, h + 7); g.lineTo(h - 7, h); g.fill(); g.fillStyle = "#fff3b0"; g.beginPath(); g.moveTo(h, h - 5); g.lineTo(h + 5, h); g.lineTo(h, h + 5); g.lineTo(h - 5, h); g.fill(); return split[id] = c;
  }
  function megaCard(q) { var id = MID + MEGA.indexOf(q); card(id, q.n.replace(/ /g, "_"), 4, "_", megaIcon(q)); cards[id].text = [["MEGA ATTACK: " + q.of[0] + " + " + q.of[1], "#ff8df0"], [q.t, "#ffffff"], ["All four attacks become this one.", "#c3c9e2"]]; cards[id].mega = q; return id; }
  function fuse(q) {
    R.combos = R.combos || {}; if (!q.two.some(joined)) return; var gone = [q.b].concat(q.rest), lv = Math.max.apply(null, q.two.map(function (z) { return joined(z) ? R.combos[z.a].lv : 0; }));
    delete R.combos[q.rest[0]]; R.combos[q.a] = { q: q, lv: Math.min(3, lv) }; R.attacks = R.attacks.filter(function (k) { return gone.indexOf(k) === -1; });
    gone.forEach(function (k) { var t = String(talent(k)); G.AttackLoadout.forEach(function (l) { for (var i = 0; i < l.length; i++) if (String(l[i]) === t) l[i] = "Null"; }); delete G.AttackCooldowns.h[t]; }); setCosts(); newIcons();
  }
  function takeMega(id) { var q = id >= MID && id < MID + MEGA.length && cards[id] && cards[id].mega; if (!q) return false; fuse(q); note = null; banner = { text: q.n + "!", sub: "Your mega attack is ready", t: Date.now() }; var p = pc(); burst(p.x, p.y - 30, 150); S.startShakingScreen(.02, .5); return true; }
  function megaStart(q) { var now = Date.now(); shine_ = { n: q.n, t: now, w: 0 }; R.safe = Math.max(R.safe, now + 1300); each(function (z) { if (!z.toy) { z.free = 0; freeze(z, z.big ? 1.6 : 1); } }); S.startShakingScreen(.006, .5); }
  function paintMega(g, now) {  /* over the world, under the bars: dark, then its name, then a flash */
    each(function (q) { if (q.aimed > now) { var x = at(q).x, y = at(q).y - (q.big ? 90 : 28), r = (q.big ? 70 : 26) + 12 * Math.sin(now / 90); g.save(); g.strokeStyle = "#ff3a3a"; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r - 8, y); g.lineTo(x - r + 10, y); g.moveTo(x + r - 10, y); g.lineTo(x + r + 8, y); g.moveTo(x, y - r - 8); g.lineTo(x, y - r + 10); g.moveTo(x, y + r - 10); g.lineTo(x, y + r + 8); g.stroke(); g.restore(); } });
  }
  function paintShine(g, now) {
    var s = shine_; if (!s) return; var e = now - s.t, w = now - s.w; if (e > 4000) { shine_ = null; return; } g.save(); if (e < 900) { var a = clamp(Math.min(e / 90, (900 - e) / 250), 0, 1); g.fillStyle = "rgba(10,6,24," + .62 * a + ")"; g.fillRect(0, 0, 960, 474); g.globalAlpha = a; g.fillStyle = "#17131f"; g.fillRect(0, 196, 960, 86); g.fillStyle = "#ffd84d"; g.fillRect(0, 196, 960, 3); g.fillRect(0, 279, 960, 3); for (var i = 0; i < 14; i++) { g.globalAlpha = a * .5; g.fillStyle = i % 2 ? "#ff8df0" : "#ffd84d"; g.fillRect((i * 173 + e * (1.1 + i % 3 * .5)) % 1100 - 120, 204 + i * 5.3, 90, 2); } g.globalAlpha = a; var k = 1 + .7 * Math.pow(1 - clamp(e / 160, 0, 1), 2); g.translate(480, 256); g.scale(k, k); word(g, s.n + "!", 0, 0, 62, "#ffffff"); }
    g.restore(); if (s.w && w < 260) { g.save(); g.globalAlpha = .75 * (1 - w / 260); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 960, 474); g.restore(); }
  }
