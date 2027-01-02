
  /* ================= where to go next: difficulties, rewards and the screen to choose on =================
     nothing opens by itself: after a map there are buttons, and everything can be closed and opened again */
  var DIFF = [
    { name: "Easy", c: "#7ddc5c", hp: .8, dmg: .8, cash: .7, gap: 1.15, least: "Common or better" },
    { name: "Normal", c: "#5cbcf4", hp: 1, dmg: 1, cash: 1, gap: 1, least: "Common or better" },
    { name: "Hard", c: "#ffab3d", hp: 1.4, dmg: 1.3, cash: 1.6, gap: .9, least: "Uncommon or better" },
    { name: "Extreme", c: "#ff5d68", hp: 1.9, dmg: 1.6, cash: 2.5, gap: .8, least: "Rare or better" }
  ];
  var ODDS = [[50, 40, 10, 0], [46, 38, 16, 0], [34, 38, 22, 6], [24, 36, 28, 12], [16, 32, 32, 20]];  /* how often each comes up on map 1 to 5 of a world */
  var TWIST = { swarm: "Swarm: more mobs per wave", fury: "Furious: attacks come faster", thick: "Thick skin: 40% more health", long: "One extra wave", gold: "Gold rush: double cash", horde: "Horde: twice the mobs, twice the cash", cursed: "Cursed: 50% more damage, rarer cards" };
  var PRIZE = { attack: "Attack or upgrade", weapon: "Weapon", gear: "Armor or jewelry", item: "RNG item" };
  var RARE = ["#d5d8e2", "#58e0a0", "#54c4ff", "#c98bff", "#ffb347"];
  /* the picture behind each map and its platforms: [background, platforms, x of the ground, y of the ground] */
  var LOOK = { 0: [6, 13, 480, 421], 1: [6, 10, 480, 375], 2: [6, 9, 457, 910], 8: [1, 1, 1337, 403], 14: [6, 11, 404, 715], 16: [5, 14, 831, 429], 17: [6, 15, 480, 373], 18: [4, 16, 480, 244], 24: [5, 22, 742, 475], 26: [10, 24, 447, 1041], 27: [10, 25, 484, 357], 28: [10, 26, 466, 568], 50: [9, 27, 777, 422], 51: [9, 29, 313, 399], 52: [9, 30, 480, 1005], 53: [9, 31, 339, 674], 57: [14, 40, 617, 177], 58: [14, 41, 460, 588], 59: [14, 42, 384, 667], 60: [14, 43, 943, 395], 62: [11, 44, 984, 573], 63: [11, 45, 405, 441], 64: [11, 46, 466, 1051], 100: [16, 55, 521, 740], 101: [16, 56, 354, 439], 103: [16, 57, 541, 156], 104: [16, 58, 869, 637], 105: [7, 59, 411, 418], 106: [7, 60, 254, 354], 107: [7, 61, 690, 235], 108: [7, 62, 581, 144], 109: [7, 63, 302, 998], 110: [18, 64, 420, 356], 111: [18, 65, 820, 322], 112: [18, 66, 480, 168], 113: [18, 67, 1233, 501], 117: [17, 72, 482, 292] };

  function draws(w) { var at = Math.random() * w.reduce(function (a, b) { return a + b; }, 0), i = 0; while (i < w.length - 1 && (at -= w[i]) > 0) i++; return i; }
  function nextStop() { return R.kind === "shop" ? { w: R.world, s: ROOMS - 1, boss: true } : R.kind === "boss" ? { w: R.world + 1, s: 0 } : { w: R.world, s: R.step + 1, shop: R.step + 1 === ROOMS - 1 }; }
  function makeWays() {
    var n = nextStop(), W = WORLDS[n.w], ways = [], i; R.been = R.been || {}; R.been[R.at[0]] = 1;
    if (n.shop) ways = [{ m: [n.w * 50, W.maps[0][1]], kind: "shop", d: 1 }];
    else if (n.boss) ways = n.w === 2 ? [{ m: W.boss, kind: "boss", d: 1 }] : [{ m: W.boss, kind: "boss", d: 1, prize: "weapon" }, { m: W.boss, kind: "boss", d: 3, prize: "weapon" }];
    else {
      var l = W.maps.filter(function (m) { return !R.been[m[0]]; }), prizes = (betterWeapon() ? ["weapon"] : pool(4).length ? [] : ["item"]).concat(["gear", "item"], pool(4).length ? ["attack"] : []).sort(function () { return Math.random() - .5; }), ds = [0, 1, 2].map(function () { return draws(ODDS[n.s]); }).sort(), tough = false;
      if (R.attacks.length < 3 && pool(4).length && prizes.indexOf("attack") === 3) prizes.splice(Math.floor(Math.random() * 3), 0, prizes.pop());  /* new attacks early on */
      if (ds[0] === ds[2]) { if (ds[2] < 3) ds[2]++; else ds[0]--; }
      for (i = 0; i < 3; i++) {
        var d = ds[i], w = { d: d, kind: "map", prize: prizes[i], twist: null };
        if (d > 1 && n.s && !tough && Math.random() < .5) { tough = true; w.kind = "tough"; w.m = pick(W.tough); } else { if (!l.length) l = W.maps.slice(); w.m = l.splice(Math.floor(Math.random() * (n.s ? l.length : Math.min(4, l.length))), 1)[0]; }
        if (d === 3 || d === 2 && Math.random() < .5) w.twist = pick(w.kind === "tough" ? ["swarm", "fury", "thick"] : ["swarm", "fury", "thick", "long"]); else if (Math.random() < .09) w.twist = "gold"; ways.push(w);
      }
    }
    if (!n.shop && !n.boss && !R.drill && levelOf(R.base.name) >= 35) ways.forEach(function (w) { if (!w.twist && Math.random() < .14) w.twist = "cursed"; }); if (has_t("horde") && !n.shop && !n.boss) ways.forEach(function (w) { if (w.kind === "map" && !w.twist && Math.random() < .22) w.twist = "horde"; });
    if (!n.shop && !n.boss) eventWay(ways, n); R.ways = ways; R.route = null; R.stop = n;
  }
  function take(w) {  /* off we go */
    var n = R.stop; if (n.w !== R.world) { R.world = n.w; R.rerolls = rolls(); } R.step = n.s; R.log = R.log || []; go(w);
  }
  function hardness() {
    var w = R.way, D = DIFF[w.d], X = RUNS[R.diff], s = w.kind === "map" || w.kind === "tough" ? R.step : 0, k = w.twist;
    R.f = w.kind === "boss" ? { hp: w.d === 3 ? 1.6 : 1, dmg: w.d === 3 ? 1.4 : 1, cash: w.d === 3 ? 2 : 1, gap: w.d === 3 ? .8 : 1 } : { hp: (w.kind === "tough" ? Math.sqrt(D.hp) : D.hp) * (1 + .2 * s) * (k === "thick" ? 1.4 : 1) * (k === "swarm" ? .85 : k === "horde" ? .75 : 1) * (R.bounty ? 1.4 : 1), dmg: (w.kind === "tough" ? Math.sqrt(D.dmg) : D.dmg) * (1 + .06 * s) * (k === "cursed" ? 1.5 : 1), cash: D.cash * (k === "gold" ? 2 : 1), gap: D.gap * (k === "fury" ? .55 : 1) };
    R.f.hp = Math.min(3, R.f.hp) * X.hp; R.f.dmg *= X.dmg; R.f.gap *= X.gap; tables();
  }

  /* ---------- pictures ---------- */
  var kept = {};
  function art(n) { if (!(n in kept)) kept[n] = asset(n); return kept[n]; }
  function fitWord(g, s, x, y, size, c, max, al) { do { g.font = size + "px " + FONT; } while (g.measureText(s).width > max && --size > 9); word(g, s, x, y, size, c, al); }
  function button(w, h, text, pic, color) {  /* the ENTER button of IdleOn's dungeon card, without its word */
    var c = cv(w, h), g = c.getContext("2d"), a = art("DungRoomEnter0"); g.imageSmoothingEnabled = false; if (a) { g.drawImage(a, 179, 116, 7, 33, 0, 0, 7, h); g.drawImage(a, 185, 116, 1, 33, 7, 0, w - 14, h); g.drawImage(a, 235, 116, 7, 33, w - 7, 0, 7, h); } else { g.fillStyle = "#ccc"; g.fillRect(0, 0, w, h); }
    [[0, 0], [w, 0], [0, h], [w, h]].forEach(function (q) { for (var i = 0; i < 4; i++) for (var j = 0; j < 4 - i; j++) g.clearRect(q[0] ? w - 1 - i : i, q[1] ? h - 1 - j : j, 1, 1); });  /* the green of the card in its corners */
    var x = w / 2; if (pic) { var p = fitTo(pic, 28); g.drawImage(p, 10, Math.round((h - 6 - 28) / 2)); x += 16; } fitWord(g, text, x, h / 2 + 4, 21, color || "#ffffff", w - (pic ? 56 : 24)); return c;
  }
  function preview(w, W, H) {  /* the real map, small, with its mob in it */
    var c = cv(W, H), g = c.getContext("2d"), L = LOOK[w.m[0]], sky = g.createLinearGradient(0, 0, 0, H), t = [["#4aa6de", "#b5e4f5"], ["#7cc7d8", "#f6e3b4"], ["#7fb2dc", "#e2f1fa"]][R.stop.w]; sky.addColorStop(0, t[0]); sky.addColorStop(1, t[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true;
    var foot = H - 20; if (L) { var b = asset(L[0] + "bg"), p = asset("Plat" + L[1]), k = W / 1000; if (b) g.drawImage(b, -40 * k * 2, H - 675 * k + 8, 1200 * k, 675 * k); if (p) { g.imageSmoothingEnabled = false; g.drawImage(p, Math.round(W / 2 - L[2] * .5), Math.round(foot - L[3] * .5 - 1), p.width * .5, p.height * .5); } }
    var m; if (w.kind === "shop") { m = art("DungMerchNPC1"); if (m) g.drawImage(m, 96, 8, 74, 82, Math.round(W / 2 - 37), foot - 80, 74, 82); }
    else if (w.kind === "event") { g.fillStyle = "rgba(20,14,40,.55)"; g.fillRect(0, 0, W, H); }
    else if ((m = mobPic(w.m[1]))) { var want = w.kind === "boss" ? 76 : w.kind === "tough" ? 60 : 38, z = want / Math.max(m.width * .8, m.height); g.imageSmoothingEnabled = z < 1; (w.kind === "map" ? [-46, 0, 46] : [0]).forEach(function (o, i) { var q = z * (i === 1 || w.kind !== "map" ? 1 : .8); g.drawImage(m, Math.round(W / 2 + o - m.width * q / 2), Math.round(foot + 2 - m.height * q), Math.round(m.width * q), Math.round(m.height * q)); }); }
    return c;
  }
  var CW = 275, CH = 372, PANE = [["#335f42", "#4a6d48"], ["#41414f", "#5c5a6e"], ["#333f5f", "#4d6670"]], HEAD = [[27, 25, 221, 31], [42, 23, 192, 28], [28, 21, 219, 30]];
  function cardPic(w, n) {
    var c = cv(CW, CH), g = c.getContext("2d"), f = art("DungRoomEnter" + n), D = DIFF[w.d], h = HEAD[n], i; g.imageSmoothingEnabled = false;
    /* the frame: top with its ornaments, one row stretched, bottom */
    g.drawImage(f, 0, 0, 275, 55, 0, 0, 275, 55); g.drawImage(f, 0, 103, 275, 1, 0, 55, 275, CH - 55 - 16); g.drawImage(f, 0, 153, 275, 16, 0, CH - 16, 275, 16);
    if (n === 0) { g.clearRect(192, 0, 34, 20); g.save(); g.scale(-1, 1); g.drawImage(f, 49, 0, 34, 25, -226, 0, 34, 25); g.restore(); } if (n === 2) { g.clearRect(182, 0, 26, 19); g.save(); g.scale(-1, 1); g.drawImage(f, 67, 0, 26, 21, -208, 0, 26, 21); g.restore(); }
    for (i = h[1]; i < 54; i++) g.drawImage(f, n === 1 ? 30 : h[3], n === 1 ? Math.max(34, i) : i, 1, 1, h[0], i, h[2], 1);
    function pane(y, hh) { var q = g.createLinearGradient(0, y, 0, y + hh); q.addColorStop(0, PANE[n][0]); q.addColorStop(1, PANE[n][1]); g.fillStyle = q; g.fillRect(32, y, 212, hh); g.fillStyle = "rgba(255,255,255,.28)"; g.fillRect(40, y - 1, 196, 1); g.fillRect(40, y + hh, 196, 1); }
    fitWord(g, w.kind === "shop" ? "Shop" : w.kind === "event" ? "???" : String(G.CustomLists.h.MapDispName[w.m[0]]).replace(/_/g, " "), 138, 47, 23, "#ffffff", 200);
    g.fillStyle = "#17131f"; g.fillRect(32, 60, 212, 112); g.drawImage(w.kind === "event" ? eventPic(w, 208, 108) : preview(w, 208, 108), 34, 62);
    if (w.kind === "event") { word(g, "?", 222, 108, 40, "#ffe27a"); pane(180, 48); fitWord(g, "Event", 138, 201, 20, "#ffe27a", 200); fitWord(g, "No fight, but a surprise", 138, 220, 16, "#d5dbe6", 202); pane(236, 78); fitWord(g, "Somebody makes you an offer", 138, 262, 18, "#ffffff", 200); fitWord(g, "It can be good. Or not.", 138, 284, 16, "#d5dbe6", 200); g.drawImage(f, 179, 116, 64, 34, 106, 321, 64, 34); return c; }
    if (w.kind !== "shop") {  /* how hard, on a flag in the corner of the picture, and as skulls */
      var name = w.kind === "boss" ? w.d === 3 ? "Extreme" : "Boss" : D.name, col = w.kind === "boss" && w.d === 1 ? DIFF[2].c : D.c; g.font = "20px " + FONT; var tw = Math.ceil(g.measureText(name).width) + 20; g.fillStyle = "#17131f"; g.fillRect(32, 60, tw + 4, 28); g.fillStyle = col; g.fillRect(34, 62, tw, 24); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(34, 62, tw, 4); word(g, name, 34 + tw / 2, 81, 20, "#ffffff");
      var sk = art("CaveSkull"), s = w.kind === "boss" ? w.d === 3 ? 5 : 4 : w.d + 1; for (i = 0; i < s && sk; i++) g.drawImage(sk, 242 - 24 * (i + 1), 61, 24, 24);
    }
    if (w.kind === "map" || w.kind === "tough") { g.fillStyle = "rgba(23,19,31,.78)"; g.fillRect(34, 151, 208, 19); var ks = art("KillsSkull"); if (ks) g.drawImage(ks, 40, 154); fitWord(g, wavesText(w, R.stop.w, R.stop.s), 58, 165, 15, "#ffffff", 180, "left"); }
    pane(180, 48); fitWord(g, w.kind === "shop" ? "No fight here" : title(w.m[1]), 138, 201, 20, "#ffffff", 200); fitWord(g, w.kind === "shop" ? "Gear up, the boss is next" : w.twist ? TWIST[w.twist] : w.kind === "boss" ? w.d === 3 ? "More health, faster, hits harder" : "The end of this world" : w.kind === "tough" ? "One big mob and a friend" : "No surprises", 138, 220, 16, w.twist && w.twist !== "gold" ? "#ffb5a8" : w.twist ? "#ffe27a" : "#d5dbe6", 202);
    pane(236, 78); var pic, a, b, bc = "#ffffff";
    if (w.kind === "shop") { pic = art("Cash_x1"); a = "You have $" + Math.floor(cash()); b = "Weapons, armor, RNG items"; }
    else if (!w.prize) { pic = art("Trophy5_x1"); a = "Win the run"; b = "The last boss of all"; }
    else { var least = w.kind === "boss" ? w.d === 3 ? 3 : 2 : [0, 0, 1, 2][w.d], k = R.cls.kind; pic = w.prize === "weapon" ? asset("DungWeapon" + k + "ABCDE"[least] + "3_x1") : w.prize === "gear" ? asset("DungEquipmentHats" + least + "_x1") : w.prize === "attack" ? asset("UISkillIcon" + talent(R.cls.first)) : asset("DungRNG" + least + "_x1"); a = PRIZE[w.prize]; b = w.kind === "boss" ? w.d === 3 ? "Epic or legendary" : "Rare or better" : D.least; bc = RARE[least]; }
    if (pic) g.drawImage(fitTo(pic, 40), 40, 244); fitWord(g, a, 88, 263, 20, "#ffffff", 150, "left"); fitWord(g, b, 88, 282, 16, bc, 150, "left");
    if (w.kind !== "shop" && w.prize) { var m = w.kind === "boss" ? w.d === 3 ? 2 : 1 : D.cash * (w.twist === "gold" ? 2 : 1), cs = art("Cash_x1"); if (cs) g.drawImage(fitTo(cs, 20), 50, 289); fitWord(g, m === 1 ? "Normal cash" : m > 1 ? "+" + Math.round((m - 1) * 100) + "% cash" : Math.round((1 - m) * 100) + "% less cash", 88, 305, 16, m > 1 ? "#ffe27a" : "#d5dbe6", 150, "left"); }
    else if (w.kind === "shop") fitWord(g, "and upgrades for your gear", 88, 300, 16, "#ffffff", 150, "left");
    g.drawImage(f, 179, 116, 64, 34, 106, 321, 64, 34); return c;
  }
  function openRoute() { if (!R.ways) makeWays(); R.route = { t: Date.now(), over: -1, pics: R.ways.map(function (w) { return cardPic(w, R.stop.w); }) }; }
  function spots() { var n = R.ways.length, x0 = 566 - (n * 262 - 12) / 2 - 12; return R.ways.map(function (_, i) { return { x: Math.round(x0 + i * 262), y: 76 }; }); }
  function tower(g) {  /* the way up through this world, like floors of a tower */
    var x = 14, y = 72, w = 132, h = 392, n = R.stop, k = ROOMS + 1, i; g.fillStyle = "#17131f"; g.fillRect(x, y, w, h); g.fillStyle = "#4b5a96"; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = "#1b1b2d"; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = "#24243c"; g.fillRect(x + 4, y + 4, w - 8, 34);
    fitWord(g, WORLDS[n.w].name, x + w / 2, y + 27, 18, "#ffe27a", w - 16); var now = n.boss ? k - 1 : n.s, at = function (q) { return y + h - 30 - q * 50; };
    g.fillStyle = "#4b5a96"; g.fillRect(x + 35, at(k - 1), 4, at(0) - at(k - 1)); g.fillStyle = "#ffe27a"; if (now) g.fillRect(x + 35, at(now), 4, at(0) - at(now));
    for (i = 0; i < k; i++) {
      var old = (R.log || []).filter(function (q) { return q.w === n.w && q.i === i; })[0], cy = at(i), c = old ? old.kind === "shop" || old.kind === "event" ? "#ffe27a" : DIFF[old.d].c : i === now ? "#ffffff" : "#4b5a96", s = i === now ? 21 : 17; g.fillStyle = "#17131f"; g.fillRect(x + 37 - s - 2, cy - s - 2, s * 2 + 4, s * 2 + 4); g.fillStyle = c; g.fillRect(x + 37 - s, cy - s, s * 2, s * 2); g.fillStyle = "#24243c"; g.fillRect(x + 37 - s + 3, cy - s + 3, s * 2 - 6, s * 2 - 6);
      var p = i === k - 1 ? kept["mob" + WORLDS[n.w].boss[1]] || (kept["mob" + WORLDS[n.w].boss[1]] = mobPic(WORLDS[n.w].boss[1])) : i === k - 2 ? art("Cash_x1") : old && old.kind !== "event" ? old.pic || (old.pic = mobPic(old.m[1])) : null; if (p) { var z = fitTo(p, s * 2 - 8); g.globalAlpha = i > now ? .75 : 1; g.drawImage(z, x + 37 - s + 4, cy - s + 4); g.globalAlpha = 1; } else word(g, i === now || old ? "?" : String(i + 1), x + 37, cy + 7, 20, i === now ? "#ffffff" : "#7d88b8");
      fitWord(g, i === k - 1 ? "Boss" : i === k - 2 ? "Shop" : old ? old.kind === "event" ? "Event" : DIFF[old.d].name : i === now ? "You go here" : "Map " + (i + 1), x + 64, cy + 5, 16, i === now ? "#ffffff" : old ? c : "#8f98bf", w - 70, "left");
    }
  }
  function paintRoute(g) {
    var q = R.route, now = Date.now(), e = now - q.t, L = spots(), m = mouse(); g.save(); g.globalAlpha = Math.min(1, e / 160); g.fillStyle = "rgba(12,10,24,.86)"; g.fillRect(0, 0, 960, 474); word(g, "Where to next?", 566, 44, 36, "#ffffff"); if (R.prizes.length) word(g, "You have not taken your item yet!", 566, 66, 18, "#ffb5a8"); tower(g); g.imageSmoothingEnabled = false; q.over = -1;
    L.forEach(function (s, i) {
      var k = clamp((e - i * 70) / 220, 0, 1), on = k === 1 && m.x > s.x + 20 && m.x < s.x + 256 && m.y > s.y + 14 && m.y < s.y + CH; if (on) q.over = i; g.globalAlpha = k; var y = s.y + Math.round((1 - k) * (1 - k) * 40) - (on ? 6 : 0); if (on) { g.fillStyle = DIFF[R.ways[i].d].c; g.fillRect(s.x + 17, y + 24, 241, CH - 21); } g.drawImage(q.pics[i], s.x, y);
      if (on) { g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(s.x + 108, y + 323, 60, 28); g.globalCompositeOperation = "source-over"; } });
    g.globalAlpha = 1; var x = art("DungRNGclose"); if (x) g.drawImage(x, 912, 14); g.restore();
  }

  /* ---------- buttons after a map ---------- */
  var btnPics = {};
  function buttons() {
    if (!R || !R.cls || R.state !== "clear" || R.ask || R.route || R.shop || R.talk || R.wheel || menuOpen() || !R.ways || Date.now() - R.free < 700) return [];
    if (R.jobAsk || (R.swaps || []).length) return []; var l = []; if (R.choose) l.push({ t: R.choose.length > 1 ? "Choose your new class" : "Your class grows", w: 260, pic: "job", f: function () { R.jobAsk = Date.now(); } }); if (R.prizes.length) l.push({ t: R.prizes.length > 1 ? "Take your items (" + R.prizes.length + ")" : R.prizes[0].text, w: 206, pic: "item", r: best(), f: takePrize }); if (mapPrize()) { if (!rel("breather") && num(G.PlayerHP) < maxHP() - .01) l.push({ t: "Full heal instead", w: 182, f: healInstead, pic: "heal" }); l.push({ t: R.goldWheel ? "Golden wheel" : "Wheel instead", w: 168, f: openWheel, pic: "wheel" }); } if (R.event && !R.event.done) l.push({ t: R.event.e.who === "Giftmas_Blobulyte" ? "Look at the present" : "Talk to " + calledName(R.event.e), w: 270, pic: "talk", f: openTalk }); if (R.kind === "shop") l.push({ t: "Open the shop", w: 190, pic: "cash", f: shop }); if (!R.choose) l.push({ t: "Choose where to go next", w: 262, pic: "go", f: openRoute });
    var all = l.reduce(function (a, b) { return a + b.w + 14; }, -14), x = 480 - all / 2; l.forEach(function (b) { b.x = Math.round(x); b.y = 422; b.h = 42; x += b.w + 14; }); return l;
  }
  function takePrize() { var q = R.prizes[0]; freshen(q); askCards(q.ids, function (id) { R.free = 0; if (id === null) return; gained(id); R.prizes = R.prizes.filter(function (p) { return p !== q; }); }); if (q.way) R.ask.prize = q; }
  function paintButtons(g) {
    var m = mouse(), now = Date.now(); buttons().forEach(function (b, i) {
      var key = b.t + b.w + (b.r === undefined ? "" : b.r); if (!btnPics[key]) btnPics[key] = button(b.w, b.h, b.t, b.pic === "item" ? art("DungRNG" + b.r + "_x1") : b.pic === "heal" ? art("DungItems0") : b.pic === "wheel" ? art(R.goldWheel ? "EventWheel_1" : "Wheel") : b.pic === "job" ? art("ClassIcons" + kin()[R.choose[0]].id) : b.pic === "cash" ? art("Cash_x1") : b.pic === "talk" ? person(R.event.e.who).f[0] : art("CaveSkull"), b.r === undefined ? null : RARE[b.r]); var on = m.x > b.x && m.x < b.x + b.w && m.y > b.y && m.y < b.y + b.h, y = b.y - (on ? 3 : 0) - (!i && !on ? Math.round(Math.max(0, Math.sin(now / 260)) * 3) : 0); g.imageSmoothingEnabled = false; g.drawImage(btnPics[key], b.x, y); if (on) { g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(b.x + 3, y + 3, b.w - 6, b.h - 10); } });
  }
  function mouse() { return { x: num(S.getMouseX()), y: num(S.getMouseY()) }; }
  /* where a click really was; the game itself only knows the place of the last frame */
  function spot(e) {
    var c = document.querySelector("canvas"), r = c && c.getBoundingClientRect(); if (!r || !r.width) return mouse();
    var k = Math.min(r.width / 960, r.height / 540); return { x: (e.clientX - r.left - (r.width - 960 * k) / 2) / k, y: (e.clientY - r.top - (r.height - 540 * k) / 2) / k };
  }
  /* clicks on our own buttons do not reach the game, or the character would walk there */
  function listen() {
    function hitting() {  /* the mob you are hitting right now */
      var P = player() && player().behaviors.getBehavior("ActorEvents_20"), t = P && P._TargetEnemy; if (!t || t.dead || t.recycled || num(G.AttackSelected) >= 0 || !(Date.now() - num(R.swing) < swingTime() * 1000 + 600)) return null; var id = mind(t)._MonsterID | 0; return num(G.MonsterAlive[id]) === 1 && num(G.MonsterHP[id]) > 0 ? t : null;
    }
    /* attacking the mob you are already hitting, with another click or with the attack key: the game would start all over */
    function again_(m) { var t = hitting(); return !!t && Math.abs(m.x + S.getScreenX() - t.getXCenter()) < 48 && Math.abs(m.y + S.getScreenY() - t.getYCenter()) < 70; }
    window.addEventListener("keydown", function (e) { try { if (ready && R && R.cls && R.state === "fight" && (e.keyCode === 17 || e.keyCode === num(G.OptionsListAccount[145])) && hitting()) e.stopImmediatePropagation(); } catch (x) { fail(x); } }, true);
    function eat(e) { e.stopImmediatePropagation(); return e.type === "mousedown"; }
    function on(e) {
      if (!ready) return; if (R && R.cls && R.state === "travel") { eat(e); return; } var m = spot(e), hit = null; if (!R) { if (choosing() && startClick(m, e.type)) eat(e); return; } if (!R.cls || menuOpen() || R.state === "over") return;
      try {
        if (R.book) { if (m.y > 474) return; if (eat(e)) R.book = false; return; }
        if (m.x < 76 && m.y < 46 && !R.ask) { eat(e); return; } if (R.gym) { if (m.y > 474) return; if (eat(e)) gymClick(m); return; } if (R.drill) { hit = gymButtons().filter(function (b) { return inside(m, b); })[0]; if (hit) { if (eat(e)) hit.f(); return; } }
        if (m.x > 6 && m.x < 110 && m.y > 44 && m.y < 76 && !R.route) { if (eat(e)) R.book = true; return; }
        if (R.ask) { if (R.ask.open && R.ask.prize && R.rerolls > 0 && inside(m, rerollAt()) && eat(e)) reroll(); return; }
        if (R.state === "fight" && again_(m)) { eat(e); return; }
        if (R.tut) { if (inside(m, skipAt()) || inside(m, nextAt())) { if (eat(e)) tutClick(m); return; } }
        if (R.jobAsk && R.choose) { if (m.y > 474) return; if (eat(e)) jobClick(m); return; }
        if ((R.swaps || []).length && R.state === "clear") { if (m.y > 474) return; if (eat(e) && Date.now() > R.free) swapClick(m); return; }
        if (R.wheel) { if (m.y > 474) return; if (eat(e)) wheelClick(m); return; }
        if (R.talk) { if (m.y > 474) return; if (eat(e)) talkClick(m); return; }
        if (R.state !== "clear" || R.shop) return; if (R.event && !R.route && !R.event.done && onPerson(m)) { if (eat(e)) openTalk(); return; }
        if (R.route) { if (m.y > 474) return; } else { hit = buttons().filter(function (b) { return inside(m, b); })[0]; if (!hit) return; }
        if (!eat(e)) return; if (hit) hit.f(); else if (m.x > 904 && m.y < 58) { R.route = null; R.free = 0; } else if (R.route.over >= 0 && Date.now() - R.route.t > 350) take(R.ways[R.route.over]);
      } catch (x) { fail(x); }
    }
    ["pointerup", "mouseup"].forEach(function (n) { window.addEventListener(n, function (e) { if (!R && ready && choosing() && here()) { var m = spot(e); if (tree && n === "mouseup") treeUp(m); if (tree || prog || inside(m, progAt()) || Date.now() - treeClick.t < 300 || inside(m, treeAt()) || inside(m, gymAt()) || inside(m, { x: PX, y: PY, w: PW, h: PH })) e.stopImmediatePropagation(); } }, true); });  /* or the character behind it gets chosen */
    ["pointerdown", "mousedown", "click"].forEach(function (n) { window.addEventListener(n, on, true); });
  }
