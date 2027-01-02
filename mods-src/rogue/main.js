// @name        IdleOn Roguelike
// @description IdleOn as a roguelike: pick a class, start with nothing, clear real maps with your real character, choose your way between easy and extreme maps, take an item after each, spend your cash in the shop, beat three bosses. The character screen shows the three classes: choose one and press PLAY.
// @version     0.14.0
// @author      Timofly & Claude lol
/* Runs inside IdleOn on IdleOn's own dungeon rules (own health, damage, item cards). Everything on screen is read from your running game.
   Your own characters are never loaded: the game only gets three fresh ones, and nothing they do is saved. Untick the mod to play your own. Font: Jersey 15, SIL Open Font License. */
(function () {
  "use strict";
  /* ---------- our own clock: one frame is never longer than 50 ms. When the computer hangs, time stands still, and nothing piles up to hit all at once ---------- */
  var REAL = window.Date, lag = 0, seen_ = 0, soon = [], STEP = 50, Date = { now: function () { return REAL.now() - lag; } };
  function tick() {
    var t = REAL.now(), gap = t - seen_; seen_ = t; if (R && R.state !== "travel" && gap > STEP) lag += gap - STEP; if (!soon.length) return; var now = Date.now(), due = soon.filter(function (q) { return q.t <= now; }); if (!due.length) return;
    soon = soon.filter(function (q) { return q.t > now; }); due.sort(function (a, b) { return a.t - b.t; }).forEach(function (q) { q.f(); });
  }
  function steady() {  /* the game itself gets the same: it would catch up on 200 ms */
    var old = E.postUpdate; E.postUpdate = function () { if (R && R.state !== "travel" && this.acc > STEP) this.acc = STEP; return old.apply(this, arguments); };
  }
  var api = null, C, S, E, G, A124, A345, A266, A189, A12, BD, ready = false, R = null;
  function num(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function smap(o) { var m = new C["haxe.ds.StringMap"](); Object.keys(o || {}).forEach(function (k) { m.h[k] = o[k]; }); return m; }
  var owners = {}; function owner(f) { if (!owners[f]) Object.keys(C).forEach(function (k) { if (C[k] && typeof C[k][f] === "function") owners[f] = C[k]; }); return owners[f]; }
  function user() { return G.UserInfo[0]; }
  function player() { return G.OtherPlayers && G.OtherPlayers.h[user()]; }
  function hud() { return G.PixelHelperActor[9].behaviors.getBehavior("ActorEvents_498"); }
  function mind(a) { return a.behaviors.getBehavior("ActorEvents_1"); }
  function later(ms, f) { var r = R, id = R && R.room; soon.push({ t: Date.now() + ms, f: function () { if (r === R && (!R || R.room === id)) try { f(); } catch (e) { fail(e); } } }); }
  function fail(e) { api.log("roguelike", e && e.stack || e); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function between(a, b) { return a + (b - a) * Math.random(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ================= worlds ================= */
  /* [map number in IdleOn, the mob that lives there] */
  var WORLDS = [
    { name: "Blunder Hills", maps: [[1, "mushG"], [2, "frogG"], [14, "beanG"], [16, "slimeG"], [24, "carrotO"], [26, "goblinG"], [18, "acorn"], [27, "plank"]], tough: [[28, "frogBIG"], [8, "poopBig"]], boss: [17, "frogGR"] },
    { name: "YumYum Desert", maps: [[51, "jarSand"], [52, "mimicA"], [53, "crabcake"], [57, "coconut"], [58, "sandcastle"], [60, "potato"], [62, "steak"], [63, "moonman"], [64, "sandgiant"]], tough: [[59, "pincermin"], [58, "cactus"]], boss: [64, "snakeZ"] },
    { name: "Frostbite Tundra", maps: [[101, "sheep"], [103, "flake"], [104, "stache"], [105, "bloque"], [107, "snowball"], [108, "penguin"], [109, "thermostat"], [110, "glass"], [111, "snakeB"], [112, "speaker"]], tough: [[106, "mamoth"], [113, "iceknight"]], boss: [117, "iceBossZ"] }
  ];
  var ROOMS = 6;  /* maps in a world, the last one is the boss */
  /* ================= classes and their attacks: IdleOn's own talents ================= */
  var CLASSES = [
    { name: "Warrior", kind: "Sword", id: 7, hp: 18, might: 1.05, weapon: "DungWeaponSwordA4", icon: "EquipmentSword1", d: "Up close, with a big swing", first: "POWER_STRIKE", firsts: ["POWER_STRIKE"], a: { POWER_STRIKE: 0, WHIRL: 0, BEAR_SWIPE: 1, AXE_HURL: 1, SHOCKWAVE_SLASH: 2, DAGGERANG: 2, COMBUSTION: 3, SERRATED_SWIPE: 3, KNIGHTLY_DISCIPLE: 4 } },
    { name: "Archer", kind: "Bow", id: 19, hp: 15, might: 1.2, weapon: "DungWeaponBowA4", icon: "EquipmentBows1", d: "Fast shots from far away", first: "PIERCING_ARROW", firsts: ["PIERCING_ARROW"], a: { PIERCING_ARROW: 0, KUNG_FU_KICK: 0, HOMING_ARROWS: 1, MAGIC_SHORTBOW: 1, "360_NOSCOPE": 2, BEAR_TRAP: 2, SUPPRESSING_FIRE: 2, CANNONBALL: 3, FIREBOMB: 3, WHALE_WALLOP: 4, BALLISTA: 4, NACHO_PARTY: 4 } },
    { name: "Mage", kind: "Wand", id: 31, hp: 15, might: 1.35, weapon: "DungWeaponWandA4", icon: "EquipmentWands1", d: "Slow magic and the loudest attacks", first: "MINI_FIREBALL", firsts: ["MINI_FIREBALL"], a: { MINI_FIREBALL: 0, ENERGY_BOLT: 0, TELEPORT: 1, ICE_SHARDS: 1, FLOOR_IS_LAVA: 2, TORNADO: 2, SIZZLING_SKULL: 2, LIGHTNING_BARRAGE: 3, AUSPICIOUS_AURA: 3, METEOR_SHOWER: 4, RADIANT_CHAINBOLT: 4, CHEMICAL_WARFARE: 4 } }
  ];
  function talent(n) { return G.CustomLists.h.TalentIconNames.indexOf(n); }
  function nice(n) { return n.split("_").map(function (w) { return w.charAt(0) + w.slice(1).toLowerCase(); }).join("_"); }

  /* ================= pictures made on the spot ================= */
  function cv(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function toCanvas(bd) { var c = cv(bd.width, bd.height); C["lime._internal.graphics.ImageCanvasUtil"].convertToCanvas(bd.image); c.getContext("2d").drawImage(bd.image.buffer.__srcCanvas || bd.image.get_src(), 0, 0); return c; }
  function asset(n) { try { return toCanvas(C["openfl.utils.Assets"].getBitmapData("assets/data/" + n + ".png", false)); } catch (e) { return null; } }
  function mobPic(key) {
    var h = C["com.stencyl.Data"].get().resources.get(2).animations.h, a = null; Object.keys(h).some(function (i) { if (h[i].animName === key) { a = h[i]; return true; } }); if (!a) return null; if (!a.graphicsLoaded) a.loadGraphics(); return trim(toCanvas(a.frames[0]));
  }
  function trim(c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, x0 = 999, x1 = 0, y0 = 999, y1 = 0; for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } if (x1 <= x0) return c; var o = cv(x1 - x0, y1 - y0); o.getContext("2d").drawImage(c, -x0, -y0); return o; }
  function fitNew(c, size) { var o = cv(size, size), g = o.getContext("2d"); if (!c) return o; var k = Math.min(size / c.width, size / c.height); if (k > 1) k = Math.floor(k); g.imageSmoothingEnabled = k < 1; g.drawImage(c, Math.round((size - c.width * k) / 2), Math.round((size - c.height * k) / 2), c.width * k, c.height * k); return o; }
  /* the same icon in the same size is only made once. Making it again in every frame kept the browser busy throwing them away, and that stopped the game for up to half a second */
  var fitted = new WeakMap(); function fitTo(c, size) { if (!c) return fitNew(c, size); var m = fitted.get(c); if (!m) fitted.set(c, m = {}); return m[size] || (m[size] = fitNew(c, size)); }
  function show(im, bd) { (im.img || im).set_bitmapData(bd); }

  /* ================= our own cards in IdleOn's dungeon window =================
     numbers from 100 are attacks, from 230 weapons and armor. A card: [name, what, per level, rarity, text, next, base, max] */
  var cards = {};
  function card(id, name, rarity, text, pic) {
    G.CustomMaps.h.DungItems.h[id] = [name, "_", "0", "" + rarity, text, "_", "0", "1"]; G.DungUpg[0][id] = 0; cards[id] = { pic: pic, a: null, b: null };
  }
  function wrapImages() {
    var old = A124._customBlock_addImgInst;
    A124._customBlock_addImgInst = function (n) {
      var m = /^DungItems(B?)(\d+)\.png$/.exec(n), q = m && cards[m[2]]; if (!q) return old.apply(this, arguments);
      var im = old.call(this, "Blank.png"), k = m[1] ? "b" : "a"; q[k] = q[k] || BD.fromCanvas(fitNew(q.pic, m[1] ? 84 : 34), true); show(im, q[k]); return im;
    };
  }
  function askCards(ids, done, must) { R.ask = { ids: ids, done: done, must: must, had: ids.map(function (i) { return num(G.DungItems.h[i]); }), t: Date.now(), open: false }; }
  function menuOpen() { return num(G.MenuType) !== 0 && num(G.MenuType) !== 6; }  /* 6 is the attack bar */
  function askTick() {
    var q = R.ask, B; if (!q || !player()) return; try { B = hud(); } catch (e) { return; }
    if (!q.open) { if (Date.now() - q.t < 60 || num(B._GenINFO[10]) !== 0) return; if (menuOpen()) { if (Date.now() - q.t < 4000) return; G.MenuType = 0; G.MenuType2 = 0; } if (num(B._GenINFO[24]) !== -1) B._GenINFO[24] = -1; B._GenINFO[44] = null; B._GenINFO[11] = q.ids.slice(); B._GenINFO[9] = q.ids.length; B._GenINFO[10] = 1; q.open = true; q.t = Date.now(); return; }
    var got = -1; q.ids.forEach(function (id, i) { if (num(G.DungItems.h[id]) > q.had[i]) got = i; });
    if (got !== -1) { R.ask = null; if (q.ids[got] >= 200) delete G.DungItems.h[q.ids[got]]; q.done(q.ids[got]); return; }
    if (num(B._GenINFO[10]) === 0 && Date.now() - q.t > 500) { if (q.must) { q.open = false; q.t = Date.now() + 500; } else { R.ask = null; q.done(null); } }
  }

  /* ================= a run ================= */
  var CLEAN = ["Defence", "STR", "WIS", "AGI", "LUK", "Weapon_Power", "Reach", "Speed", "Power", "UQ1txt", "UQ1val", "UQ2txt", "UQ2val", "Upgrade_Slots_Left"];
  function noStats() { var m = {}; CLEAN.forEach(function (k) { m[k] = 0; }); return smap(m); }
  var NEWGAME = "NEWGAMEDATA";  /* newgame.json: what the game saves for a brand new character */
  /* The game gets three fresh characters instead of the ones in the save. The launcher's save server keeps nothing they do. */
  function fresh(save) {
    if (!save.names.length || !save.data.Lv0_0) save.data = NEWGAME;  /* nobody has played here yet: start from an empty new game */
    var d = save.data, out = { names: CLASSES.map(function (c) { return c.name; }), data: d }, from = {}, now = Date.now() / 1000;
    Object.keys(d).forEach(function (k) { var q = /^(.+)_(\d+)$/.exec(k); if (!q || q[1] === "ObolInvMAP") return;  /* that one belongs to the account */
      if (q[2] === "0") from[q[1]] = d[k]; delete d[k]; });
    function same(l, v) { return (l || []).map(function () { return v; }); }
    function rows(l, v) { return (l || []).map(function (o) { var q = {}; Object.keys(o).forEach(function (k) { q[k] = k === "length" ? o[k] : v; }); return q; }); }
    function text(t, f) { try { return JSON.stringify(f(JSON.parse(t))); } catch (e) { return t; } }
    function zero(o) { Object.keys(o).forEach(function (k) { o[k] = 0; }); return o; }
    if (d.OptLacc) [48, 37, 71, 72, 73].forEach(function (n) { d.OptLacc[n] = 0; });  /* no clocks, no guild, no dungeon rank and credits */
    var own_ = save.mods && save.mods.roguelike && save.mods.roguelike.data, snd = own_ && own_.snd; if (snd && d.OptLacc) snd.forEach(function (v, n) { d.OptLacc[50 + n] = v; });  /* the volume from the last run */
    d.StarSg = typeof d.StarSg === "string" ? "{}" : {}; ["AchieveReg", "SteamAchieve"].forEach(function (k) { var one = function (l) { return same(l, -1); }; if (d[k]) d[k] = typeof d[k] === "string" ? text(d[k], one) : one(d[k]); });  /* no achievement pop-ups during a run */
    if (d.Divinity) { var gods = function (l) { for (var i = 12; i < 24; i++) if (l[i] !== undefined) l[i] = -1; return l; }; d.Divinity = typeof d.Divinity === "string" ? text(d.Divinity, gods) : gods(d.Divinity); }
    CLASSES.forEach(function (c, i) {
      var f = JSON.parse(JSON.stringify(from)); f.CharacterClass = c.id; f.CurrentMap = 1; f.AFKtarget = "Nothing"; f.PTimeAway = now / 1000; f.Money = 0; f.BuffsActive = [];
      f.EquipOrder = rows(f.EquipOrder, "Blank"); f.EquipQTY = rows(f.EquipQTY, 0); if (f.EquipOrder[0]) { f.EquipOrder[0]["1"] = c.weapon; f.EquipQTY[0]["1"] = 1; }
      ["EMm0", "EMm1"].forEach(function (k) { f[k] = text(f[k], function (o) { Object.keys(o).forEach(function (n) { zero(o[n]); }); return o; }); });
      f.InventoryOrder = (f.InventoryOrder || []).map(function (v) { return v === "LockedInvSpace" ? v : "Blank"; }); f.ItemQTY = same(f.ItemQTY, 0); f.IMm = "{}"; f.CardEquip = same(f.CardEquip, "B"); f.CSetEq = "{}";
      f.Lv0 = (f.Lv0 || []).map(function (v, n) { return num(v) > 1 ? n ? 10 : 1 : v; });  /* skills at 10, or the tutorial starts to explain the game */
      f.Exp0 = same(f.Exp0, 0); f.SL = text(f.SL, zero); f.SLpre = text(f.SLpre, zero); f.Prayers = text(f.Prayers, function (l) { return same(l, -1); }); f.PVtStarSign = "_,";  /* no star sign: an empty text would be sign number 0, The Buff Guy */
     
      ["AttackLoadout", "AttackLoadoutpre"].forEach(function (k) { f[k] = text(f[k], function (l) { return l.map(function (q) { return same(q, "Null"); }); }); });
      Object.keys(f).forEach(function (k) { d[k + "_" + i] = f[k]; });
    });
    return out;
  }
  function takeOver() {
    var I = window.__idleonSave; if (!I) { setTimeout(takeOver, 5); return; }
    if (!I.disguise) return;  /* an older launcher: without its protection there is no run */
    var quick = false; try { for (var i = 0; i < localStorage.length; i++) if (/mySave$/.test(localStorage.key(i))) quick = true; if (quick) localStorage.clear(); } catch (e) { /* nothing stored */ }
    if (quick) { location.reload(); return; }  /* the game had its quick copy of the real save: again without it */
    I.disguise(fresh, "roguelike"); safe = true; var set = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { if (/mySave$/.test(k)) return; return set.apply(this, arguments); };
  }
  var safe = false, note = null;
  function begin(cls) {
    R = { world: 0, step: 0, room: 0, kills: 0, cls: null, attacks: [], safe: 0, t0: Date.now(), waves: null, ask: null, item: 0, prizes: [], log: [], gid: 230, diff: store().diff, rerolls: 1, earned: 0 };
    /* start at zero: no gear, no talents, no dungeon levels, no cards */
    var i; for (i = 12; i < 21; i++) if (i !== 13) G.NONdummies[i] = 0; [0, 1, 2].forEach(function (p) { for (i = 0; i < G.EquipmentOrder[p].length; i++) { G.EquipmentOrder[p][i] = "Blank"; G.EquipmentQuantity[p][i] = 0; if (G.EquipmentMap[p] && G.EquipmentMap[p][i]) G.EquipmentMap[p][i] = noStats(); } });
    for (i = 0; i < G.InventoryOrder.length; i++) if (G.InventoryOrder[i] !== "LockedInvSpace") { G.InventoryOrder[i] = "Blank"; G.ItemQuantity[i] = 0; }
    for (i = 0; i < G.SkillLevels.length; i++) G.SkillLevels[i] = 0; G.AttackLoadout.forEach(function (l) { for (var j = 0; j < l.length; j++) l[j] = "Null"; });
    G.DungUpg[0] = G.DungUpg[0].map(function () { return 0; }); [1, 3, 4, 5].forEach(function (k) { G.DungUpg[k] = G.DungUpg[k].map(function () { return 0; }); }); G.DungUpg[2] = G.DungUpg[2].map(function () { return -1; });
    G.DungItems = smap({}); G.BuffsActive = []; G.PlayerAutoMoveTOGGLE = 0; G.OptionsList[1] = 0; vals = null; tables(); makeCards(); if (drill) { drill = false; R.drill = true; R.pick = cls; go({ m: [50, "mushG"], kind: "camp", d: 0, twist: null }); return; } if (has_t("bank")) R.cash = 60 + tsum("bank"); R.pick = cls; go({ m: pick(WORLDS[0].maps.slice(0, 2)), kind: "map", d: 0, prize: "weapon", twist: null });
  }
  var TELL = { POWER_STRIKE: "A heavy slash forward.", WHIRL: "Swing your weapon around you and hit everything close.", BEAR_SWIPE: "A big ol' bear claw swipes everything in front of you.", AXE_HURL: "Throw an axe in an arc.", SHOCKWAVE_SLASH: "A slash that sends a shockwave forward.", DAGGERANG: "Throw a dagger which comes right back to you.", COMBUSTION: "Explode, and hit everything near you.", SERRATED_SWIPE: "Slash over and over.", KNIGHTLY_DISCIPLE: "A knight fights beside you and makes shockwaves.",
    PIERCING_ARROW: "An arrow that goes through mobs.", KUNG_FU_KICK: "Kick nearby mobs away from you.", HOMING_ARROWS: "Arrows fly up and find their mobs on their own.", MAGIC_SHORTBOW: "Magic bows shoot at your target and mobs near it.", "360_NOSCOPE": "Massive damage, split between all mobs you can see.", BEAR_TRAP: "Lay down traps that snap at whoever steps in.", SUPPRESSING_FIRE: "Fire off a spread of small cannonballs.", CANNONBALL: "A large cannonball that also explodes.", FIREBOMB: "Recklessly throw bombs around you.", WHALE_WALLOP: "Whales land on nearby mobs with a mega splash.", BALLISTA: "A giant ballista fires for you.",
    NACHO_PARTY: "A nacho box that launches cheesy chips at mobs.", CHEMICAL_WARFARE: "Drop canisters that poison mobs near you.",
    MINI_FIREBALL: "A fireball that explodes when it hits.", ENERGY_BOLT: "Your next hit strikes with a bolt of energy.", TELEPORT: "Move forward instantly. Great to dodge.", ICE_SHARDS: "Your next hit freezes all nearby mobs.", FLOOR_IS_LAVA: "Volcanos erupt around you.", TORNADO: "A tornado that hurts everything it touches.", SIZZLING_SKULL: "A skull that bounces around.", LIGHTNING_BARRAGE: "Your next hit calls down lightning.", AUSPICIOUS_AURA: "An aura that heals you and hurts mobs.", METEOR_SHOWER: "It rains meteors.", RADIANT_CHAINBOLT: "A bolt that bounces from mob to mob." };
  function makeCards() {
    var n = 100; CLASSES.forEach(function (c) { Object.keys(c.a).forEach(function (k) { var t = talent(k); if (t < 0) return; IDS[k] = n; card(n, nice(k), c.a[k], "_", asset("UISkillIcon" + t)); n++; }); }); setCosts();
  }
  /* health, damage and money of every mob in a run */
  /* IdleOn's own dungeon items: the strong ones come later and give less. [rarity, new number] */
  var RARER = { 0: [0], 1: [1, 2], 3: [0], 4: [0], 5: [0, 10], 6: [0], 7: [0], 9: [0], 11: [2, 11], 12: [2, 18], 16: [1, 18], 20: [1, 25], 21: [1, 11], 22: [3, 18], 23: [1, 20], 24: [1, 25], 26: [2, 25], 28: [2], 29: [3], 30: [1], 31: [3, 25], 33: [3, 2], 34: [2, 100], 39: [3], 40: [4], 42: [4, 20], 45: [4, 150], 46: [4, 110] };
  /* what some of them say: in a run they do something a little different than in the real dungeon */
  var SAYS = { 5: "Drop_Rate_+{%._Rarer_cards_come_up_more_often,_and_mobs_drop_more.", 23: "+{%_Drop_Rate_and_-{%_Max_HP._Rarer_cards_come_up_more_often,_and_mobs_drop_more.", 34: "Whenever_you_get_hit,_deal_{%_damage_to_every_mob_close_to_you.", 40: "If_you_die,_this_item_breaks_and_you_come_back_with_half_of_your_HP._Also_+{%_drop_Rate.", 45: "+40%_Crit_Chance_and_+{%_Crit_Dmg._But_hits_that_are_not_crits_deal_no_damage.", 46: "+{%_damage_and_+30%_Block_chance._But_your_weapon_swings_about_5_times_slower." };
  var BASE = [[16, 1.5], [125, 5.8], [600, 14.7]], SOFT = { mushG: .8, frogG: .9, slimeG: 1, flake: .85, moonman: .9 };
  function tables() {
    var I = G.CustomMaps.h.DungItems.h; Object.keys(RARER).forEach(function (n) { I[n][3] = "" + RARER[n][0]; if (RARER[n][1]) I[n][6] = "" + RARER[n][1]; }); Object.keys(SAYS).forEach(function (n) { I[n][4] = SAYS[n]; });
    var t = G.CustomMaps.h.DungMobs.h, D = G.MonsterDefinitionsGET.h; Object.keys(D).forEach(function (k) { if (!t[k]) t[k] = [10, 1, 0, 0, -1, 3, 0, 0]; });
    WORLDS.forEach(function (w, i) { var b = BASE[i]; function put(k, h, d, m, e) { var f = R.f || { hp: 1, dmg: 1, cash: 1 }; t[k] = [Math.max(1, Math.round(b[0] * h * f.hp)), Math.max(1, Math.round(b[1] * d * f.dmg)), 0, 0, -1, Math.round(m * f.cash * 10) / 10, e, 0]; } w.maps.forEach(function (m) { put(m[1], SOFT[m[1]] || 1, 1, 3 + i * 3, .02); }); w.tough.forEach(function (m) { put(m[1], 10, 1.35, 40 + i * 20, .3); }); put(w.boss[1], 58, 2, 150, 0); if (R.kind === "boss" && i === 0) t.frogG[5] = 0; });
      }
  var hopping = false;
  function go(w) {
    var m = w.m; R.way = w; R.log.push({ w: R.world, i: w.kind === "boss" ? ROOMS : R.step, m: m, d: w.d, kind: w.kind }); R.prizes = []; R.ways = null; R.route = null;
    R.room++; R.at = m; R.kind = w.kind; R.state = "travel"; R.waves = null; R.acts = []; R.shots = []; R.ask = null; R.mobs = {}; R.left = 0; R.extra = []; R.show = undefined; R.moved = Date.now(); R.boss = null; R.event = null; R.talk = false; R.tut = null; R.wheel = null; R.choose = null; R.jobAsk = 0; R.swaps = []; R.stall = null; if (R.dash) endDash();
    var name = G.CustomLists.h.MapName[m[0]], id = S.getIDForScene(name); R.goal = m[0]; if (R.inside) R.cash = cash(); R.shop = null; hopping = true; S.switchScene(id, S.createFadeOut(.3, 0), S.createFadeIn(.3, 0)); setTimeout(function () { hopping = false; }, 1200);
  }
  /* From one map to the next. An error in the middle of it would leave the game standing still for good: the picture stays half dark.
     So the old map keeps its number until it is gone, and whatever goes wrong on the way, the next map still opens */
  function safeTravel() {
    var enter = E.enterScene, clean = E.cleanup;
    E.cleanup = function () { try { return clean.apply(this, arguments); } catch (e) { if (!R) throw e; trouble("leaving the map", e); this.scene = null; this.world = null; } };
    E.enterScene = function () {
      if (R && R.goal !== undefined) { G.CurrentMap = R.goal; R.goal = undefined; } var me = this, args = arguments; try { return enter.apply(me, args); } catch (e) {
if (!R) throw e; trouble("opening the map", e);
        /* as good as there already: just go on with it. Otherwise once more, right now */
        if (!(me.scene && me.allActors && me.layers)) me.loadScene(me.sceneToEnter); me.sceneInitialized = true; }
    };
    setInterval(function () { if (!R || R.state !== "travel" || Date.now() - R.moved < 4000 || !E.leave || !E.leave.isActive() || document.hidden) return; trouble("the fade", "it stopped"); E.leave.stop(); R.moved = Date.now(); }, 500);
    window.addEventListener("error", function (e) { if (R && R.state === "travel" && !R.told) { R.told = R.room; trouble("travelling", e.error || e.message); } });
  }
  function trouble(where, e) { fail(where + " (to map " + R.at[0] + ", " + R.kind + "): " + (e && e.stack || e)); }
  function arrive() {  /* the new map is there: its own mobs leave, ours come */
    hardness(); R.state = "ready"; R.came = Date.now(); R.inside = true; G.NONdummies[12] = num(R.cash); hud()._CashDisp = num(R.cash);  /* the game empties the pockets on every map */
    R.safe = Date.now() + 2500; quiet(); if (R.kind === "boss") arena(); else if (R.kind !== "shop") roomy(); var max = A345._customBlock_DungeonStat("HP"); if (!R.cls) G.PlayerHP = max; G.PlayerHP = clamp(num(G.PlayerHP), 1, max); G.PlayerMP = 1 * A345._customBlock_DungeonStat("MP");
    var nm = String(G.CustomLists.h.MapDispName[R.at[0]]).replace(/_/g, " "); banner = { text: nm, sub: R.kind === "event" ? "Somebody is waiting for you" : R.kind === "shop" ? "No fight here. Gear up, the boss is next!" : R.kind === "boss" ? title(R.at[1]) : DIFF[R.way.d].name + (R.way.twist ? ". " + TWIST[R.way.twist] : ""), t: Date.now() + 400 };
    if (R.kind === "event") { R.state = "clear"; R.safe = Date.now() + 9e7; R.free = Date.now(); meet(); makeWays(); return; }
    if (R.kind === "camp") { R.state = "clear"; R.safe = Date.now() + 9e7; R.free = Date.now(); banner = null; choose(R.pick); note = null; gymOpen(0); return; }
    if (R.kind === "shop") { toShop(); R.state = "clear"; R.safe = Date.now() + 9e7; R.free = Date.now() + 900; makeWays(); return; }
    if (!R.cls) { R.step = 0; choose(R.pick); if (lessons()) note = null; later(1500, lessons() ? tutStart : fight); } else later(900, fight); birthday();
  }
  /* the real dungeon hands out free items at its start. Here you earn them */
  function noGifts() { (S.getActorsOfType(S.getActorType(44)) || []).forEach(function (a) { if (!a || a.dead || a.recycled) return; try { if (/^DungRNG/.test(a.behaviors.getBehavior("ActorEvents_44")._DropType)) S.recycleActor(a); } catch (e) { /* not an item */ } }); }
  /* ---------- small changes to a map, made of the world's own tiles ---------- */
  var TILES = [["Plat10", 556, 130, 359, 50, 12, 126], ["Plat31", 558, 408, 358, 48, 10, 126], ["Plat67", 37, 351, 276, 56, 7, 126]];  /* picture, x, y, width, height, how deep the surface is, a piece to repeat */
  function ownTile() {  /* best of all: a floating platform out of this very map */
    try {
      var c = toCanvas(ground().behaviors.getBehavior("ActorEvents_67")._ImgInst.get_bitmapData ? ground().behaviors.getBehavior("ActorEvents_67")._ImgInst.get_bitmapData() : ground().behaviors.getBehavior("ActorEvents_67")._ImgInst.img.get_bitmapData()), g = c.getContext("2d"), best = null;
      nodes().forEach(function (n) {
        var y = Math.round(footY(n[0])) - 14, x = Math.round(num(G.NodeX[n[0]])), end = Math.round(num(G.NodeLength[n[0]])); if (n[1] < 130 || n[1] > 460 || y < 14 || y + 64 > c.height || R.extra.indexOf(n[0]) !== -1) return;
        var row = g.getImageData(0, y + 26, c.width, 1).data; function full(q) { return q >= 0 && q < c.width && row[q * 4 + 3] > 40; } x = clamp(x, 0, c.width - 1); while (full(x - 1)) x--; while (full(end)) end++; while (!full(x) && x < end) x++; while (!full(end - 1) && end > x) end--; var w = end - x; if (w < 120 || w > 520) return;
        function count(yy, h) { var d = g.getImageData(x, yy, w, h).data, k = 0; for (var i = 3; i < d.length; i += 4) if (d[i] > 40) k++; return k / h; } var under = count(y + 56, 6); if (under > w * .25) return; var score = Math.abs(w - 230) + 9 * under + 9 * count(y - 12, 8); if (!best || score < best.score) { best = [c, x, y, w, 56, 11, Math.max(20, w - 68)]; best.score = score; }
      }); return best;
    } catch (e) { return null; }
  }
  function platform(x, y, w, below) {  /* a platform you can hop on from the ground below it */
    if (!ground()) return; var t = ownTile() || TILES[R.world].map(function (v, i, l) { return i ? v : asset(l[0]); }), pic = t[0]; if (!pic) return; var c = cv(w, t[4]), g = c.getContext("2d"), e = 34, gap = t[6] === 126 ? 14 : 0, n = w - 2 * e; g.imageSmoothingEnabled = false;
    g.drawImage(pic, t[1], t[2], e, t[4], 0, 0, e, t[4]); for (var i = 0; i < n; i += t[6]) { var p = Math.min(t[6], n - i); g.drawImage(pic, t[1] + e + gap, t[2], p, t[4], e + i, 0, p, t[4]); } g.drawImage(pic, t[1] + t[3] - e, t[2], e, t[4], w - e, 0, e, t[4]);
    g.clearRect(0, 0, w, 7); var im = A124._customBlock_addImgInst("Blank.png"); show(im, BD.fromCanvas(c, true)); S.attachImageToActor(im, ground(), Math.round(x), Math.round(y - t[5]), 1);
    /* the game counts platforms first and doors after them: the new one goes in between */
    var id = num(S.getValueForScene(G.SceneEvents_n, "_NumberOfNodes")); G.NodeNeighbors.forEach(function (l) { l.forEach(function (n, i) { if (n >= id) l[i] = n + 1; }); });
    [["NodeX", x + 8], ["NodeLength", x + w - 8], ["NodeY", y + 3], ["NodeNeighbors", [below]], ["NodeNeighborType", [0]], ["NodeNeighborConnectorX", [0]]].forEach(function (v) { G[v[0]].splice(id, 0, v[1]); }); G.NodeNeighbors[below].push(id); G.NodeNeighborType[below].push(0); G.NodeNeighborConnectorX[below].push(0); S.setValueForScene(G.SceneEvents_n, "_NumberOfNodes", id + 1); R.extra.push(id); return id;
  }
  function stand(node, x) { var a = player(), M = G.PlayerMoveMaps, u = user(); a.behaviors.getBehavior("ActorEvents_20")._PlayerNode = node; M[0].h[u] = 0; M[1].h[u] = 0; M[2].h[u] = node; a.setXVelocity(0); a.setYVelocity(0); a.setX(x - 47); a.setY(footY(node) - 49); }
  function roomy() {  /* never start a fight on a tiny ledge */
    var n = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0; if (num(G.NodeLength[n]) - num(G.NodeX[n]) > 380) return; var ok = reachable(), L = nodes().filter(function (q) { return ok[q[0]]; }); if (L.length && L[0][1] > 380) stand(L[0][0], (num(G.NodeX[L[0][0]]) + num(G.NodeLength[L[0][0]])) / 2);
  }
  function arena() {  /* boss maps: start in the middle of the widest ground, with a platform on both sides */
    var ok = reachable(), L = nodes().filter(function (n) { return ok[n[0]]; }), n = L[0]; if (!n) return; var a = num(G.NodeX[n[0]]), b = num(G.NodeLength[n[0]]), mid = (a + b) / 2, half = Math.min(470, (b - a) / 2); stand(n[0], mid - 60); R.main = n[0];
    if (b - a > 560) [-1, 1].forEach(function (d) { var w = 190, x = clamp(mid + d * (half - 170) - w / 2, a + 10, b - w - 10), y = footY(n[0]) - 118; if (!L.some(function (q) { return q[0] !== n[0] && Math.abs(footY(q[0]) - y) < 70 && num(G.NodeX[q[0]]) < x + w && num(G.NodeLength[q[0]]) > x; })) platform(x, y, w, n[0]); });
  }
  function title(k) { return String(G.MonsterDefinitionsGET.h[k].h.Name).replace(/_/g, " "); }
function quiet() { (G.MapMonstersList || []).forEach(function (a) { try { var m = mind(a); if (num(m._TempMonster) !== 1) hush(a, m); } catch (e) { /* not a mob */ } }); }
  function hush(a, m) { G.MonsterAlive[m._MonsterID] = 0; G.MonsterWillDie[m._MonsterID] = 1; G.MonsterRespawnTime[m._MonsterID + num(S.getValueForScene(G.SceneEvents_n, "_NumberOfEnemies")) | 0] = 9e8; a.disableActorDrawing(); a.setXVelocity(0); }
  function choose(c) {
    R.base = c; R.jobs = roleAt(c) ? [roleAt(c)] : []; R.cls = c; c = R.cls = made(c, roleOf(c)); R.mine = R.jobs.length ? c.firsts.slice() : []; R.rerolls = rolls(); G.CharacterClass = c.id; G.EquipmentOrder[0][1] = better(c); G.EquipmentQuantity[0][1] = 1; G.EquipmentMap[0][1] = noStats(); c.firsts.forEach(function (k) { learn(k); }); note = { text: "Press 1 to 6 for your attacks, and Shift to dash", t: Date.now() + 600, ms: 5000 };
    packed(); G.PlayerHP = A345._customBlock_DungeonStat("HP");
  }

  /* ---------- waves ---------- */
  function nodes() {  /* the platforms of this map, widest first; portals are nodes without any width */
    var l = []; for (var i = 0; i < num(S.getValueForScene(G.SceneEvents_n, "_NumberOfNodes")); i++) { var w = num(G.NodeLength[i]) - num(G.NodeX[i]); if (w > 90) l.push([i, w]); } return l.sort(function (a, b) { return b[1] - a[1]; });
  }
  function reachable() { var seen = {}, q = [player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0]; while (q.length) { var n = q.shift(); if (seen[n]) continue; seen[n] = 1; (G.NodeNeighbors[n] || []).forEach(function (k) { q.push(k | 0); }); } return seen; }
  function fight() {
    var W = WORLDS[R.world], k = R.at[1], w = []; if (R.kind === "boss") w = [[k]]; else if (R.kind === "tough") { w = [[k, other(W, k)], [k]]; if (R.way.twist === "swarm") w.forEach(function (l) { l.push(other(W, k)); }); } else { var n = wavesOf(R.way, R.world, R.step); for (var i = 0; i < n[0]; i++) { var l = []; for (var j = 0; j < n[1]; j++) l.push(i && j % 3 === 2 ? other(W, k) : k); w.push(l); } }
    R.waves = w; R.wave = -1; R.state = "fight"; R.fought = Date.now(); nextWave();
  }
  function other(W, k) { var o; do o = pick(W.maps)[1]; while (o === k); return o; }
  function nextWave() { R.wave++; R.pend = R.waves[R.wave].slice(); R.waves[R.wave].forEach(function (k, i) { later(350 + i * 170, function () { R.pend.shift(); spawn(k); }); }); R.coming = Date.now() + 500 + R.waves[R.wave].length * 170; opening(R.waves[R.wave].length); }
  /* in map 16 the game keeps AUTO away from platform 3 below level 50, so no mobs there */
  /* doors, shops, signs and people of a map stand behind the fight: the game puts them above mobs that come later */
  function sink(mob) {
    var ly = mob.getLayerName(), z = mob.getZIndex(), low = 0, l = []; function all(t, f) { (S.getActorsOfType(S.getActorType(t)) || []).forEach(function (a) { if (a && !a.dead && !a.recycled && a.getLayerName() === ly) f(a); }); }
    [67, 81].forEach(function (t) { all(t, function (a) { low = Math.max(low, a.getZIndex() + 1); }); }); [47, 53, 83, 358, 672].forEach(function (t) { all(t, function (a) { l.push([a.getZIndex(), a]); }); });
    if (!l.some(function (q) { return q[0] > z; })) return; l.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { q[1].setZIndex(low); });
  }
  function spawn(key, near) {
    var ok = reachable(), L = nodes().filter(function (n) { return ok[n[0]] && !(R.at[0] === 16 && n[0] === 3); }), p = pc(), big = /^(frogGR|snakeZ|iceBossZ)$/.test(key), here = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0; if (!L.length) return;
    var close = L.filter(function (q) { return q[1] > 150 && num(G.NodeX[q[0]]) < p.x + 560 && num(G.NodeLength[q[0]]) > p.x - 560 && Math.abs(footY(q[0]) - p.y) < 270; }), mine = L.filter(function (q) { return q[0] === here; })[0] || L[0], n = near || big || !close.length || Math.random() < .6 && mine[1] > 300 ? mine : pick(close), a = num(G.NodeX[n[0]]) + 30, b = num(G.NodeLength[n[0]]) - 60, x = between(a, Math.max(a + 1, b));
    a = Math.max(a, Math.min(p.x - 430, b - 40)); b = Math.min(b, Math.max(p.x + 430, a + 40)); x = between(a, Math.max(a + 1, b)); if (n[0] === here) { for (var g = 0; g < 12 && Math.abs(x - p.x) < 150 || g < 1; g++) x = between(a, Math.max(a + 1, b)); if (big) x = clamp(p.x + (p.x > (num(G.NodeX[n[0]]) + num(G.NodeLength[n[0]])) / 2 ? -330 : 330), a + 40, Math.max(a + 41, b - 40)); }
    G.DummyText3 = "none"; A124._customBlock_CreateMonster(key, n[0], Math.round(x)); var act = S.getLastCreatedActor(), m = mind(act), id = m._MonsterID; G.MonsterRespawnTime[id + num(S.getValueForScene(G.SceneEvents_n, "_NumberOfEnemies")) | 0] = -10; G.MonsterAlive[id] = 1; G.MonsterWillDie[id] = 0; var no = R.count = (R.count || 0) + 1; R.mobs[no] = { a: act, m: m, key: key, node: n[0], next: Date.now() + between(1500, 3500), big: big, y0: act.getY() }; var least = A345._customBlock_DungeonStat("DMG") / relicDmg() / Math.sqrt(talPower()) * Math.sqrt(RUNS[R.diff].hp) * (big ? 80 : R.kind === "tough" && key === R.at[1] ? 12 : [1.1, 1.4, 1.8, 2.3][R.way.d]); if (num(G.MonsterHP[id]) < least) { G.MonsterHP[id] = Math.round(least); m._MonsterHPtot = Math.round(least); }  /* mobs keep up a little, however strong you got */
    R.mobs[no].full = num(G.MonsterHP[id]); if (!near) special(R.mobs[no]); if (ELITE[key]) grand(R.mobs[no]); if (big) { R.boss = R.mobs[no]; R.boss.max = num(G.MonsterHP[id]); } puff(x, footY(n[0]) - 24); try { sink(act); } catch (e) { /* the map stays as it is */ }
  }
  /* the game renumbers its mobs whenever one dies: always ask for the number of right now */
  function idOf(q) { return num(q.m._MonsterID) | 0; }
  function health(q) { return num(G.MonsterHP[idOf(q)]); }
  function alive(q) { return !q.dead && !q.a.dead && !q.a.recycled && num(G.MonsterAlive[idOf(q)]) === 1 && health(q) > 0; }
  function footY(node) { return num(G.NodeY[node]); }
  function pc() { var a = player(); return a ? { x: a.getXCenter(), y: a.getY() + 49 } : { x: -999, y: 0 }; }

  /* ---------- after a map ---------- */
  function cleared() {
    if (R.drill) { gymDone(true); return; } var last = R.kind === "boss" && R.world === 2; R.state = "clear"; R.acts = []; R.shots = []; R.safe = Date.now() + 9e7; banner = { text: "Map cleared!", sub: last ? "" : "Choose your reward", t: Date.now() };
    if (last) { pay((R.way.d === 3 ? 13 : 8) * 3 + 30); later(1800, function () { R.step++; finish(true); }); return; }
    rest(); var w = R.way; if (has_t("early") && !R.first) w = R.way = Object.assign({}, w, { r: 2 }); R.first = true; if (R.bounty) { money(R.bounty); spray(pc().x, pc().y, 14); note = { text: "Bounty paid: +$" + R.bounty, t: Date.now(), ms: 3000 }; R.bounty = 0; } R.goldWheel = has_t("wheel") > 0 && Math.random() < (has_t("wheel2") ? .5 : .25); R.beaten = num(R.beaten) + 1; fetched(); if (has_t("interest")) money(Math.floor(cash() * .05)); if (R.kind === "boss" && has_t("tip")) pay(10); if (R.kind === "boss") { var nj = nextJobs(); if (nj.length) R.choose = nj; } var got = pay(R.kind === "boss" ? (w.d === 3 ? 13 : 8) * (R.world + 1) : [1, 2, 3, 5][w.d] + R.world); if (R.dog) R.dog.joy = Date.now(); R.prizes = [{ ids: offer(w), text: "Take your item", way: w }]; relicClear(); banner.sub = "+" + got + (got === 1 ? " Flurbo" : " Flurbos"); R.free = Date.now() + 300; makeWays();
  }
  /* the harder the way and the further the run, the rarer the reward: common, uncommon, rare, epic, legendary.
     Every way has four rows: the start of world 1, 2 and 3, and the very end. Every map is a step from one row to the next */
  var CHANCE = [
    [[70, 25, 5, 0, 0], [42, 38, 16, 4, 0], [22, 38, 28, 10, 2], [10, 34, 35, 17, 4]],
    [[60, 30, 9, 1, 0], [30, 40, 22, 7, 1], [12, 34, 34, 16, 4], [4, 26, 40, 23, 7]],
    [[0, 64, 29, 6, 1], [0, 42, 38, 16, 4], [0, 22, 42, 28, 8], [0, 8, 42, 37, 13]],
    [[0, 0, 72, 24, 4], [0, 0, 54, 36, 10], [0, 0, 34, 48, 18], [0, 0, 20, 54, 26]]
  ], BOSSC = [[[0, 0, 55, 38, 7], [0, 0, 38, 46, 16], [0, 0, 25, 50, 25]], [[0, 0, 0, 65, 35], [0, 0, 0, 52, 48], [0, 0, 0, 40, 60]]];
  function rarity(d, boss) {
    var l; if (boss) l = BOSSC[d === 3 ? 1 : 0][R.world]; else { var p = clamp(num(R.step) / 6, 0, 1), x = CHANCE[d][R.world], y = CHANCE[d][R.world + 1]; l = x.map(function (v, i) { return v + (y[i] - v) * p; }); }
    var more = (rel("lucky") ? 1.5 : 1) * (1 + clamp(luck(), 0, 200) / 100); return draws(l.map(function (v, i) { return i < (boss ? 3 : 2) ? v : v * more; }));
  }
  var DULL = [2, 13, 47, 8, 10, 14, 15, 17, 18, 19, 25, 27, 32, 35, 36, 37, 38, 41, 43, 44];  /* dungeon items that make no sense outside of the real dungeon */
  function offer(way) {  /* three cards: at least two of the promised kind */
    var out = [], T = G.CustomMaps.h.DungItems.h, c = R.cls, boss = way.kind === "boss", grand = boss && has_t("grand");
    function gearOf(i) { return i >= 220 ? R.gear[i] : null; }
    function add(kind, r) {
      var l, id = R.gid; if (kind === "attack") { l = pool(r).filter(function (k) { return out.indexOf(IDS[k]) === -1; }); if (l.length) out.push(attackCard(pickAttack(l))); return; }
      if (kind === "item") { l = Object.keys(T).map(Number).filter(function (n) { return n < 48 && num(T[n][3]) === r && DULL.indexOf(n) === -1 && out.indexOf(n) === -1 && !(r > 2 && num(G.DungItems.h[n]) > 1); }); if (l.length) out.push(pick(l)); return; }
      if (gearCard(id, r, kind === "weapon") && !out.some(function (o) { var q = gearOf(o); return q && (q.key === R.gear[id].key || kind === "gear" && q.slot === R.gear[id].slot); })) { out.push(id); R.gid++; }
    }
    var want = rel("choice") || has_t("choice") ? 4 : 3; for (var n = 0; out.length < want && n < 90; n++) add(n > 60 ? "item" : out.length < 2 && n < 40 ? way.prize || "item" : pick(["attack", "weapon", "gear", "item", "item"].filter(function (k) { return k !== way.prize; })), grand && out.length === want - 1 ? 4 : Math.min(4, (way.r === undefined ? rarity(way.d, boss) : way.r) + (way.twist === "cursed" ? 1 : 0) + (n > 25 ? 1 : 0)));
    var both = ready2(); if (both.length && !boss && (way.prize === "attack" || out.some(function (o) { return o >= 100 && o < 133; }))) { if (out.length > 3) out.pop(); out.push(comboCard(pick(toMega(both)))); }  /* one more card: two of your attacks in one */
    var mg = megaReady(); if (mg.length && !boss) { if (out.length > 3) out.pop(); out.push(megaCard(pick(mg))); }
    return out;
  }
  /* ---------- weapons and armor: the ones from IdleOn's dungeon, on a card ---------- */
  var ARMOR = [["Hats", 0, "Defence", "%_block_chance"], ["Shirt", 2, "WIS", "_max_HP"], ["Pants", 4, "STR", "_damage"], ["Shoes", 6, "AGI", "%_movement_speed"], ["Rings", 5, "LUCK", "%_critical_chance"], ["Pendant", 3, "CASH", "%_cash_from_mobs"]];
  var GIVES = { Defence: [3, 5, 8, 11, 15], WIS: [3, 5, 9, 14, 20], STR: [1, 2, 4, 6, 9], AGI: [6, 10, 15, 21, 30], LUCK: [3, 5, 8, 12, 17], CASH: [15, 25, 40, 60, 90] };
  function steps(kind) { var k = kind || R.cls.kind, l = []; "ABCDEF".split("").forEach(function (c) { for (var i = 1; i < 6; i++) l.push("DungWeapon" + k + c + i); }); return l; }
  function itemDef(k) { return G.ItemDefinitionsGET.h[k].h; }
  function weaponNow(l, have) { var n = -1; l.forEach(function (k, i) { if (num(itemDef(k).Weapon_Power) <= have) n = i; }); return n; }
  function weaponTop() { return (R.world + (R.kind === "boss" ? .5 : 0)) * 6 + 11; }  /* the best there is in this world */
  function betterWeapon() { return weaponNow(steps(), own("Weapon_Power")) < Math.floor(weaponTop()); }
  /* a prize that waited while you took something better is made new */
  function freshen(q) {
    var w = q.way || q.of; if (!w || !q.ids.some(function (id) { var g = (R.gear || {})[id]; return g && (g.slot === 1 ? num(itemDef(g.key).Weapon_Power) + num(g.mods.Weapon_Power) <= own("Weapon_Power") : (R.worn || {})[g.slot] !== undefined && R.worn[g.slot] >= g.r); })) return; q.ids = offer(w);
  }
  function gives(s, r) { return Math.max(1, Math.round(GIVES[s][r] * (s === "WIS" ? 1 + R.world * .5 : s === "STR" ? 1 + R.world : 1))); }
  function gearCard(id, r, weapon, slots) {
    R.gear = R.gear || {}; if (weapon) {  /* a quick one hits softer, a heavy one swings slower */
      var l = steps(), have = own("Weapon_Power"), t = Math.floor(clamp(Math.max((R.world + (R.kind === "boss" ? .5 : 0)) * 6 + 3.6 + r * 1.5 + Math.random(), Math.min(weaponNow(l, have) + 1 + (r > 2 ? 1 : 0), weaponTop())), 0, 29)), v = pick([0, 0, 1, -1]), d = num(itemDef(l[t]).Weapon_Power), wp = Math.round(d * (v > 0 ? .86 : v < 0 ? 1.18 : 1)); if (v > 0 && wp <= have && d > have) { v = 0; wp = d; } if (wp <= have) return false;  /* never one that hits softer than yours */
      card(id, itemDef(l[t]).displayName, r, "_", asset(l[t] + "_x1")); R.gear[id] = { slot: 1, key: l[t], mods: { Weapon_Power: wp - d, Speed: 1.4 * v, Lifesteal: Math.random() < .25 ? LEECH[r] : 0 } }; return true;
    }
    var free = ARMOR.filter(function (q) { if (slots && slots.indexOf(q[1]) === -1) return false; var w = (R.worn || {})[q[1]]; return w === undefined || w < r + R.world * 2; }); if (!free.length) return false; var q = pick(free), key = "DungEquipment" + q[0] + r, base = itemDef(key), m = {}, two; m[q[2]] = gives(q[2], r);
    if (Math.random() < .35 + .15 * r) { two = pick(ARMOR.filter(function (z) { return z !== q; }))[2]; m[two] = Math.max(1, Math.round(gives(two, r) * .45)); }  /* a second bonus: that is what you may lose with the next one */
    ARMOR.forEach(function (z) { if (num(base[z[2]])) m[z[2]] = num(m[z[2]]) - num(base[z[2]]); }); card(id, base.displayName.replace(/\|/g, "_"), r, "_", asset(key + "_x1")); R.gear[id] = { slot: q[1], key: key, mods: m, r: r + R.world * 2 }; return true;
  }
  /* some weapons have Lifesteal: every kill heals this many percent of your max HP. HP has decimals */
  var LEECH = [1, 2, 2, 3, 4], gains = [];
  function leech(q) {
    var p = own("Lifesteal") + tsum("leech"); if (p) heal(maxHP() * p / 100, true);
  }
  function wear(g) { G.EquipmentOrder[0][g.slot] = g.key; G.EquipmentQuantity[0][g.slot] = 1; var s = noStats(); Object.keys(g.mods).forEach(function (k) { s.h[k] = g.mods[k]; }); if (g.r !== undefined) { R.worn = R.worn || {}; R.worn[g.slot] = g.r; } G.EquipmentMap[0][g.slot] = s; }
  function gained(id) { if (id >= 220) wear(R.gear[id]); else if (id >= 100 && !takeRelic(id) && !takeCombo(id) && !takeMega(id)) { Object.keys(IDS).forEach(function (k) { if (IDS[k] === id) learn(k); }); }}
  function rest() { G.PlayerHP = Math.min(A345._customBlock_DungeonStat("HP"), num(G.PlayerHP) + A345._customBlock_DungeonStat("HP") * (R.kind === "boss" || rel("breather") ? 1 : (.35 + tsum("heal") / 100) * (job("hands") ? 1.5 : 1))); }
  /* ---------- the shop: IdleOn's own dungeon shop, once in every world: in its town, right before the boss ----------
     the game keeps the cash in NONdummies[12] and how often each of the seven things was bought in [14] to [20] */
  var PRICE = [2.5, 1.5, 1.25, 2, 2, 1.75, 3], GROUPS = { 1: [0, 2, 4, 6], 2: [5, 3] };
  function cash() { return num(G.NONdummies[12]); }
  function cost(i) { return num(A345._customBlock_DungeonCalc("NpcShopCost", i)); }
  function bought(i) { return num(G.NONdummies[14 + i]); }
  function shop() { R.shop = { open: false, t: Date.now() }; }
  function shopTick() {
    var q = R.shop, B, i; if (!q || R.ask || !player()) return; try { B = hud(); } catch (e) { return; }
    if (!q.open) { if (Date.now() - q.t < 300 || num(B._GenINFO[10]) !== 0) return; if (menuOpen()) { G.MenuType = 0; G.MenuType2 = 0; } B._GenINFO[24] = 0; q.open = true; q.t = Date.now(); q.had = [0, 1, 2, 3, 4, 5, 6].map(bought); q.cost = q.had.map(function (_, n) { return cost(n); }); return; }
    for (i = 0; i < 7; i++) if (bought(i) > q.had[i]) {
      var paid = q.cost[i], why = buy(i, q); if (!why && has_t("free") && R.freed !== R.world) { R.freed = R.world; G.NONdummies[12] = cash() + paid; note = { text: "The first one is free!", t: Date.now(), ms: 2600 }; } if (why) { G.NONdummies[12] = cash() + paid; G.NONdummies[14 + i] = q.had[i]; note = { text: why, t: Date.now(), ms: 2600 }; }
      q.had = [0, 1, 2, 3, 4, 5, 6].map(bought); q.cost = q.had.map(function (_, n) { return cost(n); }); if (R.ask) { B._GenINFO[24] = -1; return; }
    }
    if (num(B._GenINFO[24]) === -1 && Date.now() - q.t > 400) { R.shop = null; R.free = 0; }
  }
  function buy(i, q) {  /* gives back why it did not work: then the money comes back too */
    function cardsOf(ids) { askCards(ids, function (id) { if (id !== null) gained(id); else R.prizes.push({ ids: ids, text: "Take what you bought" }); q.open = false; q.t = Date.now(); }); }
    var r, ids = [], n;
    if (i === 0) { for (r = rarity(1); r < 5; r++) if (gearCard(R.gid, r, true)) { cardsOf([R.gid++]); return; } return "He has no better weapon than yours. Money back!"; }
    if (i < 3) { for (n = 0; n < 24 && ids.length < 2; n++) { r = Math.min(4, rarity(1) + (n > 11 ? 1 : 0)); if (gearCard(R.gid, r, false, GROUPS[i].filter(function (s) { return !ids.some(function (id) { return R.gear[id].slot === s; }); }))) ids.push(R.gid++); } if (!ids.length) return "He has nothing better than what you wear. Money back!"; cardsOf(ids); return; }
    if (i === 6) { var T = G.CustomMaps.h.DungItems.h; for (n = 0; n < 60 && ids.length < 3; n++) { r = rarity(1); var l = Object.keys(T).map(Number).filter(function (id) { return id < 48 && num(T[id][3]) === r && DULL.indexOf(id) === -1 && ids.indexOf(id) === -1 && !(r > 2 && num(G.DungItems.h[id]) > 1); }); if (l.length) ids.push(pick(l)); } cardsOf(ids); return; }
    R.enh = R.enh || {}; R.enh[i] = num(R.enh[i]) + 1; cardsOf(rollRelic(i - 3));
  }
  function finish(won) {
    if (R.drill) { gymDone(false); return; } if (R.over) return; R.over = Date.now(); R.state = "over"; R.won = won; R.acts = []; R.shots = []; var old = store(); old.runs = num(old.runs) + 1; if (won) { old.wins = num(old.wins) + 1; wonTrophy(); } old.best = Math.max(num(old.best), R.world * ROOMS + R.step); keep(); R.stats = old;
    setTimeout(function () { location.reload(); }, 6500);
  }
