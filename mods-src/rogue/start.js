
  /* ================= before a run: the better classes of IdleOn, bought with Flurbos, and how hard it should be ================= */
  var ROLES = {
    Warrior: [{}, { id: 8, name: "Barbarian", price: 80, w: "B1", hp: 2, firsts: ["AXE_HURL"], d: "Starts with Axe Hurl and a Steel Axe" }, { id: 9, name: "Squire", price: 80, w: "A5", hp: 7, firsts: ["SHOCKWAVE_SLASH"], d: "Starts with Shockwave Slash and 7 more HP" },
      { id: 10, name: "Blood Berserker", price: 200, w: "B4", hp: 4, firsts: ["COMBUSTION", "SERRATED_SWIPE"], d: "Starts with Combustion, Serrated Swipe and a better axe" }, { id: 12, name: "Divine Knight", price: 200, w: "B2", hp: 12, firsts: ["KNIGHTLY_DISCIPLE", "DAGGERANG"], d: "Starts with a Knightly Disciple, Daggerang and 12 more HP" }],
    Archer: [{}, { id: 20, name: "Bowman", price: 80, w: "B1", hp: 1, firsts: ["HOMING_ARROWS"], d: "Starts with Homing Arrows and a Birch Longbow" }, { id: 21, name: "Hunter", price: 80, w: "A5", hp: 5, firsts: ["BEAR_TRAP"], d: "Starts with Bear Trap and 5 more HP" },
      { id: 22, name: "Siege Breaker", price: 200, w: "B4", hp: 3, firsts: ["CANNONBALL", "SUPPRESSING_FIRE"], d: "Starts with Cannonball, Suppressing Fire and a better bow" }, { id: 25, name: "Beast Master", price: 200, w: "B2", hp: 7, firsts: ["WHALE_WALLOP", "NACHO_PARTY"], d: "Starts with Whale Wallop, Nacho Party and 7 more HP" }],
    Mage: [{}, { id: 32, name: "Wizard", price: 80, w: "B1", hp: 1, firsts: ["FLOOR_IS_LAVA"], d: "Starts with Floor Is Lava and a Quarterstaff" }, { id: 33, name: "Shaman", price: 80, w: "A5", hp: 5, firsts: ["SIZZLING_SKULL"], d: "Starts with Sizzling Skull and 5 more HP" },
      { id: 34, name: "Elemental Sorcerer", price: 200, w: "B4", hp: 3, firsts: ["LIGHTNING_BARRAGE", "METEOR_SHOWER"], d: "Starts with Lightning Barrage, Meteor Shower and a better staff" }, { id: 36, name: "Bubonic Conjuror", price: 200, w: "B2", hp: 7, firsts: ["AUSPICIOUS_AURA", "CHEMICAL_WARFARE"], d: "Starts with an Auspicious Aura, Chemical Warfare and 7 more HP" }]
  };
  var RUNS = [{ name: "Easy", hp: .75, dmg: .75, gap: 1.1, tok: .6, c: "#7ddc5c", d: "Weaker mobs, 40% less Flurbos" }, { name: "Normal", hp: 1, dmg: 1, gap: 1, tok: 1, c: "#5cbcf4", d: "The way it is meant to be" }, { name: "Hard", hp: 1.35, dmg: 1.3, gap: .92, tok: 1.5, c: "#ffab3d", d: "Mobs have 35% more HP and 30% more damage. +50% Flurbos" }, { name: "Nightmare", hp: 1.8, dmg: 1.65, gap: .82, tok: 2.2, c: "#ff5d68", d: "Mobs have 80% more HP, 65% more damage and attack more often. +120% Flurbos" }];
  var st_ = null, sure = 0;
  function store() { if (!st_) { st_ = api.load() || {}; st_.own = st_.own || {}; st_.sel = st_.sel || {}; st_.flurbo = num(st_.flurbo); if (st_.diff === undefined) st_.diff = 1; } return st_; }
  function keep() { api.save(store()); }
  function roleOf(base) { var l = ROLES[base.name], s = store(), r = l.filter(function (q) { return q.id && q.id === s.sel[base.name] && s.own[q.id]; })[0]; return r || l[0]; }
  function made(base, role) { var c = {}, k; for (k in base) c[k] = base[k]; if (role.id) { c.title = role.name; c.id = role.id; c.hp = base.hp + role.hp; c.weapon = "DungWeapon" + base.kind + role.w; c.firsts = role.firsts; } return c; }
  function here() { return CLASSES.filter(function (q) { return q.name === user(); })[0]; }
  var PX = 212, PY = 106, PW = 526, PH = 262;
  function tiles() { return [0, 1, 2, 3, 4].map(function (i) { return { i: i, x: PX + 10 + i * 102, y: PY + 74, w: 98, h: 98 }; }); }
  function runsAt() { return RUNS.map(function (_, i) { return { i: i, x: PX + 10 + i * 127.5, y: PY + 194, w: 123, h: 30 }; }); }
  function inside(m, b) { return m.x >= b.x && m.x < b.x + b.w && m.y >= b.y && m.y < b.y + b.h; }
  function flurbos(g, n, x, y) { var f = art("DungCredits2_x1"); if (f) g.drawImage(fitTo(f, 22), x, y - 17); word(g, String(n), x + 26, y, 20, "#ffe27a", "left"); }
  /* a master class needs its own weaker version first: Barbarian before Blood Berserker, Squire before Divine Knight */
  function needs(base, i) { var l = ROLES[base.name], q = i > 2 ? l[i - 2] : null; return q && !store().own[q.id] && !store().own[l[i].id] ? q : null; }
  function menu(g) {
    var c = here(), s = store(), m = mouse(), H = PH; g.imageSmoothingEnabled = false; word(g, "Choose your class", 480, 62, 52, "#ffe9a8"); word(g, s.runs ? "Runs: " + s.runs + "   Wins: " + num(s.wins) : "Click a character, then press PLAY", 480, 94, 22, "#ffffff"); if (!c) return;
    plate(g, PX, PY, PW, H); var role = roleOf(c), show = null, T = tiles(); T.forEach(function (t) { if (inside(m, t)) show = ROLES[c.name][t.i]; }); var q = show || role;
    var id = q.id || c.id, full = made(c, q), ic0 = art("ClassIcons" + id); plate(g, PX + 10, PY + 10, PW - 20, 58); if (ic0) g.drawImage(ic0, PX + 20, PY + 21, 38, 36); fitWord(g, q.name || c.name, PX + 68, PY + 36, 26, "#ffe9a8", 200, "left"); word(g, full.hp + 10 + " HP", PX + 68, PY + 57, 17, "#ff8d8d", "left"); word(g, "Weapon Power " + itemDef(full.weapon).Weapon_Power, PX + 126, PY + 57, 17, "#c3c9e2", "left");
    var gear_ = [art(full.weapon + "_x1")].concat(full.firsts.map(function (k) { return art("UISkillIcon" + talent(k)); })), gx = PX + PW - 24 - gear_.length * 48, tip = null; gear_.forEach(function (p, i) { var b = { x: gx + i * 48, y: PY + 17, w: 44, h: 44 }; if (p) g.drawImage(fitTo(p, 44), b.x, b.y); if (inside(m, b)) tip = i ? nice(full.firsts[i - 1]).replace(/_/g, " ") + ": " + TELL[full.firsts[i - 1]] : String(itemDef(full.weapon).displayName).replace(/[_|]/g, " "); }); word(g, "Starts with", gx - 8, PY + 44, 16, "#c3c9e2", "right");
    T.forEach(function (t) {
      var r = ROLES[c.name][t.i], own_ = !r.id || s.own[r.id], on = r === role, over = inside(m, t); plate(g, t.x, t.y, t.w, t.h); var sel = art("DungFlurboSel"); if (sel && (on || over)) { g.globalAlpha = on ? 1 : .45; g.drawImage(sel, t.x, t.y, t.w, t.h); g.globalAlpha = 1; }
      var ic = art("ClassIcons" + (r.id || c.id)); if (ic) { g.globalAlpha = own_ ? 1 : .4; g.drawImage(ic, t.x + 11, t.y + 4, 76, 72); g.globalAlpha = 1; } fitWord(g, r.name || c.name, t.x + t.w / 2, t.y + 90, 15, own_ ? "#ffffff" : "#a5abc8", 90);
      if (!own_) { if (sure === r.id) { word(g, "Buy it?", t.x + t.w / 2, t.y + 34, 20, "#7dffa0"); word(g, "Click again", t.x + t.w / 2, t.y + 54, 15, "#ffffff"); } else { var lk = art("DungItemsLock"); if (lk) g.drawImage(lk, t.x + 13, t.y - 6, 72, 72); var nd = needs(c, t.i); if (nd) fitWord(g, "Needs " + nd.name, t.x + t.w / 2, t.y + 74, 15, "#ff9d8a", 90); else flurbos(g, r.price, t.x + 22, t.y + 74); } } });
    word(g, "Difficulty", PX + 14, PY + 188, 17, "#c3c9e2", "left"); flurbos(g, s.flurbo, PX + PW - 82, PY + 188); var hint = RUNS[s.diff];
    runsAt().forEach(function (b) { var D = RUNS[b.i], on = s.diff === b.i, over = inside(m, b); if (over) hint = D; var bk = "run" + b.i; if (!btnPics[bk]) btnPics[bk] = button(b.w, 32, "", null); g.imageSmoothingEnabled = false; g.globalAlpha = on ? 1 : over ? .85 : .5; g.drawImage(btnPics[bk], b.x, b.y - (on ? 2 : 0)); g.globalAlpha = 1; word(g, D.name, b.x + b.w / 2, b.y + 20 - (on ? 2 : 0), 18, D.c); });
    fitWord(g, tip || hint.d, PX + 14, PY + 246, 17, tip ? "#ffe9a8" : "#ffffff", PW - 142, "left"); var tb = tutAt(); word(g, "Tutorial: " + (s.tut ? "off" : "on"), tb.x + tb.w - 4, PY + 246, 16, inside(m, tb) ? "#ffffff" : s.tut ? "#8f98bf" : "#7dffa0", "right");
  }
  function tutAt() { return { x: PX + PW - 122, y: PY + 230, w: 112, h: 24 }; }
  function startClick(m, type) {  /* true: this click was for our panel */
    var c = here(), s = store(); if (!c || !inside(m, { x: PX, y: PY, w: PW, h: PH })) return false; if (type !== "mousedown") return true; if (inside(m, tutAt())) { s.tut = s.tut ? 0 : 1; keep(); return true; }
    tiles().forEach(function (t) { if (!inside(m, t)) return; var r = ROLES[c.name][t.i]; if (!r.id || s.own[r.id]) { s.sel[c.name] = r.id || 0; sure = 0; keep(); return; }
      var nd = needs(c, t.i); if (nd) { sure = 0; note = { text: "Buy " + nd.name + " first to unlock " + r.name + ".", t: Date.now(), ms: 2600 }; return; }
      if (s.flurbo < r.price) { sure = 0; note = { text: "You need " + (r.price - s.flurbo) + " more Flurbos. Every map you clear gives some.", t: Date.now(), ms: 2600 }; return; }
      if (sure !== r.id) { sure = r.id; return; } s.flurbo -= r.price; s.own[r.id] = 1; s.sel[c.name] = r.id; sure = 0; keep(); note = { text: r.name + " is yours!", t: Date.now(), ms: 2600 }; });
    runsAt().forEach(function (b) { if (inside(m, b)) { s.diff = b.i; keep(); } }); return true;
  }
  function pay(n) { n = Math.max(1, Math.round(n * RUNS[R.diff].tok)); R.earned = num(R.earned) + n; store().flurbo += n; keep(); return n; }

  /* ================= cards: what is on them, and new ones once per world ================= */
  var STATS = [["HP", "Max HP", ""], ["DMG", "Damage", ""], ["BLOCK", "Block", "%"], ["CRIT", "Crit", "%"], ["WAIT", "Swing", "s", 1], ["MOVE", "Speed", "%"], ["CASH", "Cash", "%"], ["LEECH", "Lifesteal", "%"]];
  function statsNow() { var w = { Warrior: "SPEAR", Archer: "BOW", Mage: "WAND" }[R.cls.name]; return { HP: A345._customBlock_DungeonStat("HP"), DMG: A345._customBlock_DungeonStat("DMG"), BLOCK: own("Defence"), CRIT: num(owner("_customBlock_CritChance")._customBlock_CritChance()), WAIT: num(owner("_customBlock_ActionWaitTime")._customBlock_ActionWaitTime(w)), MOVE: own("AGI"), CASH: own("CASH"), LEECH: own("Lifesteal") }; }
  function statsWith(q) {  /* put it on, look, take it off again */
    var s = q.slot, a = G.EquipmentOrder[0][s], b = G.EquipmentQuantity[0][s], m = G.EquipmentMap[0][s], w = (R.worn || {})[s], had = R.worn && s in R.worn; wear(q); var v = statsNow(); G.EquipmentOrder[0][s] = a; G.EquipmentQuantity[0][s] = b; G.EquipmentMap[0][s] = m; if (R.worn) { if (had) R.worn[s] = w; else delete R.worn[s]; } return v;
  }
  function cardX(n) { return n === 1 ? [480] : n === 2 ? [354, 606] : n === 4 ? [121, 358, 595, 832] : [228, 480, 732]; }
  function fmt(v, u) { return (u === "s" ? v.toFixed(2) : String(Math.round(v))) + u; }
  function paintCards(g) {
    var q = R.ask, now = Date.now(); if (!q || !q.open || now - q.t < 220) return; var X = cardX(q.ids.length); g.save(); g.globalAlpha = clamp((now - q.t - 220) / 160, 0, 1);
    q.ids.forEach(function (id, i) {
      var c = cards[id], x = X[i]; if (id < 100 || !c) return; if (c.text) { var y = c.rows ? 277 : 280, much = c.rows ? 15 : 17; g.font = much + "px " + FONT; if (!c.rows && c.text.reduce(function (n, t) { return n + wrapText(g, t[0], 188).length; }, 0) > 5) { much = 15; y = 277; g.font = "15px " + FONT; } c.text.forEach(function (t, n) { wrapText(g, t[0], 188).forEach(function (l) { fitWord(g, l, x, y, much, t[1], 196); y += much === 15 ? 14 : 17; }); }); if (c.rows) { var gap = Math.min(14, (352 - y) / Math.max(1, c.rows.length - 1)); c.rows.forEach(function (w, n) { var same_ = w[1] === w[2], yy = y + 1 + n * gap; word(g, w[0], x - 94, yy, 14, "#c3c9e2", "left"); word(g, same_ ? w[2] : w[1] + " \u2192 " + w[2], x + 95, yy, 14, same_ ? "#ffffff" : "#6dff94", "right"); }); } return; }
      var r = R.gear[id]; if (!r) return; if (!r.cmp) r.cmp = [statsNow(), statsWith(r)]; var rows = STATS.filter(function (s) { return s[0] !== "LEECH" || r.cmp[0].LEECH || r.cmp[1].LEECH; }), full = rows.length > 7; rows.forEach(function (s, n) { var a = fmt(r.cmp[0][s[0]], s[2]), b = fmt(r.cmp[1][s[0]], s[2]), better = r.cmp[1][s[0]] > r.cmp[0][s[0]] !== !!s[3], yy = full ? 274 + n * 11 : 277 + n * 12.4; word(g, s[1], x - 92, yy, 14, "#c3c9e2", "left"); word(g, a === b ? a : a + " \u2192 " + b, x + 94, yy, 14, a === b ? "#ffffff" : better ? "#6dff94" : "#ff7070", "right"); });
    });
    if (q.prize && R.rerolls > 0) { var b = rerollAt(), on = inside(mouse(), b); if (!btnPics.reroll) btnPics.reroll = button(b.w, b.h, "New cards (once per world)", art("DungRNG4_x1")); g.imageSmoothingEnabled = false; g.drawImage(btnPics.reroll, b.x, b.y - (on ? 3 : 0)); if (on) { g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(b.x + 3, b.y, b.w - 6, b.h - 10); } }
    g.restore();
  }
  function rerollAt() { return { x: 345, y: 422, w: 270, h: 42 }; }
  function reroll() { var q = R.ask, p = q.prize; R.rerolls--; Object.keys(R.gear || {}).forEach(function (k) { delete R.gear[k].cmp; }); p.ids = offer(p.way); q.ids = p.ids; q.had = p.ids.map(function (i) { return num(G.DungItems.h[i]); }); hud()._GenINFO[10] = 0; q.open = false; q.t = Date.now() + 260; }
