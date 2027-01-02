
  /* ================= better classes during a run: after the first boss you pick one, after the second it grows once more ================= */
  function kin() { return R && R.base ? ROLES[R.base.name] : []; }
  function job(k) { return !!(R && R.jobs && R.jobs.some(function (i) { return kin()[i].k === k; })); }
  function nextJobs() { var l = R.jobs || []; return !l.length ? [1, 2] : l.length === 1 ? [l[0] + 2] : []; }
  function takeJob(i) {
    var q = kin()[i], max = maxHP(), got = []; R.jobs.push(i); R.choose = null; R.jobAsk = 0; R.cls = made(R.base, q); R.mine = (R.mine || []).concat(q.firsts); G.CharacterClass = q.id; if (q.k === "souls") R.soulFrom = R.kills; if (q.k === "sight") R.rerolls += 2; G.PlayerHP = Math.max(1, num(G.PlayerHP) + maxHP() - max); R.newJob = Date.now(); R.swaps = [];
    q.firsts.forEach(function (k) { if (R.attacks.indexOf(k) === -1 && !spent(k)) { if (R.attacks.length < 6) { learn(k); got.push(nice(k).replace(/_/g, " ")); } else R.swaps.push(k); return; } bonus(k); });
    note = null; banner = { text: "You are a " + q.name + " now!", sub: q.p[0] + ": " + q.p[1], t: Date.now() }; var p = pc(); burst(p.x, p.y - 30, 110); S.startShakingScreen(.01, .3); R.free = Date.now() + 1400;
  }
  function bonus(k) {  /* you know this one already: it gets better instead */
    var h = k; if (spent(k)) Object.keys(R.combos).forEach(function (a) { if (R.combos[a].q.b === k) h = a; }); if (canGrow(h)) { (R.offers || {})[h] = null; learn(h); } else money(price(80));
  }
  function forget(k) { var t = String(talent(k)); R.attacks = R.attacks.filter(function (a) { return a !== k; }); delete R.lv[k]; delete R.perks[k]; G.SkillLevels[talent(k)] = 0; G.AttackLoadout.forEach(function (l) { for (var i = 0; i < l.length; i++) if (String(l[i]) === t) l[i] = "Null"; }); }
  var JW = 330, JH = 356;
  function jobSpots() { var l = R.choose || [], n = l.length, x = 480 - (n * JW + (n - 1) * 24) / 2; return l.map(function (i, k) { return { i: i, x: x + k * (JW + 24), y: 84, w: JW, h: JH }; }); }
  function paintJobs(g, now) {
    var e = now - R.jobAsk, m = mouse(), two = R.choose.length > 1; g.save(); g.globalAlpha = Math.min(1, e / 200); g.fillStyle = "rgba(12,10,24,.9)"; g.fillRect(0, 0, 960, 474); word(g, two ? "Choose your class" : "Your class grows", 480, 46, 40, "#ffe9a8"); word(g, two ? "You keep everything you have. This also decides what you become after the next boss." : "You keep everything you have.", 480, 70, 18, "#ffffff");
    jobSpots().forEach(function (b, n) {
      var q = kin()[b.i], k = clamp((e - n * 90) / 260, 0, 1), on = k === 1 && inside(m, b), y = b.y + Math.round((1 - k) * (1 - k) * 50) - (on ? 5 : 0), x = b.x, ic = art("ClassIcons" + q.id), u, sub = R.jobs.length ? kin()[R.jobs[0]] : null; g.globalAlpha = k; g.imageSmoothingEnabled = false; if (on) { g.fillStyle = "#ffe27a"; g.fillRect(x - 4, y - 4, b.w + 8, b.h + 8); } plate(g, x, y, b.w, b.h);
      var gl = g.createRadialGradient(x + 62, y + 62, 4, x + 62, y + 62, 70); gl.addColorStop(0, "rgba(255,226,122,.45)"); gl.addColorStop(1, "rgba(255,226,122,0)"); g.fillStyle = gl; g.fillRect(x + 8, y + 8, 124, 124); if (ic) g.drawImage(ic, x + 24, y + 26, ic.width * 2, ic.height * 2); fitWord(g, q.name, x + 124, y + 56, 30, "#ffe27a", b.w - 138, "left"); word(g, "+" + (q.hp - (sub ? sub.hp : 0)) + " max HP", x + 124, y + 82, 19, "#ff8d8d", "left");
      g.fillStyle = "#1c1b30"; g.fillRect(x + 14, y + 112, b.w - 28, 76); word(g, q.p[0], x + 26, y + 134, 20, "#7dffa0", "left"); g.font = "17px " + FONT; wrapText(g, q.p[1], b.w - 54).forEach(function (l, i) { word(g, l, x + 26, y + 155 + i * 18, 17, "#ffffff", "left"); });
      word(g, "You learn", x + 18, y + 212, 17, "#aab8ea", "left"); u = y + 222; q.firsts.forEach(function (f) { var p = art("UISkillIcon" + talent(f)), has_ = R.attacks.indexOf(f) !== -1 || spent(f); if (p) g.drawImage(fitTo(p, 36), x + 18, u); fitWord(g, nice(f).replace(/_/g, " "), x + 62, u + 16, 19, "#ffffff", b.w - 80, "left"); fitWord(g, has_ ? "You know it already, so it gets better" : TELL[f], x + 62, u + 33, 15, has_ ? "#7dffa0" : "#c3c9e2", b.w - 78, "left"); u += 42; });
      if (b.i < 3) { var z = kin()[b.i + 2], zi = art("ClassIcons" + z.id); g.fillStyle = "#4b5a96"; g.fillRect(x + 14, y + b.h - 74, b.w - 28, 2); if (zi) g.drawImage(fitTo(zi, 38), x + 17, y + b.h - 62); word(g, "Later: " + z.name, x + 64, y + b.h - 51, 18, "#ffe9a8", "left"); g.font = "15px " + FONT; wrapText(g, z.p[1], b.w - 80).slice(0, 2).forEach(function (l, i) { word(g, l, x + 64, y + b.h - 33 + i * 16, 15, "#c3c9e2", "left"); }); } });
    g.restore();
  }
  function jobClick(m) { if (Date.now() - R.jobAsk < 500) return; var b = jobSpots().filter(function (b) { return inside(m, b); })[0]; if (b) takeJob(b.i); }
  /* all six places are taken: swap one, or keep them and take the coins */
  function swapSpots() { return R.attacks.map(function (k, i) { return { k: k, x: 200 + (i % 2) * 286, y: 176 + (i >> 1) * 66, w: 274, h: 58 }; }); }
  function keepAt() { return { x: 360, y: 384, w: 240, h: 44 }; }
  function paintSwap(g) {
    var k = R.swaps[0], m = mouse(), p = art("UISkillIcon" + talent(k)); g.save(); g.fillStyle = "rgba(12,10,24,.9)"; g.fillRect(0, 0, 960, 474); word(g, "No room for a new attack", 480, 48, 36, "#ffe9a8"); g.imageSmoothingEnabled = false; plate(g, 250, 66, 460, 66); if (p) g.drawImage(fitTo(p, 46), 262, 76); word(g, nice(k).replace(/_/g, " "), 322, 96, 22, "#ffe27a", "left"); fitWord(g, TELL[k], 322, 117, 16, "#ffffff", 374, "left"); word(g, "Which one should it replace? Its upgrades are gone then.", 480, 158, 18, "#ffffff");
    swapSpots().forEach(function (b) { var on = inside(m, b), q = combo(b.k), ic = q ? bothIcon(q.q) : art("UISkillIcon" + talent(b.k)); if (on) { g.fillStyle = "#ff8d8d"; g.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); } plate(g, b.x, b.y, b.w, b.h); if (ic) g.drawImage(fitTo(ic, 40), b.x + 9, b.y + 9); fitWord(g, q ? q.q.n : nice(b.k).replace(/_/g, " "), b.x + 58, b.y + 26, 19, "#ffffff", b.w - 70, "left"); for (var i = 0; i < stars(b.k) - 1; i++) star(g, b.x + 64 + i * 15, b.y + 41, 6, q ? "#ff9a3d" : "#ffe27a"); });
    var b = keepAt(), on = inside(m, b); if (!btnPics.keep) btnPics.keep = button(b.w, b.h, "Keep mine, take $" + price(80), null); g.drawImage(btnPics.keep, b.x, b.y - (on ? 3 : 0)); g.restore();
  }
  function swapClick(m) { var k = R.swaps[0], b = swapSpots().filter(function (b) { return inside(m, b); })[0]; if (b) { var c = combo(b.k); if (c) { var q = c.q.b; delete R.combos[b.k]; forget(q); } forget(b.k); learn(k); } else if (inside(m, keepAt())) money(price(80)); else return; btnPics.keep = null; R.swaps.shift(); R.free = Date.now(); }

  /* ================= talents: what Flurbos buy. They stay for good ================= */
  var BRANCH = [["Chaos", "#ff8a5c"], ["Discoveries", "#7dd3ff"], ["Moves", "#8fe36b"], ["Survival", "#ff8fb1"]];
  /* column, row, [price of every level], picture, name, what it does. Small ones are round */
  var TAL = {
    horde: [0, 0, [15], "CompassUpg53", "Horde Maps", "Some maps turn into hordes: twice the mobs, twice the cash."], dmg: [0, 1, [10, 18, 28], "CompassUpg16", "Sharper", "+2% damage"], gold: [0, 2, [35], "CompassUpg31", "Golden Mobs", "Now and then a golden mob shows up. It bursts into coins."], bomb: [0, 3, [60], "CompassUpg27", "Bomb Mobs", "Some mobs glow red. Kill one, and it blows up everything around it."], ramp: [0, 4, [90], "CompassUpg20", "Rampage", "Every 30th kill sends out a shockwave that hits every mob on the screen."],
    faces: [1, 0, [15], "CompassUpg59", "New Faces", "Two new characters show up in event rooms."], roll: [1, 1, [25], "CompassUpg44", "Fresh Cards", "One more card reroll in every world."], loot: [1, 2, [35], "CompassUpg7", "Lucky Finds", "Mobs drop enhancers twice as often."], wheel: [1, 3, [60], "Wheel", "Golden Wheel", "Sometimes a golden wheel shows up instead of the normal one. Every color on it wins something."], grand: [1, 4, [90], "CompassUpg46", "Grand Prize", "After every boss, one of the cards is always Legendary."],
    speed: [2, 0, [10, 18, 28], "CompassUpg35", "Faster", "+3% movement speed"], fire: [2, 1, [30], "CompassUpg34", "Hot Feet", "Your dash leaves fire behind. Mobs that touch it get burned."], sta: [2, 2, [12, 20, 30], "CompassUpg39", "More Breath", "Stamina comes back 10% faster"], pet: [2, 3, [60], "pet", "Good Boy", "A corgi runs with you. It puffs itself up and jumps on mobs."], dash: [2, 4, [90], "CompassUpg37", "One More Dash", "50% more stamina. That is enough for a third dash in a row."],
    hp: [3, 0, [10, 18, 28], "CompassUpg28", "Healthier", "+2 max HP"], bank: [3, 1, [25], "CompassUpg108", "Savings", "You start every run with $60."], heart: [3, 2, [35], "Heart_x1", "Heart Drops", "Mobs sometimes drop a heart. It heals 10% of your HP."], early: [3, 3, [50], "CompassUpg10", "Early Bird", "The cards after your first map are Rare or better."], chance: [3, 4, [90], "CompassUpg52", "Second Chance", "Once in every run you get up again with 30% HP instead of dying."],
    head: [-1, 5, [150], "CompassUpg36", "Head Start", "Start a run with one of your better classes. The first boss then gives you the last one."]
  };
  var tree = 0, TX0 = [124, 348, 572, 796], ZIG = [0, -44, 14, -36, 20];
  function has_t(k) { if (R && R.drill && R.base) return gymTal(k); var t = store().tal; return t ? num(t[k]) : 0; }
  function talAt(k) { var q = TAL[k]; return k === "head" ? { x: 460, y: 74 } : { x: TX0[q[0]] + ZIG[q[1]] * (q[0] > 1 ? -1 : 1), y: 366 - q[1] * 66 }; }
  function under(k) { var q = TAL[k]; return Object.keys(TAL).filter(function (z) { return q[0] >= 0 && TAL[z][0] === q[0] && TAL[z][1] === q[1] - 1; })[0]; }
  function talOpen(k) { if (k === "head") return has_t("grand") > 0 && has_t("dash") > 0; var u = under(k); return !u || has_t(u) > 0; }
  function talCost(k) { return TAL[k][2][has_t(k)]; }
  function canTal(k) { return has_t(k) < TAL[k][2].length && talOpen(k) && store().flurbo >= talCost(k); }
  function anyTal() { return Object.keys(TAL).some(canTal); }
  function talPic(k) { var n = TAL[k][3]; return n === "pet" ? sitting() : art(n); }
  function grey(p) { if (!p) return p; var id = "grey" + (p.tid2 || (p.tid2 = ++grey.n)); if (kept[id]) return kept[id]; var c = cv(p.width, p.height), g = c.getContext("2d"); g.filter = "grayscale(1) brightness(.55)"; g.drawImage(p, 0, 0); return (kept[id] = c); } grey.n = 0;
  function overTal(m) { return Object.keys(TAL).filter(function (k) { var a = talAt(k); return Math.abs(m.x - a.x) < 29 && Math.abs(m.y - a.y) < 29; })[0]; }
  function closeTal() { return { x: 908, y: 12, w: 40, h: 40 }; }
  function paintTree(g, now) {
    var m = mouse(), s = store(), bg = art("CompassBG"), e = Math.min(1, (now - tree) / 220), on = overTal(m), i, x; g.save(); g.globalAlpha = e; g.imageSmoothingEnabled = true; g.fillStyle = "#0c0a18"; g.fillRect(0, 0, 960, 540); if (bg) g.drawImage(bg, 12, 40, bg.width - 24, bg.height - 54, 0, 0, 960, 540); g.fillStyle = "rgba(24,20,48,.62)"; g.fillRect(0, 0, 960, 540); g.imageSmoothingEnabled = false;
    for (i = 0; i < 40; i++) { g.globalAlpha = e * (.25 + .25 * Math.sin(now / 700 + i * 1.7)); g.fillStyle = i % 5 ? "#8089ad" : "#ffe27a"; g.fillRect((i * 211 + 37) % 952, (i * 97 + 23) % 440, 2, 2); } g.globalAlpha = e;
    function line(a, b, c, lit) { g.lineCap = "square"; [["#17131f", 10], [lit ? c : "#34344f", 5]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); }); if (lit) { var k = now / 1300 % 1; g.fillStyle = "#ffffff"; g.globalAlpha = e * Math.sin(k * Math.PI); g.fillRect(a.x + (b.x - a.x) * k - 2, a.y + (b.y - a.y) * k - 2, 4, 4); g.globalAlpha = e; } }
    var root = { x: 460, y: 424 }; BRANCH.forEach(function (b, n) { var f = Object.keys(TAL).filter(function (k) { return TAL[k][0] === n && TAL[k][1] === 0; })[0], t = Object.keys(TAL).filter(function (k) { return TAL[k][0] === n && TAL[k][1] === 4; })[0]; var fa = talAt(f), co = { x: fa.x, y: root.y }; line(root, co, b[1], has_t(f) > 0); line(co, fa, b[1], has_t(f) > 0); if (n === 1 || n === 2) line(talAt(t), talAt("head"), "#ffe27a", has_t("head") > 0); });
    Object.keys(TAL).forEach(function (k) { var u = under(k); if (u) line(talAt(u), talAt(k), BRANCH[TAL[k][0]][1], has_t(k) > 0); }); var fl = art("DungCredits2_x1"); g.drawImage(fitTo(art("CompassSq"), 56), root.x - 28, root.y - 28); if (fl) g.drawImage(fitTo(fl, 38), root.x - 19, root.y - 19);
    BRANCH.forEach(function (b, n) { x = TX0[n]; word(g, b[0], x + (n < 2 ? -72 : 72), 372, 20, b[1]); });
    Object.keys(TAL).forEach(function (k) {
      var q = TAL[k], a = talAt(k), lv = has_t(k), max = q[2].length, full = lv >= max, open = talOpen(k), can = canTal(k), big = max === 1, over = on === k, p = talPic(k), z = big ? 56 : 46, fr = art(big ? full ? "CompassSqMax" : "CompassSq" : "CompassCir"), c = q[0] < 0 ? "#ffe27a" : BRANCH[q[0]][1], in_ = Math.round(z * (big ? .72 : .66));
      if (can) { var r = z / 2 + 5 + Math.sin(now / 260) * 2; g.globalAlpha = e * .5; g.fillStyle = c; if (big) g.fillRect(a.x - r, a.y - r, r * 2, r * 2); else { g.beginPath(); g.arc(a.x, a.y, r, 0, 7); g.fill(); } g.globalAlpha = e; } if (fr) g.drawImage(fr, a.x - z / 2, a.y - z / 2, z, z); g.globalAlpha = e * (lv || open ? 1 : .5); if (p) g.drawImage(fitTo(lv || open ? p : grey(p), in_), a.x - in_ / 2, a.y - in_ / 2); g.globalAlpha = e;
      if (talBuy.k === k && now - talBuy.t < 500) { var w = (now - talBuy.t) / 500; g.globalAlpha = e * (1 - w); g.strokeStyle = "#ffffff"; g.lineWidth = 4; g.beginPath(); g.arc(a.x, a.y, z / 2 + w * 46, 0, 7); g.stroke(); g.globalAlpha = e; }
      if (!big) for (i = 0; i < max; i++) { g.fillStyle = "#17131f"; g.fillRect(a.x - max * 6 + i * 12, a.y + z / 2 - 4, 11, 9); g.fillStyle = i < lv ? c : "#4a4a68"; g.fillRect(a.x - max * 6 + i * 12 + 2, a.y + z / 2 - 2, 7, 5); }
      if (over) { var sl = art(big ? "CompassSqSel" : "CompassCirSel"); if (sl) g.drawImage(sl, a.x - z / 2, a.y - z / 2, z, z); } });
    word(g, "Talents", 20, 42, 38, "#ffe9a8", "left"); word(g, "They stay for every run.", 22, 64, 17, "#aab8ea", "left"); flurbos(g, s.flurbo, 22, 96); var cx = art("DungRNGclose"); if (cx) g.drawImage(cx, 912, 14);
    plate(g, 12, 462, 936, 70); if (on) { var q = TAL[on], lv = has_t(on), full = lv >= q[2].length, c = q[0] < 0 ? "#ffe27a" : BRANCH[q[0]][1]; word(g, q[4], 30, 490, 25, c, "left"); fitWord(g, q[5] + (q[2].length > 1 ? " per level. You have " + lv + " of " + q[2].length + "." : ""), 30, 516, 18, "#ffffff", 640, "left");
      if (full) word(g, "Done!", 926, 503, 24, "#7dffa0", "right"); else if (!talOpen(on)) fitWord(g, on === "head" ? "First: " + ["grand", "dash"].filter(function (k) { return !has_t(k); }).map(function (k) { return TAL[k][4]; }).join(" and ") : "First: " + TAL[under(on)][4], 926, 503, 19, "#ff9d8a", 240, "right"); else { var can = s.flurbo >= talCost(on); word(g, can ? "Click to buy" : "You need " + (talCost(on) - s.flurbo) + " more", 926, 519, 16, can ? "#7dffa0" : "#ff9d8a", "right"); flurbos(g, talCost(on), 860, 496); } }
    else { word(g, "Point at a talent to see what it does.", 480, 494, 20, "#ffffff"); word(g, "Every map you beat gives Flurbos, even in a run you lose.", 480, 516, 17, "#aab8ea"); } g.restore();
  }
  function talBuy(k) { var s = store(); if (!canTal(k)) return; s.flurbo -= talCost(k); s.tal = s.tal || {}; s.tal[k] = has_t(k) + 1; talBuy.k = k; talBuy.t = Date.now(); keep(); }
  function treeClick(m) { if (inside(m, closeTal())) { tree = 0; treeClick.t = Date.now(); return; } var k = overTal(m); if (k) talBuy(k); }

  /* ---------- what talents and classes do in a run ---------- */
  var coins_ = [], trail = [];
  function rolls() { return 1 + has_t("roll") + (job("sight") ? 2 : 0); }
  function swift() { var now = Date.now(); if (!R.adr) return 3 * has_t("speed"); R.adr = R.adr.filter(function (t) { return now - t < 4000; }); return 3 * has_t("speed") + Math.min(30, 5 * R.adr.length); }
  function souls() { return job("souls") ? Math.floor((R.kills - num(R.soulFrom)) / 20) : 0; }
  function special(q) {  /* a mob comes: is it something special? */
    if (q.big || ELITE[q.key] || R.tut || R.kind !== "map" && R.kind !== "tough") return; var r = Math.random(); if (has_t("gold") && r < .035) q.gold = true; else if (has_t("bomb") && r > .92) q.bomb = true;
  }
  function spray(x, y, n) { for (var i = 0; i < n && coins_.length < 90; i++) coins_.push({ x: x, y: y - 20, vx: (Math.random() - .5) * 260, vy: -160 - Math.random() * 190, t: Date.now(), g: y }); }
  function gone_(q, x, y) {  /* a mob is dead */
    if (job("rush")) { R.adr = R.adr || []; R.adr.push(Date.now()); } if (q.gold) { var n = price(30); money(n); spray(x, y, 16); gains.push({ s: "+$" + n, c: "#ffe27a", t: Date.now() }); }
    if (q.bomb) later(120, function () { burst(x, y - 24, 130); S.startShakingScreen(.008, .2); each(function (z) { if (z !== q && !z.toy && Math.hypot(at(z).x - x, at(z).y - y) < 140) tap(z, 2.5); }); });
    if (has_t("heart") && Math.random() < .035 * (1 + luck() / 100)) loot.push({ x: x, y: y, c: 9, t: Date.now(), room: R.room });
    if (job("souls") && (R.kills - num(R.soulFrom)) % 20 === 0) { G.PlayerHP = num(G.PlayerHP) + 1; gains.push({ s: "+1 max HP", c: "#c98bff", t: Date.now() }); }
    if (has_t("ramp") && R.kills % 30 === 0 && R.state === "fight") later(150, function () { var p = pc(); R.wave_ = { t: Date.now(), x: p.x, y: p.y - 30 }; banner = { text: "Rampage!", sub: "", t: Date.now() }; S.startShakingScreen(.014, .4); each(function (z) { var d = Math.hypot(at(z).x - p.x, at(z).y - p.y); if (!z.toy && d < 620) later(d * .8, function () { if (alive(z)) { puff(at(z).x, at(z).y - 24); tap(z, 1.5); } }); }); });
  }
  function harmed(hp) {  /* something hit you: hp is what you had before */
    var now = Date.now(), max = maxHP(), p = pc(); if (job("thick") && hp - num(G.PlayerHP) > max * .4) G.PlayerHP = hp - max * .4;
    if (job("ice") && now - num(R.iced) > 6000) { R.iced = now; play("8:30", 6, 13, p.x, p.y + 4, 3, { foot: true, ms: 60 }); each(function (q) { if (!q.toy && Math.hypot(at(q).x - p.x, at(q).y - p.y) < 230) { freeze(q, .8); play("8:30", 6, 13, at(q).x, at(q).y + 4, 2, { foot: true, ms: 70 }); } }); }
  }
  function saved() {  /* after everything else that could save you */
    var now = Date.now(), max = maxHP(), p = pc(); if (num(G.PlayerHP) < .001 && num(G.DungItems.h[40]) > 0) { if (--G.DungItems.h[40] < 1) delete G.DungItems.h[40]; A345._customBlock_DungeonCalc("BonusCalcs", 1); G.PlayerHP = maxHP() / 2; R.safe = Math.max(R.safe, now + 2500); burst(p.x, p.y - 30, 120); banner = { text: "Back to life!", sub: "Your Angelite broke", t: now }; S.startShakingScreen(.015, .4); }
    if (num(G.PlayerHP) < .001 && has_t("chance") && !R.chance) { R.chance = true; G.PlayerHP = max * .3; R.safe = Math.max(R.safe, now + 2500); burst(p.x, p.y - 30, 120); banner = { text: "Second chance!", sub: "Use it well. There is only one in every run", t: now }; S.startShakingScreen(.015, .4); }
    if (job("wind") && num(G.PlayerHP) > 0 && num(G.PlayerHP) < max * .3 && R.wind !== R.room) { R.wind = R.room; gains.push({ s: "Second Wind", c: "#7dffa0", t: now }); heal(max * .25, true); }
  }
  function dogs() { return R && R.cls && has_t("pet"); }
  function talTick() {
    var now = Date.now(), p = pc(), dt = clamp((now - num(R.talT || now)) / 1000, 0, .05), D = R.dash; R.talT = now; if (!player() || R.state === "travel" || R.state === "over") { trail = []; return; }
    if (has_t("fire") && D && D.now !== undefined && now - num(D.fire) > 40) { D.fire = now; if (!D.hop || D.in || Math.abs(D.y - footY(D.node)) < 3) trail.push({ x: D.now, y: footY(D.node), t: now }); } trail = trail.filter(function (f) { return now - f.t < 1700; });
    if (trail.length) each(function (q) { if (q.toy || now < num(q.sing)) return; if (trail.some(function (f) { return Math.abs(f.x - at(q).x) < (q.big ? 80 : 26) && Math.abs(f.y - at(q).y) < 30; })) { q.sing = now + 400; ember(q); tap(q, .25); } });
    if (job("holy") && R.state === "fight") { if (!R.holy || Math.abs(R.holy.x - p.x) > 3 || Math.abs(R.holy.y - p.y) > 4) R.holy = { x: p.x, y: p.y, t: now }; else if (now - R.holy.t > 1500) heal(maxHP() * .015 * dt); } else R.holy = null;
    if (dogs()) dogTick(now, p, dt); else R.dog = null; herdTick(now, p);
  }
  function halo(g, x, y, r, c, a) { var q = g.createRadialGradient(x, y, 2, x, y, r); q.addColorStop(0, c); q.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); }
  function paintTalents(g, now) {
    var F = piece("199:10", 11, 18), p = pc(), co = art("Coins3"); trail.forEach(function (f, i) { var e = now - f.t; stamp(g, F[2 + Math.floor((e / 80 + i * 1.7)) % 3], f.x, f.y + 2, .62, { foot: true, a: clamp(Math.min(e / 90, (1700 - e) / 400), 0, 1) }); });
    each(function (q) { if (!q.gold && !q.bomb) return; var a = at(q), h = tall(q), i; if (q.gold) { halo(g, a.x, a.y - h / 2, h * .9 + 14, "#ffc93d", .55 + .15 * Math.sin(now / 200)); for (i = 0; i < 4; i++) { var u = (now / 900 + i * .25) % 1; g.fillStyle = i % 2 ? "#fff6c9" : "#ffe27a"; g.globalAlpha = Math.sin(u * 3.14); g.fillRect(Math.round(a.x + Math.sin(i * 2.1 + now / 900) * (h / 2 + 6)), Math.round(a.y - u * h * 1.3), 3, 3); } g.globalAlpha = 1; if (co) stamp(g, co, a.x, a.y - h - 14 - Math.abs(Math.sin(now / 260)) * 4, 1); } else { halo(g, a.x, a.y - h / 2, h * .9 + 12, "#ff3a20", .45 + .35 * Math.abs(Math.sin(now / 180))); stamp(g, art("FireBomb"), a.x, a.y - h - 14, .8, { turn: Math.sin(now / 160) * .25 }); } });
    coins_ = coins_.filter(function (c) { var e = (now - c.t) / 1000, y = c.y + c.vy * e + 430 * e * e; if (e > 1.3) return false; stamp(g, co, c.x + c.vx * e, Math.min(y, c.g - 6), 1, { a: clamp((1.3 - e) * 4, 0, 1) }); return true; });
    if (R.wave_) { var e = (now - R.wave_.t) / 620; if (e > 1) R.wave_ = null; else { g.save(); g.globalAlpha = 1 - e; [["#ff8a5c", 16], ["#fff0c9", 5]].forEach(function (q) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.beginPath(); g.ellipse(R.wave_.x, R.wave_.y, 620 * e, 300 * e, 0, 0, 7); g.stroke(); }); g.restore(); } }
    if (R.holy && now - R.holy.t > 1500) { halo(g, p.x, p.y - 20, 80, "#ffe9a8", .4 + .1 * Math.sin(now / 300)); for (var i = 0; i < 6; i++) { var u = (now / 1200 + i / 6) % 1; g.globalAlpha = Math.sin(u * 3.14) * .9; g.fillStyle = "#fff6c9"; g.fillRect(Math.round(p.x + Math.sin(i * 2.3) * 30), Math.round(p.y - u * 76), 3, 3); } g.globalAlpha = 1; }
    if (dogs() && R.dog) paintDog(g, R.dog, now); paintHerd(g, now);
  }

  /* ---------- the dog: IdleOn's own corgi. 0 to 6 it wags its tail, 7 it jumps, 8 and 9 it blows itself up, 10 the air comes out, 11 it lies down ---------- */
  var DOGK = 1.5, GAIT = 250;
  function corgi() { return piece("2:Pet9", 0, 11); }
  function sitting() { if (kept.sit_) return kept.sit_; try { return (kept.sit_ = trim(corgi()[0])); } catch (e) { return null; } }
  function dogAt(n, x) { return clamp(x, num(G.NodeX[n]) + 18, Math.max(num(G.NodeX[n]) + 19, num(G.NodeLength[n]) - 18)); }
  function leapTo(d, x, n, ms, h, o) { var now = Date.now(); d.j = Object.assign({ t: now, x0: d.x, y0: d.y, x: x, y: footY(n), n: n, ms: ms, h: h }, o); d.f = Math.abs(x - d.x) < 4 ? d.f : x < d.x ? -1 : 1; d.v = 0; dust(d.x, d.y, .8); }
  function dust(x, y, k) { play("199:4", 0, 99, x, y - 5, k, { ms: 50 }); }
  function dogTick(now, p, dt) {
    var P = player().behaviors.getBehavior("ActorEvents_20"), n = P._PlayerNode | 0, ground_ = num(G.PlayerMoveMaps[0].h[user()]) < 3 && Math.abs(footY(n) - p.y) < 14 && wide(n), side = P._PlayerDirection ? -1 : 1, d = R.dog, go_, k, q;
    if (!d || d.room !== R.room || Math.abs(d.x - p.x) > 640) { if (!ground_) { if (d && d.room !== R.room) R.dog = null; return; } d = R.dog = { x: dogAt(n, p.x + side * 50), y: footY(n), n: n, room: R.room, hit: now + 1600, f: -side, v: 0, idle: now, step: 0 }; dust(d.x, d.y, 1.2); return; }
    if (d.j) {  /* in the air */
      var j = d.j; k = (now - j.t) / j.ms; if (j.q && alive(j.q)) { j.x = at(j.q).x; j.y = at(j.q).y; } if (k < 1) { var x0 = d.x, y0 = d.y; d.x = j.x0 + (j.x - j.x0) * k; d.y = j.y0 + (j.y - j.y0) * k - j.h * 4 * k * (1 - k); d.tilt = clamp(Math.atan2(d.y - y0, Math.abs(d.x - x0) + 2) * .45, -.5, .5); return; }
      d.x = j.x; d.y = footY(j.n); d.n = j.n; d.j = null; d.land = now; d.idle = now; dust(d.x, d.y, j.q ? 1.5 : .9); if (j.q) slam(d, j.q, now); return;
    }
    if (d.q && (!alive(d.q) || d.q.hidden || now - d.since > 1900 || R.state !== "fight")) { d.q = null; d.hit = now + 700; }
    if (!d.q && has_t("pet") && R.state === "fight" && now > d.hit) { var l = near(d.x, d.y, 340, function (z) { return Math.abs(at(z).y - d.y) < 150 && real(z.node); }); q = l.filter(function (z) { return Math.abs(at(z).y - d.y) < 20; })[0] || l[0]; if (q) { d.q = q; d.since = now; } else d.hit = now + 300; }
    if (d.q) { var far = at(d.q).x - d.x; if (Math.abs(far) < (d.q.big ? 130 : 95) || Math.abs(at(d.q).y - d.y) > 20 && Math.abs(far) < 190) { leapTo(d, at(d.q).x, d.q.node, 380, 62, { q: d.q }); return; } go_ = far; }
    else {
      if (ground_ && n !== d.n) { var x = dogAt(n, p.x + side * 46), way = Math.hypot(x - d.x, footY(n) - d.y); leapTo(d, x, n, clamp(260 + way * .8, 340, 680), 40 + Math.max(0, d.y - footY(n)) * .25); return; }
      go_ = n === d.n ? dogAt(n, p.x + side * 50) - d.x : 0; if (Math.abs(go_) < (d.goes ? 9 : 58)) go_ = 0;
    }
    d.goes = go_ !== 0; var want = go_ ? (go_ < 0 ? -1 : 1) * clamp(Math.abs(go_) * 4.5, 90, d.q ? 400 : 350) : 0; d.v += (want - d.v) * Math.min(1, dt * (go_ ? 9 : 14)); if (!go_ && Math.abs(d.v) < 25) d.v = 0; d.x = dogAt(d.n, d.x + d.v * dt); d.y = footY(d.n); d.tilt = 0;
    if (Math.abs(d.v) > 40) { d.f = d.v < 0 ? -1 : 1; d.idle = now; if (!d.ran) { d.ran = now; d.step = 0; } k = Math.floor((now - d.ran) / GAIT); if (k > d.step) { d.step = k; dust(d.x - d.f * 16, d.y, .6); } } else { d.ran = 0; if (Math.abs(p.x - d.x) > 20) d.f = p.x < d.x ? -1 : 1; if (d.q) d.idle = now; }
  }
  function slam(d, q, now) {  /* lands on it with all its air */
    d.puffed = now; d.q = null; d.hit = now + 2300; if (alive(q)) { play("199:9", 0, 9, d.x - 26, d.y + 3, 1, { foot: true, ms: 40 }); play("199:9", 0, 9, d.x + 26, d.y + 3, 1, { foot: true, ms: 40, flip: true }); S.startShakingScreen(.004, .1); tap(q, .6); }
    later(170, function () { if (R.dog === d && !d.j) leapTo(d, dogAt(d.n, d.x - d.f * 62), d.n, 300, 26, { back: d.f }); });
  }
  function paintDog(g, d, now) {
    var F = corgi(), i = 0, sx = 1, sy = 1, up = 0, turn = 0, f = d.f, e = now - num(d.land), rest = now - num(d.idle), j = d.j, u;
    if (j) { u = (now - j.t) / j.ms; i = j.q ? u < .3 ? 7 : u < .55 ? 8 : 9 : 7; turn = d.tilt || 0; if (j.back) f = j.back; if (j.q) { sx = sy = 1 + .18 * clamp(u, 0, 1); } else { sx = 1.06; sy = .96; } }
    else if (now - num(d.puffed) < 230) { i = 10; u = (now - d.puffed) / 230; sx = 1.35 - .3 * u; sy = .68 + .3 * u; }
    else if (d.ran) { u = (now - d.ran) % GAIT / GAIT; up = Math.sin(u * Math.PI) * 11; i = u > .1 && u < .85 ? 7 : 0; turn = -Math.cos(u * Math.PI) * .16; sx = 1 + .08 * Math.sin(u * Math.PI); sy = u < .1 || u > .88 ? .88 : 1; }
    else if (now - num(d.joy) < 1700) { u = (now - d.joy) % 340 / 340; up = Math.sin(u * Math.PI) * 17; i = u > .12 && u < .88 ? 7 : 0; sy = u < .12 || u > .88 ? .84 : 1.05; }
    else if (rest > 9000) { i = 11; sy = 1 + .035 * Math.sin(now / 620); }
    else { var w = Math.floor(rest / 105) % 15; i = w < 7 ? w : w < 13 ? w - 6 : 0; sy = 1 + .015 * Math.sin(now / 420); }
    if (!j && e < 170 && now - num(d.puffed) > 230) { u = 1 - e / 170; sx += .2 * u; sy -= .24 * u; } var c = F[i], k = DOGK, y = footY(d.n), high_ = clamp((y - d.y + up) / 90, 0, 1); if (!c) return; g.save(); g.fillStyle = "#17131f"; g.globalAlpha = .26 * (1 - high_ * .7); g.beginPath(); g.ellipse(Math.round(d.x), (j ? y : d.y) + 1, 22 * (1 - high_ * .4), 4, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(d.x), Math.round(d.y + 2 - up)); g.scale(f * sx, sy); g.translate(0, -16 * k); g.rotate(turn); g.translate(0, 16 * k); g.drawImage(c, -Math.round((i > 7 && i < 11 ? 31 : 28) * k), -c.height * k, c.width * k, c.height * k); g.restore();
    if (now - num(d.joy) < 1700) { var h = art("Heart_x1"); u = (now - d.joy) / 1700; stamp(g, h, d.x + 10 * f, d.y - 58 - u * 24, .8, { a: clamp((1 - u) * 3, 0, 1) }); }
  }
  function jobBar(g, m, off) {  /* your classes, next to the enhancers */
    (R.jobs || []).forEach(function (i, n) { var q = kin()[i], x = 118 + off, ic = art("ClassIcons" + q.id); off += 38; g.fillStyle = "#17131f"; g.fillRect(x, 6, 36, 36); g.fillStyle = "#ffe27a"; g.fillRect(x + 2, 8, 32, 32); g.fillStyle = "#1c1b30"; g.fillRect(x + 4, 10, 28, 28); if (ic) g.drawImage(fitTo(ic, 28), x + 4, 10); if (m.x > x && m.x < x + 38 && m.y > 6 && m.y < 42) R.jobTip = { x: x, q: q }; }); return off;
  }
  function jobTip(g, t) { var s = t.q.p[1] + (t.q.k === "souls" ? " Now +" + souls() + "." : ""); g.font = "16px " + FONT; var l = wrapText(g, s, 250); plate(g, t.x, 46, 276, 54 + l.length * 18); word(g, t.q.name, t.x + 12, 68, 18, "#ffe27a", "left"); word(g, t.q.p[0], t.x + 12, 87, 16, "#7dffa0", "left"); l.forEach(function (s, i) { word(g, s, t.x + 12, 105 + i * 18, 16, "#ffffff", "left"); }); }
