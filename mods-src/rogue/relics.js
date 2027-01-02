
  /* ================= enhancers: IdleOn's own red, blue and pink ones from the dungeon =================
     every color gives one power at a time: red for the weapon, blue for the armor, pink for the jewelry.
     They come from the shop, and now and then from a mob */
  var RELIC = [
    { name: "Weapon", c: "#ff8a5c", r: 4, all: {
      chain: ["Chain Explosion", "Every mob that dies explodes and deals 150% weapon damage around it."],
      rush: ["Critical Rush", "A crit takes 1 second off all cooldowns. At most once per second."],
      locked: ["Locked In", "+5% damage for every hit in a row on the same mob, up to +50%. Hitting another one starts over."],
      finish: ["Finisher", "Mobs below 15% HP die at once. Big ones below 8%. Bosses don't."],
      fire: ["Wildfire", "10% chance to burn a mob for 100% weapon damage in 3 seconds. Burning mobs light up the ones they touch."],
      heavy: ["Heavy Swing", "Every 4th hit deals 200% damage and knocks the mob back."],
      echo: ["Echo", "Every 6th attack is cast again for free."],
      glass: ["Glass Cannon", "60% more damage, but 30% less max HP."] } },
    { name: "Armor", c: "#6fb4ff", r: 2, all: {
      shield: ["Shield", "Blocks one hit completely every 20 seconds."],
      last: ["Last Stand", "+50% damage while you are below 30% HP."],
      totem: ["Totem", "Once in every world, you come back with 50% HP instead of dying."],
      breather: ["Breather", "Heal to full HP after every map."],
      ghost: ["Ghost", "Nothing can hit you for 1 second longer after you took damage."],
      patience: ["Patience", "Heal 1% HP per second in a fight, once nothing has hit you for 8 seconds."],
      grow: ["Growing", "+1 max HP for every map you clear with it, up to +15."],
      spikes: ["Spikes", "When something hits you, mobs close to you take 300% weapon damage."] } },
    { name: "Jewelry", c: "#ff8df0", r: 3, all: {
      shoulder: ["Shoulder Check", "Dashing through mobs deals 33% weapon damage, and they have to start their attack over. Bosses don't."],
      rich: ["Rich", "+2% damage for every $100 you carry, up to +40%."],
      third: ["Third Dash", "50% more stamina. That is enough for three dashes in a row."],
      choice: ["Extra Choice", "One more card to choose from after every map."],
      interest: ["Interest", "+10% cash after every map, up to $INTEREST in this world."],
      quick: ["Quick Dash", "Your first attack within 2 seconds after a dash deals 50% more damage."],
      lucky: ["Lucky Charm", "Rare and better cards come up 50% more often."],
      frost: ["Frost Step", "Your dash freezes every mob you slide through."] } }
  ];
  var RID = 160, WORN = 190, small = 0, loot = [];  /* card numbers. small: a hit that comes from an enhancer itself does not count as one of yours */
  function rel(k) { var l = R && R.rel; return !!l && (l[0] === k || l[1] === k || l[2] === k); }
  function gem(c) { return art("DungEnhancer" + c); }
  function about(c, k) { return RELIC[c].all[k][1].replace("$INTEREST", "$" + Math.round(60 * [1, 2.6, 4.5][R.world])); }
  function relicCard(c, k, worn) {
    var id = (worn ? WORN : RID) + c * 8 + Object.keys(RELIC[c].all).indexOf(k); card(id, RELIC[c].all[k][0].replace(/ /g, "_"), RELIC[c].r, "_", asset("DungEnhancer" + c) || gem(c)); cards[id].text = [[about(c, k), "#ffffff"], [worn ? "You have this one." : R.rel && R.rel[c] ? "Replaces " + RELIC[c].all[R.rel[c]][0] + "." : RELIC[c].name + " Enhancer", worn ? "#ffe27a" : "#c3c9e2"]]; cards[id].relic = [c, k]; return id;
  }
  function rollRelic(c) {  /* a new one, and next to it the one you have: you keep one of them */
    R.rel = R.rel || [null, null, null]; var had = R.rel[c], k = pick(Object.keys(RELIC[c].all).filter(function (q) { return q !== had && relOpen(q); })), ids = [relicCard(c, k)]; if (had) ids.push(relicCard(c, had, true)); return ids;
  }
  function takeRelic(id) {
    var q = cards[id] && cards[id].relic; if (!q || id < RID || id >= 220) return false; R.rel = R.rel || [null, null, null]; if (R.rel[q[0]] === q[1]) return true;
    var max = maxHP(); R.rel[q[0]] = q[1]; if (q[1] === "grow") R.grown = 0; if (q[1] === "shield") R.blocked = 0; G.PlayerHP = Math.min(num(G.PlayerHP), maxHP()); if (max !== maxHP() || q[0] === 2) newTicks(); note = { text: RELIC[q[0]].all[q[1]][0] + "! " + about(q[0], q[1]), t: Date.now(), ms: 4200 }; return true;
  }
  /* 75, and half of it more with every one you buy, whatever color: enough to choose, not enough to go through all of them */
  function relicCost(i) {  /* each of the three gets more expensive on its own */
    return Math.round(75 * Math.pow(1.5, num((R.enh || {})[i])) * [1, 1.5, 2][R.world] * (job("plunder") ? .7 : 1) * (1 - Math.min(60, tsum("shop")) / 100)); }

  /* ---------- what they do ---------- */
  function relicDmg() { return (rel("glass") ? 1.6 : 1) * (rel("last") && num(G.PlayerHP) < maxHP() * .3 ? 1.5 : 1) * (rel("rich") ? 1 + Math.min(.4, .02 * Math.floor(cash() / 100)) : 1); }
  function staMax() { return STAMINA * (1 + (rel("third") ? .5 : 0) + (has_t("dash") ? .5 : 0)); }
  function mobOf(a) { var f = null; Object.keys(R.mobs || {}).some(function (i) { if (R.mobs[i].a === a) { f = R.mobs[i]; return true; } }); return f; }
  function tap(q, much) { small++; try { strike(q, much); } finally { small--; } }  /* a hit by an enhancer */
  function hitHook(old) {
    return function (n, a, list) {
      var q = R && R.cls && !small ? mobOf(a) : null; if (!q || q.toy || !alive(q)) return old.apply(this, arguments);
      var now = Date.now(), m = 1, heavy = false, hp = health(q);
      if (q.tired > now) m *= 1.5; m *= perkHit(q); if (q.big) m *= 1 + tsum("boss") / 100; else if (q.elite) m *= 1 + tsum("elite") / 100; if (rel("locked")) { if (R.lock && R.lock.q === q) R.lock.n = Math.min(10, R.lock.n + 1); else R.lock = { q: q, n: 0 }; m *= 1 + .05 * R.lock.n; }
      if (rel("heavy")) { R.hits = num(R.hits) + 1; if (R.hits % 4 === 0) { m *= 2; heavy = true; } }
if (rel("quick") && R.dashed) { if (R.quickOf !== R.dashed && now - R.dashed < 2000) { R.quickOf = R.dashed; R.quick = now; } if (R.quickOf === R.dashed && now - R.quick < 350) m *= 1.5; }  /* everything the first attack hits */
      var v = old.call(this, n, a, m === 1 ? list : (list || []).concat([m])), crit = num(G.dummyCritDmgMulti) > 1; if (!alive(q)) return v; var left = health(q); if (left >= hp) return v;  /* missed */
      if (crit && rel("rush") && now - num(R.rushed) >= 1000) { R.rushed = now; var cd = G.AttackCooldowns.h; Object.keys(cd).forEach(function (t) { if (num(cd[t]) > 1) cd[t] = Math.max(1, num(cd[t]) - 1); }); }
      perkAfter(q); if (heavy) knock(q); if (R.base.name === "Archer" && has_t("a_twin") && Math.random() < (15 + tsum("twin")) / 100) later(90, function () { if (alive(q)) tap(q, .8); }); if (rel("fire") && Math.random() < .1) ignite(q);
      if (rel("finish") && !(q.big) && left < num(q.full) * (R.kind === "tough" && q.key === R.at[1] ? .08 : .15)) { puff(at(q).x, at(q).y - 24); tap(q, left / Math.max(1, A345._customBlock_DungeonStat("DMG")) * 3 + 2); }
      return v;
    };
  }
  function knock(q) {
    if (q.big || q.hidden || q.push || q.leap || q.run) return; var x = q.a.getXCenter(), d = x < pc().x ? -1 : 1, goal = clamp(x + d * 70, Math.min(x, lo(q)), Math.max(x, hi(q))), now = Date.now(); q.push = { x0: x, dx: goal - x, drop: 0, h: 14, t: now, ms: 260 }; q.still = Math.max(q.still || 0, now + 420);
  }
  function ignite(q) {
    var now = Date.now(); if (!alive(q) || now < num(q.burnt)) return; q.burnt = now + 6500; for (var i = 1; i <= 6; i++) later(i * 500, function () {
      if (!alive(q)) return; ember(q); tap(q, 1 / 6); var p = at(q); each(function (z) { if (z !== q && !z.toy && Math.abs(at(z).x - p.x) < 55 && Math.abs(at(z).y - p.y) < 50) ignite(z); }); });
  }
  function fell(q) {  /* a mob has died, whatever killed it */
    var p = at(q), x = p.x, y = p.y; if (rel("chain") && R.state === "fight") later(70, function () { burst(x, y - 24, 95); each(function (z) { if (z !== q && !z.toy && Math.hypot(at(z).x - x, at(z).y - y) < 105) tap(z, 1.5); }); });
    gone_(q, x, y); if (!R.drill && Math.random() < .01 * (1 + luck() / 100) * (has_t("loot") ? 2 : 1) * (job("coins") ? 2 : 1)) loot.push({ x: x, y: y, c: Math.floor(Math.random() * 3), t: Date.now(), room: R.room });
  }
  /* before a hit: true if it is blocked */
  function guarded() {
    if (num(G.TakeDmgTimer) < .01 && perkGuard()) return true;
    var gu = R.guard && R.guard.room === R.room ? R.guard : (R.guard = { room: R.room, n: (has_t("shield") > 0) + (has_t("shield2") > 0) }); if (gu.n > 0 && num(G.TakeDmgTimer) < .01) { gu.n--; R.safe = Math.max(R.safe, Date.now() + 900); var gp = pc(); burstSmall(gp.x, gp.y - 30); gains.push({ s: "Blocked!", c: "#8fc8ff", t: Date.now() }); return true; }
    if (!rel("shield") || Date.now() - num(R.blocked) < 20000 || num(G.TakeDmgTimer) >= .01) return false; R.blocked = Date.now(); R.safe = Math.max(R.safe, Date.now() + 900); var p = pc(); burstSmall(p.x, p.y - 30); gains.push({ s: "Blocked!", c: "#8fc8ff", t: Date.now() }); return true;
  }
  function burstSmall(x, y) { play("263:Nuke", 0, 11, x, y, 1.5, { ms: 35 }); }
  function wounded(hp) {  /* after a hit: hp is what you had before */
    if (num(G.PlayerHP) >= hp) return; harmed(hp); spikes(); var now = Date.now(); R.hitAt = now; if (rel("ghost")) R.safe = Math.max(R.safe, now + 1900);
    var spine = num(G.DungItems.h[34]) > 0 && num(G.DNSM.h.DungeonStats.h.retaliate) / 100; if (spine) { var at_ = pc(); each(function (q) { if (!q.toy && !q.hidden && Math.abs(at(q).x - at_.x) < (q.big ? 190 : 130) && Math.abs(at(q).y - at_.y) < 80) { puff(at(q).x, at(q).y - 22); tap(q, spine); } }); }
    if (num(G.PlayerHP) < .001 && rel("totem") && R.totem !== R.world) { R.totem = R.world; G.PlayerHP = maxHP() / 2; R.safe = Math.max(R.safe, now + 2500); var p = pc(); burst(p.x, p.y - 30, 120); banner = { text: "Not today!", sub: "The Totem saved you. It works again in the next world", t: now }; S.startShakingScreen(.015, .4); reborn(); } saved(); if (R.drill) gymHit(hp);
  }
  function heal(n, tell) {  /* in full decimals: the number on the bar is the only thing that is rounded */
    var max = maxHP(), had = num(G.PlayerHP); if (had <= 0 || had >= max) return 0; if (job("hands")) n *= 1.5; G.PlayerHP = Math.min(max, had + n); n = G.PlayerHP - had; if (tell) gains.push({ n: n, t: Date.now() }); return n;
  }
  function relicTick() {
    var now = Date.now(), dt = clamp((now - num(R.relT || now)) / 1000, 0, .1), p = pc(); R.relT = now; if (R.sta > staMax()) R.sta = staMax();
    if (rel("patience") && R.state === "fight" && now - Math.max(num(R.hitAt), R.moved) > 8000) heal(maxHP() * .01 * dt);
    if (rel("shoulder") && R.dash) { var D = R.dash; D.hit = D.hit || []; each(function (q) { if (q.toy || D.hit.indexOf(q) !== -1 || Math.abs(at(q).x - p.x) > (q.big ? 70 : 40) || Math.abs(at(q).y - p.y) > 45) return; D.hit.push(q); puff(at(q).x, at(q).y - 22); tap(q, .33); if (!q.big) startOver(q); }); }
    loot = loot.filter(function (l) { if (l.room !== R.room) return false; if (R.state !== "clear" && (now - l.t < 350 || Math.abs(l.x - p.x) > 30 || Math.abs(l.y - p.y) > 50)) return true; if (l.c === 9) { heal(maxHP() * (has_t("heart2") ? .2 : .1), true); return false; } found(l.c); return false; });
  }
  function startOver(q) {
    var now = Date.now(); if (q.leap) { q.a.setY(q.y0); q.leap = null; } q.cut = (q.cut | 0) + 1; q.run = null; q.mark = 0; R.acts = R.acts.filter(function (z) { return z.q !== q || now - z.t >= z.warn; }); q.still = Math.max(q.still || 0, now + 350); q.next = Math.max(q.next, now + between(1200, 2000));
  }
  function found(c) { R.drops = R.drops || []; R.drops.push(c); note = { text: "You found " + (c === 1 ? "an " : "a ") + RELIC[c].name + " Enhancer! " + (R.state === "clear" ? "" : "Open it after this map."), t: Date.now(), ms: 3000 }; if (R.state === "clear") openDrops(); }
  function openDrops() { (R.drops || []).forEach(function (c) { R.prizes.push({ c: c, get ids() { return this.got || (this.got = rollRelic(c)); }, text: "Open the " + RELIC[c].name + " Enhancer" }); }); R.drops = []; }
  function relicClear() {  /* a map is done */
    if (rel("grow")) { R.grown = Math.min(15, num(R.grown) + 1); G.PlayerHP = Math.min(maxHP(), num(G.PlayerHP) + 1); }
    if (rel("interest")) { var n = Math.floor(Math.min(cash() * .1, 60 * [1, 2.6, 4.5][R.world])); if (n > 0) { money(n); note = { text: "Interest: +$" + n, t: Date.now(), ms: 2600 }; } } openDrops();
  }
  function paintLoot(g, now) { loot.forEach(function (l) { var c = l.c === 9 ? art("Heart_x1") : gem(l.c); if (c) stamp(g, fitTo(c, 26), l.x, l.y - 4 - Math.abs(Math.sin(now / 300)) * 5, 1, { foot: true }); }); }
  /* the three places at the top, next to your money */
  function relicBar(g, m) {
    var tip = null, L = R.rel || [null, null, null]; [0, 1, 2].forEach(function (c, i) { var x = 118 + i * 38, k = L[c], p = gem(c); g.fillStyle = "#17131f"; g.fillRect(x, 6, 36, 36); g.fillStyle = k ? RELIC[c].c : "#3a3a58"; g.fillRect(x + 2, 8, 32, 32); g.fillStyle = "#1c1b30"; g.fillRect(x + 4, 10, 28, 28); if (p) { g.globalAlpha = k ? 1 : .2; g.drawImage(fitTo(p, 28), x + 4, 10); g.globalAlpha = 1; }
      var wait = k === "shield" ? clamp(1 - (Date.now() - num(R.blocked)) / 20000, 0, 1) : k === "totem" && R.totem === R.world ? 1 : 0; if (wait) { g.fillStyle = "rgba(20,16,32,.78)"; g.fillRect(x + 4, 10, 28, Math.round(28 * wait)); } if (m.x > x && m.x < x + 38 && m.y > 6 && m.y < 42) tip = { x: x, c: c, k: k }; });
    R.relTip = tip; R.jobTip = null; return jobBar(g, m, 3 * 38) + 6;
  }
  function relicTip(g, t) { var k = t.k, now_ = k === "grow" ? " Now +" + num(R.grown) + "." : k === "rich" ? " Now +" + Math.round((Math.min(.4, .02 * Math.floor(cash() / 100))) * 100) + "%." : k === "locked" && R.lock ? " Now +" + 5 * R.lock.n + "%." : k === "totem" ? R.totem === R.world ? " Used up in this world." : " Ready." : ""; g.font = "16px " + FONT; var l = wrapText(g, k ? about(t.c, k) + now_ : "Buy one in the shop, or find one. Mobs drop them with a 1% chance.", 250); plate(g, t.x, 46, 276, 36 + l.length * 18); word(g, k ? RELIC[t.c].all[k][0] : RELIC[t.c].name + " Enhancer", t.x + 12, 68, 18, RELIC[t.c].c, "left"); l.forEach(function (s, i) { word(g, s, t.x + 12, 87 + i * 18, 16, "#ffffff", "left"); }); }
