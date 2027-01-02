
  /* ================= attacks: no mana, longer cooldowns, and every attack has upgrades of its own =================
     cap: how often this attack can get an upgrade, if not as often as the others. cd: seconds. p: what an upgrade of it can be. u: its last one, [name, what it does, how much of each perk it adds] */
  var MAXSTAR = 5, ULT = 6;
  var ATK = {
    POWER_STRIKE: { cd: 6, p: ["big", "dmg", "cd", "burn"], r: [150, 0], u: ["Earthsplitter", "The slash runs along your whole platform", { plat: 1.2, big: 1 }] },
    WHIRL: { cd: 8, p: ["big", "dmg", "more", "twice"], r: [110, 1], u: ["Endless Whirl", "Spins two more times", { twice: 2 }] },
    BEAR_SWIPE: { cd: 11, p: ["big", "dmg", "stun", "cd"], r: [170, 0], u: ["Papa Bear", "A giant claw on both sides that stuns", { big: 2, stun: 2, back: 1 }] },
    AXE_HURL: { cd: 13, p: ["twice", "dmg", "burn", "more"], u: ["Axe Storm", "Two more axes, and all of them fly both ways", { twice: 2, back: 1 }] },
    SHOCKWAVE_SLASH: { cd: 15, p: ["dmg", "back", "stun", "more"], u: ["Tidal Slash", "A second shockwave follows the first", { twice: 1, dmg: 1 }] },
    DAGGERANG: { cd: 13, p: ["twice", "dmg", "big", "back", "more"], u: ["Dagger Dance", "Throws three more daggers", { twice: 3 }] },
    COMBUSTION: { cd: 19, p: ["dmg", "burn", "stun", "cd"], u: ["Supernova", "Explodes twice and sets everything on fire", { twice: 1, burn: 2 }] },
    SERRATED_SWIPE: { cd: 17, p: ["dmg", "heal", "more", "cd"], u: ["Blood Feast", "Slashes twice as long and heals with every kill", { twice: 1, heal: 3 }] },
    KNIGHTLY_DISCIPLE: { cd: 45, p: ["long", "cd", "stun"], u: ["Brothers in Arms", "A second knight joins the fight", { twice: 1, long: 1 }] },
    PIERCING_ARROW: { cd: 7, cap: { twice: 2 }, p: ["dmg", "twice", "more", "back"], u: ["Needle Storm", "Two more arrows, and all of them fly both ways", { twice: 2, back: 1 }] },
    KUNG_FU_KICK: { cd: 9, p: ["dmg", "stun", "big", "cd"], r: [120, 0], u: ["Roundhouse", "Kicks both sides, much further, and stuns", { back: 1, big: 2, stun: 2 }] },
    HOMING_ARROWS: { cd: 16, p: ["more", "dmg", "burn", "cd"], u: ["Arrow Swarm", "Four more arrows", { more: 4 }] },
    MAGIC_SHORTBOW: { cd: 10, p: ["more", "dmg", "cd", "stun"], u: ["Bow Circle", "The bows shoot two more times", { twice: 2 }] },
    "360_NOSCOPE": { cd: 24, p: ["dmg", "cd", "burn", "stun"], u: ["Every Bullet Counts", "Also hits every mob around you for full damage", { all: .8 }] },
    BEAR_TRAP: { cd: 15, p: ["more", "dmg", "stun", "cd"], u: ["Trap Field", "Four more traps", { more: 4, dmg: 1 }] },
    SUPPRESSING_FIRE: { cd: 12, p: ["more", "dmg", "back", "cd"], u: ["Broadside", "Fires a second round", { twice: 1, dmg: 1 }] },
    CANNONBALL: { cd: 16, p: ["dmg", "boom", "cd", "stun"], u: ["Big Bertha", "Two shots with bigger explosions", { twice: 1, boom: 2 }] },
    FIREBOMB: { cd: 32, p: ["more", "dmg", "burn", "cd"], u: ["Carpet Bombing", "Throws a second round of burning bombs", { twice: 1, burn: 1 }] },
    WHALE_WALLOP: { cd: 40, p: ["more", "dmg", "stun", "cd"], u: ["Whale Fall", "Every whale brings a friend", { twice: 1 }] },
    BALLISTA: { cd: 19, p: ["dmg", "more", "twice", "burn"], u: ["Siege Line", "Two more ballistas, one behind you", { twice: 1, back: 1 }] },
    MINI_FIREBALL: { cd: 8, p: ["dmg", "boom", "twice", "burn"], u: ["Fire Barrage", "Two more fireballs, all of them burn", { twice: 2, burn: 1 }] },
    ENERGY_BOLT: { cd: 10, p: ["dmg", "boom", "stun", "cd"], u: ["Overload", "The bolt also strikes every mob around you", { all: .7 }] },
    TELEPORT: { cd: 6, p: ["far", "boom", "stun", "cd"], u: ["Blink Nova", "Blasts everything where you land, and no damage for a second", { boom: 3, safe: 1 }] },
    ICE_SHARDS: { cd: 14, p: ["dmg", "stun", "cd", "boom"], u: ["Deep Freeze", "Freezes much longer and hits every mob around you", { stun: 3, all: .5 }] },
    FLOOR_IS_LAVA: { cd: 15, p: ["more", "dmg", "burn", "cd"], u: ["Eruption", "Two more volcano pairs that burn", { more: 2, burn: 1 }] },
    TORNADO: { cd: 19, p: ["dmg", "more", "twice", "stun"], u: ["Storm Front", "A second tornado goes the other way", { back: 1, more: 1 }] },
    SIZZLING_SKULL: { cd: 17, p: ["more", "dmg", "twice", "burn"], u: ["Skull Party", "Two more skulls", { twice: 2 }] },
    LIGHTNING_BARRAGE: { cd: 16, p: ["dmg", "more", "stun", "cd"], u: ["Thunderstorm", "Lightning also strikes every mob around you", { all: .4 }] },
    AUSPICIOUS_AURA: { cd: 42, p: ["dmg", "cd", "burn", "stun"], u: ["Holy Ground", "Lays down a second aura", { twice: 1, dmg: 1 }] },
    METEOR_SHOWER: { cd: 28, p: ["more", "dmg", "burn", "cd"], u: ["Extinction", "Ten more meteors", { more: 5 }] },
    NACHO_PARTY: { cd: 30, w: 12000, p: ["more", "dmg", "cd", "burn"], u: ["Nacho Fiesta", "A second nacho box joins the party", { twice: 1 }] },
    CHEMICAL_WARFARE: { cd: 24, w: 10000, p: ["dmg", "more", "cd", "stun"], u: ["Pandemic", "Much stronger poison that lasts longer", { dmg: 2, more: 1 }] },
    RADIANT_CHAINBOLT: { cd: 14, p: ["more", "dmg", "twice", "stun"], u: ["Chain Reaction", "A second bolt that bounces even further", { twice: 1, more: 2 }] }
  };
  var CAP = { dmg: 3, cd: 2, more: 3, twice: 1, back: 1, big: 2, burn: 2, stun: 2, boom: 2, heal: 1, long: 2, far: 2 };
  /* the second number of the talent: [one, many, how many an upgrade adds] */
  var MORE = { WHIRL: ["mob hit", "mobs hit", 2], AXE_HURL: ["mob hit", "mobs hit", 2], SHOCKWAVE_SLASH: ["mob hit", "mobs hit", 2], DAGGERANG: ["mob hit", "mobs hit", 2], COMBUSTION: ["mob hit", "mobs hit", 2], SERRATED_SWIPE: ["mob hit", "mobs hit", 1], PIERCING_ARROW: ["mob hit", "mobs hit", 2], HOMING_ARROWS: ["arrow", "arrows", 1], MAGIC_SHORTBOW: ["bow", "bows", 1], BEAR_TRAP: ["trap", "traps", 1], SUPPRESSING_FIRE: ["cannonball", "cannonballs", 2], FIREBOMB: ["mob hit", "mobs hit", 2], WHALE_WALLOP: ["whale", "whales", 2], BALLISTA: ["mob hit", "mobs hit", 2], FLOOR_IS_LAVA: ["volcano pair", "volcano pairs", 1], TORNADO: ["second", "seconds", 1], SIZZLING_SKULL: ["mob hit", "mobs hit", 2], LIGHTNING_BARRAGE: ["mob hit", "mobs hit", 2], METEOR_SHOWER: ["meteor", "meteors", 2], NACHO_PARTY: ["chip a minute", "chips a minute", 12], CHEMICAL_WARFARE: ["second", "seconds", 2], RADIANT_CHAINBOLT: ["bounce", "bounces", 1] };
  var AGAIN = { WHIRL: "spin", AXE_HURL: "axe", DAGGERANG: "dagger", PIERCING_ARROW: "arrow", BALLISTA: "ballista", MINI_FIREBALL: "fireball", TORNADO: "tornado", SIZZLING_SKULL: "skull", RADIANT_CHAINBOLT: "bolt" };
  var COPY = { TORNADO: 420, BALLISTA: 380, WHIRL: 330, SERRATED_SWIPE: 900, COMBUSTION: 650, FIREBOMB: 700, WHALE_WALLOP: 700, NACHO_PARTY: 600, KNIGHTLY_DISCIPLE: 900, AUSPICIOUS_AURA: 200 };  /* how long until the next one of the same comes */
  var GAIN = { AUSPICIOUS_AURA: 3, CHEMICAL_WARFARE: 8 }, asking = 0;  /* talents that are too weak for a run */
  function stars(k) { return (R.lv || {})[k] || 0; }
  function has(k, p) { return num(((R.perks || {})[k] || {})[p]); }
  function perk(k, p) { return has(k, p) + (stars(k) >= ULT ? num(ATK[k].u[2][p]) : 0); }
  function part(k) { var t = String(G.CustomLists.h.TalentDescriptions[talent(k)][0]); return t.indexOf("{%") !== -1 ? 1 : t.indexOf("}%") !== -1 ? 2 : 0; }  /* which of the talent's two numbers is the damage */
  function grown(n, t, v) {
    if (num(t) === 166) { var b = R && R.cls ? perk("DAGGERANG", "big") : 0; return b && n === 1 ? (casting === "DAGGERANG" ? 100 : 200) + 35 * b : v; }  /* Mega Mongorang, IdleOn's own bigger dagger: first the game asks for its size, later for its reach (there 200 is normal) */
    var k = (R.names || {})[t], p; if (!k || !v) return v; p = part(k);
    if (k === "NACHO_PARTY" && n === 1) { if (casting !== k && !asking) return number(k, 2); v = 60; }  /* the box asks for its speed when it comes, and its chips ask the same number for their damage */ if (n === p) return v * (GAIN[k] || 1) * (1 + .25 * perk(k, "dmg")) * (stars(k) >= ULT ? 1 + tsum("ult") / 100 : 1) * (perkOn("glassm") ? 1.25 : 1); if (!p) return n === 1 ? v * (1 + .3 * perk(k, "long")) + 55 * perk(k, "far") : v; return MORE[k] ? v + MORE[k][2] * perk(k, "more") : v;
  }
  function cdOf(k, plus) { return Math.max(2, Math.round(cdRaw(k, plus) * (1 - Math.min(50, tsum("cd")) / 100) * (perkOn("quick") && (combo(k) || stars(k) >= ULT) ? .75 : 1))); }
  function cdRaw(k, plus) { var z = combo(k); if (z) return Math.max(3, Math.round(Math.max.apply(null, [z.q.a, z.q.b].map(function (n) { return (z.q.cd || ATK[n].cd) * (1 - .15 * perk(n, "cd")); })) * (1 - .1 * (z.lv + num(plus))))); return Math.max(3, Math.round(ATK[k].cd * (1 - .15 * (perk(k, "cd") + num(plus))))); }
  function number(k, n) { var t = talent(k), had = G.SkillLevels[t]; if (num(had) < 1) G.SkillLevels[t] = 1; asking++; var v; try { v = num(owner("_customBlock_GetTalentNumber")._customBlock_GetTalentNumber(n, t)); } finally { asking--; } G.SkillLevels[t] = had; return v; }
  function setCosts() { Object.keys(ATK).forEach(function (k) { var d = G.AttackMoveGET.h[k]; if (!d) return; d.h.manaCost = 0; d.h.cooldown = R ? cdOf(k) : ATK[k].cd; }); }
  /* ---------- what a cast does on top ---------- */
  var extra = 0, casting = null;
  function castHook(old) {
    return function (id) {
      var k = R && R.cls && (R.names || {})[num(id)]; if (!k || !ATK[k] || extra) return old.apply(this, arguments); if (combo(k)) return castCombo(k, old, this, arguments);
      var self = this, args = arguments, r = one(k, old, self, args), n = perk(k, "twice") + echoes(), gap = COPY[k] || 190, i; follow(k);
      if (perk(k, "back")) again(90, true); for (i = 1; i <= n; i++) { again(gap * i, false); if (perk(k, "back")) again(gap * i + 90, true); }
      function again(ms, turned) { later(ms, function () { if (!player() || G.PlayerHP <= 0) return; var P = player().behaviors.getBehavior("ActorEvents_20"), d = P._PlayerDirection; if (turned) P._PlayerDirection = 1 - d; try { one(k, old, self, args); } finally { P._PlayerDirection = d; } }); }
      return r;
    };
  }
  function echoes() { if (R.base.name === "Mage" && has_t("m_echo") && Math.random() < (10 + tsum("echo")) / 100) { gains.push({ s: "Echo!", c: "#c08bff", t: Date.now() }); return 1; } if (!rel("echo")) return 0; R.casts = num(R.casts) + 1; if (R.casts % 6) return 0; gains.push({ s: "Echo!", c: "#ffb28f", t: Date.now() }); return 1; }
  function one(k, old, self, args) {  /* cast it once, and make what comes out of it bigger */
    var made = [], make = S.createRecycledActor, big = k === "DAGGERANG" ? 0 : perk(k, "big"), v; casting = k; extra++;
    if (big) S.createRecycledActor = function () { var a = make.apply(this, arguments), l = S.getLastCreatedActor(); if (l) made.push(l); return a; };
    var mob = (G.dummyActor || [])[0]; if (!mob || !mob.behaviors || !mob.behaviors.getBehavior("ActorEvents_1")) { var P0 = pc(), close = near(P0.x, P0.y, 9999)[0]; if (close && G.dummyActor) G.dummyActor[0] = close.a; }  /* the game wants a mob here */
    try { v = old.apply(self, args); if (k === "NACHO_PARTY") party(); } finally { S.createRecycledActor = make; extra--; casting = null; }
    if (big) { later(40, function () { made.forEach(function (a) { if (!a.dead && !a.recycled) a.growTo(a.realScaleX * (1 + .35 * big), a.realScaleY * (1 + .35 * big), .01); }); }); reach(k, big); } return v;
  }
  function pct(k) { var p = part(k); return p ? number(k, p) / 100 : 1; }
  function strike(q, much) { if (!alive(q) || much <= 0) return; var o = owner("_customBlock_CreateDmgPixel"); G.DummyList = [much]; G.dummyActor[0] = q.a; o._customBlock_CreateDmgPixel(1, q.a, G.DummyList); }
  function each(f) { Object.keys(R.mobs || {}).forEach(function (i) { var q = R.mobs[i]; if (alive(q)) f(q, i); }); }
  function reach(k, big) {  /* the bigger swing also hits what the normal one does not get to */
    var r = ATK[k].r; if (!r) return; var hp = {}, p = pc(), d = player().behaviors.getBehavior("ActorEvents_20")._PlayerDirection ? 1 : -1, far = r[0] * (1 + .35 * big); each(function (q, i) { hp[i] = health(q); });
    later(420, function () { each(function (q, i) { var x = (at(q).x - p.x) * (r[1] ? 1 : d); if (hp[i] !== undefined && health(q) >= hp[i] && Math.abs(at(q).y - p.y) < 90 && (r[1] ? Math.abs(x) : x) < far && x > (r[1] ? -far : -10)) strike(q, pct(k)); }); });
  }
  /* the nacho box is one of the game's own pets and would stay for two minutes */
  function party() { var l = G.MapMonstersList || [], a = l[l.length - 1]; later(12000, function () { try { if (!a.dead && !a.recycled && mind(a)._MonsterType === "Pet5") G.MonsterHP[num(mind(a)._MonsterID) | 0] = 0; } catch (e) { /* already gone */ } }); }
  function follow(k) {  /* burn, stun, explosions, healing: for the mobs this cast has hit */
    var burn = perk(k, "burn"), stun = perk(k, "stun"), boom = perk(k, "boom"), heal = perk(k, "heal"), all = perk(k, "all"), plat = perk(k, "plat"), p = pc(), m = pct(k), hp = {}, done = {}, end = Date.now() + (/TRAP|TORNADO|LAVA|METEOR|SKULL|HOMING|DISCIPLE|AURA|FIREBOMB|SWIPE|CHAIN|BOLT|SHARDS|BARRAGE/.test(k) ? 4200 : 1500); if (ATK[k].w) end = Date.now() + ATK[k].w;
    if (k === "TELEPORT") { later(180, function () { var c = pc(), b = boom; if (b || stun) burst(c.x, c.y - 30, 90 + 25 * b); each(function (q) { if (Math.hypot(at(q).x - c.x, at(q).y - c.y) < 110 + 25 * b) { if (b) strike(q, .8 + .5 * b); if (stun) freeze(q, stun); } }); if (perk(k, "safe")) R.safe = Math.max(R.safe, Date.now() + 1000); }); return; }
    if (all) later(420, function () { each(function (q) { if (Math.abs(at(q).x - p.x) < 480 && Math.abs(at(q).y - p.y) < 270) { burst(at(q).x, at(q).y - 26, 40); strike(q, m * all); } }); });
    if (plat) later(220, function () { var n = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0; each(function (q) { if ((q.node | 0) === n || Math.abs(at(q).y - p.y) < 30) { burst(at(q).x, at(q).y - 14, 46); strike(q, m * plat); } }); });
    if (!(burn || stun || boom || heal)) return; each(function (q, i) { hp[i] = health(q); });
    (function look() {
      Object.keys(hp).forEach(function (i) { var q = R.mobs[i]; if (!q || done[i]) return; var now = q.dead || !alive(q) ? 0 : health(q); if (now >= hp[i]) return; done[i] = 1;
        if (heal && !now && Math.random() < .35 * heal) { G.PlayerHP = Math.min(A345._customBlock_DungeonStat("HP"), num(G.PlayerHP) + 1); }
        if (stun && now) freeze(q, stun); if (burn && now) times2(4, 500, function () { if (alive(q)) { ember(q); strike(q, m * .09 * burn); } });
        if (boom) { var x = at(q).x, y = at(q).y; burst(x, y - 24, 60 + 24 * boom); each(function (z) { if (z !== q && Math.hypot(at(z).x - x, at(z).y - y) < 70 + 30 * boom) strike(z, m * .3 * boom); }); } });
      if (Date.now() < end) later(120, look);
    })();
  }
  function times2(n, gap, f) { for (var i = 1; i <= n; i++) later(gap * i, f); }
  function freeze(q, n) { var t = (q.big ? .35 : 1) * (600 + 500 * n), now = Date.now(); if (q.big && now < (q.free || 0)) return; q.free = now + 6000; q.stun = now + t; q.next = Math.max(q.next, now + t + 300); q.still = Math.max(q.still || 0, now + t); q.mark = 0; q.run = null; q.a.setXVelocity(0); }

  /* ---------- upgrades: which one a card offers, and what it says ---------- */
  function pool(r) { var c = R.cls; return Object.keys(c.a).filter(function (k) { if (!IDS[k] || spent(k) || !canGrow(k)) return false; var L = stars(k); return L ? L < ULT : R.attacks.length < 6 && c.a[k] <= r; }); }
  function pickAttack(l) { var c = R.cls, ours = l.filter(function (k) { return (R.mine || []).indexOf(k) !== -1; }); if (ours.length && Math.random() < .35) return pick(ours); var miss = missing().filter(function (k) { return l.indexOf(k) !== -1; }); if (miss.length && Math.random() < .6) return pick(miss); var neu = l.filter(function (k) { return !stars(k); }).sort(function (a, b) { return c.a[b] - c.a[a]; }).slice(0, 3), old = l.filter(function (k) { return stars(k); }); return pick(neu.length && (!old.length || Math.random() < (R.attacks.length < 3 ? .65 : .4)) ? neu : old); }
  function nextPerk(k) { var l = ATK[k].p.filter(function (p) { return has(k, p) < ((ATK[k].cap || {})[p] || CAP[p]); }), fresh_ = l.filter(function (p) { return !has(k, p); }); return pick(fresh_.length && Math.random() < .7 ? fresh_ : l); }
  function lines(k, L, p) {  /* the text on a card: [words, colour] */
    var o = [], pt = part(k), d = Math.round(pct(k) * 100), good = "#7dffa0", grey = "#c3c9e2";
    if (L === 1) { o.push([TELL[k], "#ffffff"]); if (pt) o.push(["Damage " + d + "%", grey]); if (MORE[k]) { var m0 = Math.round(number(k, 3 - pt)); o.push([m0 + " " + MORE[k][m0 === 1 ? 0 : 1], grey]); } o.push(["Cooldown " + cdOf(k) + " sec. No mana.", grey]); return o; }
    o.push([L === ULT ? "ULTIMATE: " + ATK[k].u[1] + "." : "Upgrade " + (L - 1) + " of 4", L === ULT ? "#ffb347" : grey]);
    return o;
  }
  /* everything about an attack as [name, value], to compare it before and after an upgrade */
  function snap(k) {
    var o = facts(k).map(function (f) { return [f[0] === "Damage" ? "Damage" : f[0], f[0] === "Damage" ? Math.round(pct(k) * 100) + "%" : f[1]]; }), n;
    if ((n = perk(k, "twice"))) o.push([AGAIN[k] ? AGAIN[k].charAt(0).toUpperCase() + AGAIN[k].slice(1) + (AGAIN[k] === "ballista" ? "s" : "s") : "Times", String(1 + n)]); if (perk(k, "back")) o.push(["Direction", "both"]); if ((n = perk(k, "big"))) o.push(["Size", 100 + 35 * n + "%"]);
    if ((n = perk(k, "burn"))) o.push(["Burn", 36 * n + "%"]); if ((n = perk(k, "stun"))) o.push(["Stun", (.6 + .5 * n).toFixed(1) + " sec"]); if ((n = perk(k, "boom"))) o.push(["Explosion", (k === "TELEPORT" ? 80 + 50 * n : 30 * n) + "%"]); if ((n = perk(k, "heal"))) o.push(["Heal on kill", Math.min(100, 35 * n) + "%"]); if ((n = perk(k, "all"))) o.push(["Everyone near", Math.round(pct(k) * n * 100) + "%"]); if ((n = perk(k, "plat"))) o.push(["Whole platform", Math.round(pct(k) * n * 100) + "%"]); if (perk(k, "safe")) o.push(["No damage", "1 sec"]); return o;
  }
  var NONE = { Direction: "forward", Size: "100%", Times: "1" };
  function compare(k, L, p) {  /* [name, before, after] */
    var was = snap(k), lv = R.lv[k], had = has(k, p), now; if (p) R.perks[k][p] = had + 1; R.lv[k] = L; now = snap(k); R.lv[k] = lv; if (p) { if (had) R.perks[k][p] = had; else delete R.perks[k][p]; }
    return now.map(function (n) { var b = was.filter(function (w) { return w[0] === n[0]; })[0]; return [n[0], b ? b[1] : NONE[n[0]] || (/s$/.test(n[0]) && /^\d+$/.test(n[1]) ? "1" : "none"), n[1]]; });
  }
  var PERK = {
    dmg: function (k, n) { return "+" + 25 * n + "% damage"; }, cd: function (k, n) { return "Cooldown -" + 15 * n + "%"; }, more: function (k, n) { return "+" + MORE[k][2] * n + " " + MORE[k][1]; },
    twice: function (k, n) { return AGAIN[k] ? (n > 1 ? n + " more " + AGAIN[k] + "s" : "One more " + AGAIN[k]) + " every time" : "Happens twice"; }, back: function () { return "Also goes the other way"; }, big: function (k, n) { return 35 * n + "% bigger, and reaches further"; },
    burn: function (k, n) { return "Burns: " + 36 * n + "% more damage in 2 sec"; }, stun: function (k, n) { return "Stuns for " + (.6 + .5 * n) + " sec"; }, boom: function (k, n) { return k === "TELEPORT" ? "Explodes where you land" : "Explodes: " + 30 * n + "% damage to mobs around it"; },
    heal: function (k, n) { return "Kills have a " + Math.min(100, 35 * n) + "% chance to heal 1 HP"; }, long: function (k, n) { return "Lasts " + 30 * n + "% longer"; }, far: function (k, n) { return "Goes " + 55 * n + " pixels further"; }
  };
  var IDS = {};  /* card number of every attack */
  function attackCard(k) {
    if (combo(k)) return comboUp(k); var L = stars(k) + 1, p = L > 1 && L < ULT ? nextPerk(k) : null; R.offers = R.offers || {}; R.offers[k] = p;
    card(IDS[k], L === ULT ? ATK[k].u[0].replace(/ /g, "_") : nice(k), L === ULT ? 4 : Math.min(3, R.cls.a[k] + (L > 3 ? 1 : 0)), "_", asset("UISkillIcon" + talent(k))); cards[IDS[k]].text = lines(k, L, p); if (L === 1 && missing().indexOf(k) !== -1) cards[IDS[k]].text.push(["Piece of a mega attack!", "#ffd24a"]); cards[IDS[k]].rows = L > 1 ? compare(k, L, p) : null; return IDS[k];
  }
  function learn(k, p) {
    var t = talent(k); R.lv = R.lv || {}; R.names = R.names || {}; R.perks = R.perks || {}; R.names[t] = k; if (combo(k)) { combo(k).lv++; note = { text: combo(k).q.n + ": +25% damage, faster again", t: Date.now(), ms: 3200 }; setCosts(); return; } if (R.lv[k]) { p = p || (R.offers || {})[k]; R.lv[k]++; if (R.lv[k] < ULT) { p = p || nextPerk(k); R.perks[k][p] = has(k, p) + 1; }
      note = { text: R.lv[k] >= ULT ? ATK[k].u[0] + "! " + ATK[k].u[1] : nice(k).replace(/_/g, " ") + ": " + PERK[p](k, has(k, p)), t: Date.now(), ms: 3200 }; setCosts(); return; }
    R.lv[k] = 1; R.perks[k] = {}; if (!R.drill && has_t("m_" + k)) { var mp = nextPerk(k); R.lv[k] = 2; R.perks[k][mp] = 1; } R.attacks.push(k); G.SkillLevels[t] = 1; setCosts(); for (var q = 0; q < G.AttackLoadout.length; q++) { var l = G.AttackLoadout[q]; if (l.map(String).indexOf(String(t)) !== -1) return; for (var i = 0; i < l.length; i++) if (l[i] === "Null") { l[i] = t; return; } }
  }
  /* ---------- the page that says what everything does ---------- */
  function facts(k) {
    var pt = part(k), o = [], D = A345._customBlock_DungeonStat("DMG"), d = pct(k), base = d / (1 + .25 * perk(k, "dmg")), cd = cdOf(k);
    if (pt) o.push(["Damage", Math.round(d * 100) + "%  (about " + Math.max(1, Math.round(D * d)) + ")", d > base + .001 ? "was " + Math.round(base * 100) + "%" : ""]);
    if (MORE[k]) { var m = Math.round(number(k, 3 - pt)), add = MORE[k][2] * perk(k, "more"); o.push([MORE[k][1].charAt(0).toUpperCase() + MORE[k][1].slice(1), String(m), add ? "was " + (m - add) : ""]); }
    if (!pt) { var v = number(k, 1), z = (v - 55 * perk(k, "far")) / (1 + .3 * perk(k, "long")); o.push([k === "TELEPORT" ? "Distance" : "Lasts", (k === "TELEPORT" ? Math.round(v) + " pixels" : v.toFixed(1) + " sec"), v > z + .01 ? "was " + (k === "TELEPORT" ? Math.round(z) : z.toFixed(1)) : ""]); }
    o.push(["Cooldown", cd + " sec", cd < ATK[k].cd ? "was " + ATK[k].cd : ""]); return o;
  }
  function wrapText(g, s, max) { var out = [], cur = ""; String(s).split(" ").forEach(function (w) { if (cur && g.measureText(cur + w).width > max) { out.push(cur.trim()); cur = ""; } cur += w + " "; }); out.push(cur.trim()); return out; }
  function sheet(g, k, x, y, w) { if (combo(k)) return comboSheet(g, k, x, y, w);  /* one attack: icon, stars, numbers, upgrades. Gives back its height */
    var h = 128; plate(g, x, y, w, h); var ic = art("UISkillIcon" + talent(k)); if (ic) g.drawImage(fitTo(ic, 44), x + 10, y + 10); var L = stars(k); fitWord(g, L >= ULT ? ATK[k].u[0] : nice(k).replace(/_/g, " "), x + 62, y + 28, 21, L >= ULT ? "#ffb347" : "#ffffff", w - 74, "left");
    for (var s = 0; s < 4; s++) star(g, x + 69 + s * 13, y + 42, 6, s < L - 1 ? "#ffe27a" : "#3a3a58"); star(g, x + 69 + 4 * 13 + 4, y + 42, 7, L >= ULT ? "#ff9a3d" : "#3a3a58");
    fitWord(g, TELL[k], x + 146, y + 47, 15, "#aab1d0", w - 158, "left");
    facts(k).forEach(function (f, i) { word(g, f[0], x + 12, y + 72 + i * 17, 16, "#aab1d0", "left"); var a = 108; word(g, f[1], x + a, y + 72 + i * 17, 16, f[2] ? "#7dffa0" : "#ffffff", "left"); if (f[2]) { g.font = "16px " + FONT; word(g, f[2], x + a + 8 + g.measureText(f[1]).width, y + 72 + i * 17, 14, "#8089ad", "left"); } });
    var l = Object.keys((R.perks || {})[k] || {}).filter(function (p) { return !/^(dmg|cd|more|far|long)$/.test(p); }).map(function (p) { return PERK[p](k, has(k, p)); }); if (L >= ULT) l.unshift(ATK[k].u[1]);
    fitWord(g, l.length ? l.join(". ") + "." : L < 2 ? "Take it again to upgrade it." : "", x + 12, y + h - 7, 15, l.length ? "#7dffa0" : "#8089ad", w - 24, "left"); return h;
  }
  function paintBook(g) {
    g.fillStyle = "rgba(12,10,24,.82)"; g.fillRect(0, 0, 960, 474); word(g, "Your attacks", 480, 40, 34, "#ffffff"); R.attacks.forEach(function (k, i) { sheet(g, k, i % 2 ? 486 : 34, 58 + (i >> 1) * 136, 440); }); var x = art("DungRNGclose"); if (x) g.drawImage(x, 912, 14);
  }
