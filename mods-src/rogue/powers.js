
  /* ================= what the talents of the big tree do in a run ================= */
  function beaten() { return R.drill ? R.world * 5 + R.step : num(R.beaten); }
  function dogCount() { return has_t("pet") ? 1 + (has_t("dog2") > 0) + (has_t("dog3") > 0) : 0; }
  function talPower() {  /* how much stronger all of it makes you */
    if (!R || !R.cls || !R.base) return 1; return (1 + (tsum("dmg") + tsum("dmg_" + R.base.name)) / 100) * (1 + (has_t("over") ? .02 * beaten() : 0)) * (1 + tsum("alpha") / 100 * dogCount()) * (has_t("fury") && num(G.PlayerHP) < maxHP() / 2 ? 1.4 : 1) * (Date.now() < num(R.edge) ? 1.5 : 1);
  }
  function meteor(q, much) { if (!alive(q)) return; var x = at(q).x, y = at(q).y; play("576:12", 0, 12, x, y + 4, 2, { foot: true, ms: 62 }); later(270, function () { if (!alive(q)) return; tap(q, much); if (has_t("meteor2")) ignite(q); }); }
  function opening(n) { if (!has_t("meteor") || R.tut) return; later(800 + n * 170, function () { var i = 0; S.startShakingScreen(.006, .5); each(function (q) { if (!q.toy && i < 24) later(i++ * 90, function () { meteor(q, .4 * (1 + tsum("zapd") / 100)); }); }); }); }
  function powerTick(now, p) {
    if (!has_t("zap") || R.state !== "fight" || R.tut) { R.zapAt = now + 3000; return; } if (now < num(R.zapAt)) return; var l = near(p.x, p.y, 520, function (q) { return !q.toy; }).slice(0, has_t("zap2") ? 6 : 3); if (!l.length) { R.zapAt = now + 600; return; }
    R.zapAt = now + 10000; l.forEach(function (q, i) { later(i * 80, function () { if (!alive(q)) return; zap(q, "8:35"); tap(q, .8 * (1 + tsum("zapd") / 100)); }); });
  }
  function splash(q, x, y) {  /* a mob that explodes when it dies */
    if (!has_t("splat") || R.state !== "fight" || q.toy || Math.random() > (10 + tsum("splat")) / 100) return; later(90, function () { burst(x, y - 24, 90); each(function (z) { if (z !== q && !z.toy && Math.hypot(at(z).x - x, at(z).y - y) < 105) tap(z, 1); }); });
  }
  function rampage(again_) { later(150, function () { var p = pc(); R.wave_ = { t: Date.now(), x: p.x, y: p.y - 30 }; if (!again_) banner = { text: "Rampage!", sub: "", t: Date.now() }; S.startShakingScreen(.014, .4); each(function (z) { var d = Math.hypot(at(z).x - p.x, at(z).y - p.y); if (!z.toy && d < 620) later(d * .8, function () { if (alive(z)) { puff(at(z).x, at(z).y - 24); tap(z, 1.5); } }); }); if (!again_ && has_t("ramp3")) later(650, function () { rampage(true); }); }); }
  function crash(D) {  /* the end of a dash */
    if (!has_t("blast") || R.state !== "fight") return; burst(D.now, D.y - 18, 110); S.startShakingScreen(.005, .15); each(function (q) { if (!q.toy && Math.abs(at(q).x - D.now) < (q.big ? 170 : 105) && Math.abs(at(q).y - D.y) < 70) tap(q, .7 * (1 + tsum("blastd") / 100)); });
  }
  function dodged() {  /* something would have hit you, but you were dashing */
    var D = R.dash, now = Date.now(); if (!D || D.good || !has_t("perfect") || R.state !== "fight" || now - D.t > D.ms + 40) return; D.good = true; R.sta = Math.min(staMax(), R.sta + DASHCOST / 2); gains.push({ s: "Perfect!", c: "#ffe27a", t: now }); if (has_t("perfect3")) R.edge = now + 3000;
    if (has_t("perfect2") && now - num(R.slowed) > 6000 && (R.slowed = now)) each(function (q) { if (!q.toy && Math.hypot(at(q).x - pc().x, at(q).y - pc().y) < 420) freeze(q, .8); });
  }
  function reborn() { if (!has_t("phoenix")) return; var p = pc(); burst(p.x, p.y - 30, 200); [-120, 120].forEach(function (o, i) { later(120 + i * 90, function () { burst(p.x + o, p.y - 30, 110); }); }); S.startShakingScreen(.02, .5); each(function (q) { if (!q.toy && Math.hypot(at(q).x - p.x, at(q).y - p.y) < 340) tap(q, 4); }); }
  function calmDown() { if (!has_t("calm") || R.calm === R.room || num(G.PlayerHP) < .001 || num(G.PlayerHP) > maxHP() * .3) return; R.calm = R.room; gains.push({ s: "Deep breath", c: "#9fe6ff", t: Date.now() }); each(function (q) { if (!q.toy) { q.free = 0; freeze(q, 2.8); play("8:30", 6, 13, at(q).x, at(q).y + 4, 2, { foot: true, ms: 70 }); } }); }
  function fetched() { if (!has_t("pet")) return; if (has_t("snack")) heal(maxHP() * .1, true); if (!has_t("fetch")) return; var r = Math.random(), n, s; if (r < .5) { n = price(35); money(n); s = "Your dog found $" + n + "!"; } else if (r < .8) { heal(maxHP() * .15, true); s = "Your dog found a snack. +15% HP!"; } else { R.rerolls++; s = "Your dog found a card reroll!"; } note = { text: s, t: Date.now(), ms: 3000 }; }
  function gift(l) { var T = G.CustomMaps.h.DungItems.h, id = pick(l); G.DungItems.h[id] = num(G.DungItems.h[id]) + 1; if (id === 33) G.DungItems.h[0] = num(G.DungItems.h[0]) + 2; if (id === 26) G.DungItems.h[1] = num(G.DungItems.h[1]) + 1; A345._customBlock_DungeonCalc("BonusCalcs", 1); return String(T[id][0]).replace(/_/g, " "); }
  function packed() {  /* what you already have when a run starts */
    if (R.drill) return; var n = (has_t("item") > 0) + tsum("item") + (perkOn("hoard") ? 2 : 0), i, T = G.CustomMaps.h.DungItems.h, l = Object.keys(T).map(Number).filter(function (id) { return id < 48 && DULL.indexOf(id) === -1 && num(T[id][3]) < 3 && [21, 23, 24].indexOf(id) === -1; }); for (i = 0; i < n; i++) gift(l);
    if (has_t("gem")) { R.rel = [0, 1, 2].map(function (c) { return has_t(["gem", "gem2", "gem3"][c]) ? pick(Object.keys(RELIC[c].all).filter(relOpen)) : null; }); newTicks(); }
  }
  function birthday() { if (R.drill || !has_t("legend") || R.gift === R.world) return; R.gift = R.world; var s = gift([22, 29, 31, 33, 40, 42]); later(2600, function () { note = { text: "Happy birthday! You got: " + s, t: Date.now(), ms: 4200 }; }); }
  function better(c) { var n = has_t({ Warrior: "w_wep", Archer: "a_wep", Mage: "m_wep" }[c.name]); if (!n || R && R.drill) return c.weapon; var l = steps(c.kind); return l[Math.min(29, l.indexOf(c.weapon) + 4)]; }
