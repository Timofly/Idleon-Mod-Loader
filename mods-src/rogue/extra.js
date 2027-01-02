
  /* ================= waves: easy maps have few big ones, hard maps many small ones ================= */
  var WAVEN = [2, 3, 4, 6], MOBN = [[7, 6, 5, 4], [9, 7, 6, 5], [9, 7, 6, 5]];
  function wavesOf(w, world, step) {  /* [how many waves, how many mobs in each] */
    if (w.kind === "boss") return [1, 1]; var t = w.twist; if (w.kind === "tough") return [2, 2 + (t === "swarm" ? 1 : 0)]; return [WAVEN[w.d] + (t === "long" ? 1 : 0), MOBN[world][w.d] + (t === "swarm" ? 2 : 0) - (!world && !step ? 2 : 0)].map(function (v, i) { return i && t === "horde" ? Math.min(14, v * 2) : v; });
  }
  function wavesText(w, world, step) { var n = wavesOf(w, world, step); return w.kind === "tough" ? "2 waves, the big one comes twice" : n[0] + " waves of " + n[1] + " mobs"; }
  function waveMobs(i) {  /* who is (still) in this wave: [[mob, how many], ...] */
    var l = R.waves && R.waves[i], n = {}, o = []; if (!l) return o; function one(k) { if (!n[k]) { n[k] = [k, 0]; o.push(n[k]); } n[k][1]++; }
    if (i > R.wave) l.forEach(one); else { Object.keys(R.mobs).forEach(function (m) { var q = R.mobs[m]; if (!q.toy && alive(q)) one(q.key); }); (R.pend || []).forEach(one); } return o;
  }
  function face_(k) { var id = "mob" + k; return kept[id] || (kept[id] = mobPic(k)); }
  function waveBar(g) {  /* this wave and the next one, in the frame of IdleOn's dungeon */
    if (!R.waves || R.kind === "boss" || R.tut || R.state !== "fight" || R.wave !== 0) return; var age = Date.now() - num(R.fought), out = clamp((age - 5000) / 350, 0, 1); if (out >= 1) return; var sk = art("KillsSkullB"), x = 250, y = 50 - Math.round(out * out * 40), w = 440, l = waveMobs(R.wave), n = l.reduce(function (a, q) { return a + q[1]; }, 0); g.save(); g.globalAlpha = Math.min(1 - out, age / 200); var see = g.globalAlpha; g.imageSmoothingEnabled = false; plate(g, x, y, w, 54); g.fillStyle = "#1c1b30"; g.fillRect(x + 92, y + 7, 74, 40); g.fillStyle = "#4b5a96"; g.fillRect(x + 84, y + 9, 2, 36); g.fillRect(x + 172, y + 9, 2, 36);
    word(g, "Wave", x + 46, y + 22, 16, "#aab8ea"); word(g, (R.wave + 1) + " of " + R.waves.length, x + 46, y + 43, 20, "#ffffff"); if (sk) g.drawImage(sk, x + 97, y + 14); word(g, String(n), x + 143, y + 36, 28, "#ffffff");
    [["This wave:", l, "#ffffff"], ["Next wave:", waveMobs(R.wave + 1), "#aab1d0"]].forEach(function (q, i) {
      var yy = y + 22 + i * 21, xx = x + 258; word(g, q[0], x + 184, yy, 15, q[2], "left"); if (!q[1].length) { word(g, i ? "none, this is the last" : "done!", xx, yy, 15, i ? "#8089ad" : "#7dffa0", "left"); return; }
      q[1].slice(0, 3).forEach(function (m) { var p = face_(m[0]); g.globalAlpha = (i ? .75 : 1) * see; if (p) { var k = Math.min(1, 20 / p.height, 26 / p.width); g.drawImage(p, xx, Math.round(yy - 4 - p.height * k / 2), p.width * k, p.height * k); } g.globalAlpha = see; word(g, "x" + m[1], xx + 28, yy + 1, 15, q[2], "left"); xx += 56; }); });
    g.restore();
  }

  /* ================= special rooms: event rooms are places of their own, and the town before a boss is only the shop ================= */
  var PLACE_ = { Secretkeeper: [216, "#ff8a3d"], Picnic_Stowaway: [42, "#8fe36b"], Bandit_Bob: [73, "#ffcf5c"], Promotheus: [43, "#8fb4ff"], Giftmas_Blobulyte: [102, "#9fe6ff"], Mr_Pigibank: [43, "#ffd84d", 560], Tiki_Chief: [37, "#c98bff"], Clown: [43, "#ff6fd8", 560], Cowbo_Jones: [73, "#ffcf5c"] };
  function roomOf(i) { return PLACE_[EVENTS[i].who]; }
  function actorsOf(t, f) { (S.getActorsOfType(S.getActorType(t)) || []).forEach(function (a) { if (a && !a.dead && !a.recycled) f(a); }); }
  function cleanRoom() {  /* who lives there steps aside */
    if (R.kind === "shop") { actorsOf(83, function (a) { a.disableActorDrawing(); }); actorsOf(53, function (a) { if (!/Shop/.test(a.getAnimation())) a.disableActorDrawing(); }); actorsOf(358, function (a) { a.disableActorDrawing(); }); actorsOf(672, function (a) { if (!/^Leafe/.test(a.getAnimation())) a.disableActorDrawing(); }); }
    else if (R.kind === "event") actorsOf(83, function (a) { if (R.at[0] === 102 || R.at[0] === 43) a.disableActorDrawing(); });
  }
  function shopSpot() { var s = null; actorsOf(53, function (a) { if (/Shop/.test(a.getAnimation()) && !/Smoke/.test(a.getAnimation())) s = { x: a.getXCenter(), y: a.getY() + a.getHeight() }; }); return s; }
  function toShop() {  /* start right in front of it */
    var s = shopSpot(); if (!s) return; var l = nodes().filter(function (n) { return num(G.NodeX[n[0]]) < s.x + 20 && num(G.NodeLength[n[0]]) > s.x - 20; }).sort(function (a, b) { return Math.abs(footY(a[0]) - s.y) - Math.abs(footY(b[0]) - s.y); }); if (l.length) { var n = l[0][0]; stand(n, clamp(s.x + 130, num(G.NodeX[n]) + 40, num(G.NodeLength[n]) - 40)); R.stall = { x: s.x, y: footY(n) }; }
  }
  /* everything around gets darker, and light in the color of the room falls on the one thing that matters */
  function glow(g, x, y, c, now, k) {
    var ox = S.getScreenX(), oy = S.getScreenY(), q = g.createRadialGradient(x, y - 50, 90, x, y - 50, 560), i; if (k <= 0) return; g.save(); q.addColorStop(0, "rgba(10,6,24,0)"); q.addColorStop(.45, "rgba(10,6,24," + .34 * k + ")"); q.addColorStop(1, "rgba(10,6,24," + .74 * k + ")"); g.fillStyle = q; g.fillRect(ox - 4, oy - 4, 968, 484);
    g.globalCompositeOperation = "lighter"; q = g.createRadialGradient(x, y - 40, 4, x, y - 40, 150); q.addColorStop(0, c); q.addColorStop(1, "rgba(0,0,0,0)"); g.globalAlpha = (.2 + .05 * Math.sin(now / 500)) * k; g.fillStyle = q; g.fillRect(x - 150, y - 190, 300, 300); g.globalCompositeOperation = "source-over";
    for (i = 0; i < 18; i++) { var u = (now / (3600 + i * 130) + i * .37) % 1, px = x + Math.sin(i * 2.4) * 130 + Math.sin(now / 700 + i) * 10, r = i % 3 ? 3 : 4; g.globalAlpha = Math.sin(u * Math.PI) * .85 * k; g.fillStyle = i % 4 ? c : "#ffffff"; g.fillRect(Math.round(px), Math.round(y - u * 190), r, r); } g.restore();
  }
  function eventPic(w, W, H) {  /* on the card: only the shape of who is waiting */
    var c = cv(W, H), g = c.getContext("2d"), col = roomOf(w.ev)[1], q = g.createRadialGradient(W / 2, H / 2, 6, W / 2, H / 2, W * .6), p = person(EVENTS[w.ev].who), i; g.fillStyle = "#120c22"; g.fillRect(0, 0, W, H); q.addColorStop(0, col); q.addColorStop(1, "rgba(18,12,34,0)"); g.globalAlpha = .75; g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    if (p) { var f = p.f[0], k = Math.min(2, 92 / f.height, 150 / f.width), s = cv(f.width, f.height), z = s.getContext("2d"); z.drawImage(f, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = "#120c22"; z.fillRect(0, 0, f.width, f.height); g.imageSmoothingEnabled = k < 1; g.drawImage(s, Math.round(W / 2 - f.width * k / 2), Math.round(H - 4 - f.height * k), f.width * k, f.height * k); }
    for (i = 0; i < 16; i++) { g.fillStyle = i % 3 ? col : "#ffffff"; g.globalAlpha = .7; g.fillRect(Math.round((i * 67 + 13) % W), Math.round((i * 41 + 9) % (H - 20)), 3, 3); } return c;
  }

  /* ================= the first run explains itself: not how IdleOn works, but how a run does ================= */
  var LESSON = [
    ["One life", "You start with almost nothing. Whatever you find is only for this run, and when you die, it's over.", "CompassUpg28"],
    ["Get stronger", "Beat all waves of a map, then take one card: a new attack, an upgrade, a weapon, armor or an item. Or heal, or try the wheel.", "DungRNG3_x1"],
    ["Choose your way", "You pick the next map yourself. Harder ones are more dangerous, but they give better cards and more cash.", "CaveSkull"],
    ["Dodge!", "Red marks show where an attack will land. Press Shift to dash. Nothing can hit you while you do.", "CompassUpg35"],
    ["Shop and boss", "After five maps comes a shop, then the boss of the world. Beat it, and your class becomes a better one. There are three worlds.", "Cash_x1"],
    ["Flurbos stay", "Every map gives you Flurbos, even in a run you lose. Spend them on talents before you start. Good luck!", "DungCredits2_x1"]
  ];
  function lessons() { return !store().tut2 && R.world === 0 && R.step === 0 && R.kind === "map"; }
  function tutStart() { R.tut = { n: 0, t: Date.now(), dash: R.dashed }; R.waves = null; R.state = "fight"; }
  function tutEnd() { R.tut = null; store().tut2 = 1; keep(); banner = { text: "Here they come!", sub: wavesText(R.way, R.world, R.step), t: Date.now() }; R.safe = Date.now() + 1500; later(900, fight); }
  function tutNext() { var T = R.tut; if (T.n >= LESSON.length - 1) { tutEnd(); return; } T.n++; T.t = Date.now(); T.dash = R.dashed; }
  function tutTick() { var T = R.tut, now = Date.now(); if (!T || R.state !== "fight") return; R.safe = now + 400; if (T.n === 3 && R.dashed && R.dashed !== T.dash && now - T.t > 300) { if (!T.ok) T.ok = now; else if (now - T.ok > 700) { T.ok = 0; tutNext(); } } }
  function skipAt() { return { x: 244, y: 176, w: 84, h: 32 }; }
  function nextAt() { return { x: 622, y: 176, w: 96, h: 32 }; }
  function tutClick(m) { if (inside(m, skipAt())) { note = null; tutEnd(); return true; } if (inside(m, nextAt())) { if (Date.now() - R.tut.t > 200) tutNext(); return true; } return false; }
  function paintTut(g, now) {
    var T = R.tut; if (!T || R.state !== "fight") return; var L = LESSON[T.n], x = 230, y = 62, k = clamp((now - T.t) / 200, 0, 1), last = T.n === LESSON.length - 1, m = mouse(), p = art(L[2]), i, n = LESSON.length; g.save(); plate(g, x, y, 500, 154); g.globalAlpha = k; g.imageSmoothingEnabled = false; g.fillStyle = "#1c1b30"; g.fillRect(x + 14, y + 14, 70, 70); if (p) g.drawImage(fitTo(p, 56), x + 21, y + 21); word(g, L[0], x + 98, y + 34, 26, T.ok ? "#7dffa0" : "#ffe27a", "left"); word(g, T.ok ? "Nice!" : T.n + 1 + " of " + n, x + 484, y + 30, 18, T.ok ? "#7dffa0" : "#aab8ea", "right");
    g.font = "18px " + FONT; wrapText(g, L[1], 384).forEach(function (l, i) { word(g, l, x + 98, y + 56 + i * 19, 18, "#ffffff", "left"); }); g.globalAlpha = 1; for (i = 0; i < n; i++) { g.fillStyle = "#17131f"; g.fillRect(x + 250 - n * 12 + i * 24, y + 126, 20, 9); g.fillStyle = i < T.n ? "#7dffa0" : i === T.n ? "#ffe27a" : "#4b5a96"; g.fillRect(x + 252 - n * 12 + i * 24, y + 128, 16, 5); }
    [["skip", "Skip", skipAt()], [last ? "go" : "next", last ? "Let's go" : "Next", nextAt()]].forEach(function (q) { if (last && q[0] === "skip") return; var b = q[2]; if (!btnPics[q[0]]) btnPics[q[0]] = button(b.w, b.h, q[1], null); g.drawImage(btnPics[q[0]], b.x, b.y - (inside(m, b) ? 2 : 0)); }); g.restore();
  }

  /* ================= after a map: the item, a full heal, or the wheel =================
     the wheel is IdleOn's own. Nothing is rigged: it stops anywhere, and the color under the pointer decides */
  var COLORS = [["cyan", [27, 255, 252], 0], ["pink", [234, 110, 217], 1], ["red", [231, 80, 77], 2], ["orange", [242, 156, 29], 3], ["green", [175, 226, 76], 4], ["brown", [211, 178, 178], 5]], GOLD = [["cyan", [27, 255, 252], 0], ["pink", [221, 79, 220], 1], ["red", [231, 80, 77], 2], ["purple", [123, 62, 230], 3]], odds = {}, board = null;
  function wheelName() { return R.goldWheel ? "EventWheel_1" : "Wheel"; }
  function wheelPic() { return art(wheelName()); }
  function colorAt(deg) {  /* the color at this angle of the wheel; null on the lines in between */
    var p = wheelPic(), wn = wheelName(); if (!colorAt[wn]) colorAt[wn] = p.getContext("2d").getImageData(0, 0, p.width, p.height).data; var a = deg * Math.PI / 180, x = Math.round(213 + 150 * Math.cos(a)), y = Math.round(213 + 150 * Math.sin(a)), i = (y * p.width + x) * 4, d = colorAt[wn], got = null; (R.goldWheel ? GOLD : COLORS).forEach(function (c) { if (Math.abs(d[i] - c[1][0]) + Math.abs(d[i + 1] - c[1][1]) + Math.abs(d[i + 2] - c[1][2]) < 30) got = c[2]; }); return got;
  }
  function chances() { if (odds[wheelName()]) return odds[wheelName()]; var n = [0, 0, 0, 0, 0, 0], t = 0; for (var i = 0; i < 7200; i++) { var c = colorAt(i / 20); if (c !== null) { n[c]++; t++; } } return (odds[wheelName()] = n.map(function (v) { return v / t * 100; })); }
  function coinsOf() { return price(120); }
  function prizes() {
    if (R.goldWheel) return [["A Legendary card", RARE[4], function () { won(4); }, "DungRNG4_x1"], ["Two Epic cards", RARE[3], function () { won(3); won(3); }, "DungRNG3_x1"], ["$" + coinsOf() * 2, "#ffe27a", function () { money(coinsOf() * 2); }, "Cash_x1"], ["An Epic card", RARE[3], function () { won(3); }, "DungRNG3_x1"]];
    var full = rel("breather"); return [["A Legendary card", RARE[4], function () { won(4); }, "DungRNG4_x1"], ["$" + coinsOf(), "#ffe27a", function () { money(coinsOf()); }, "Cash_x1"], ["An Epic card", RARE[3], function () { won(3); }, "DungRNG3_x1"], full ? ["$" + coinsOf() * 2, "#ffe27a", function () { money(coinsOf() * 2); }, "Cash_x1"] : ["Heal to full", "#ff8d8d", function () { G.PlayerHP = maxHP(); }, "Heart_x1"], ["A Rare card", RARE[2], function () { won(2); }, "DungRNG2_x1"], ["Nothing, sorry", "#a5978f", function () { }, "CaveSkull"]];
  }
  function won(r) { var w = { d: 2, r: r, prize: pick(["weapon", "gear", "item", "attack"]) }; R.prizes.push({ ids: offer(w), of: w, text: "Take your prize" }); }
  function mapPrize() { return R.prizes.filter(function (p) { return p.way; })[0]; }
  function dropPrize() { var p = mapPrize(); R.prizes = R.prizes.filter(function (q) { return q !== p; }); }
  function healInstead() { if (!mapPrize()) return; dropPrize(); G.PlayerHP = maxHP(); R.free = Date.now(); note = { text: "Healed to full HP", t: Date.now(), ms: 2200 }; }
  function best() { var b = 0, T = G.CustomMaps.h.DungItems.h; R.prizes[0].ids.forEach(function (i) { if (T[i]) b = Math.max(b, num(T[i][3])); }); return Math.min(4, b); }
  function openWheel() { chances(); R.wheel = { n: 0, a: Math.random() * 360, t: Date.now(), st: "wait", win: -1 }; }
  function most() { return R.goldWheel ? 1 : 3; }  /* the golden one always wins, so it turns once */
  function spinCost() { return R.wheel.n ? Math.round(price(100) * R.wheel.n * (job("plunder") ? .7 : 1) * (has_t("spin") ? .5 : 1)) : 0; }
  function canSpin() { var w = R.wheel; return w.n < most() && w.st !== "spin" && (w.n ? cash() >= spinCost() : !!mapPrize()); }
  function spin() {
    var w = R.wheel, c = null, a; if (!canSpin()) return; if (w.n) money(-spinCost()); else dropPrize(); w.n++; do { a = Math.random() * 360; c = colorAt(270 - a); } while (c === null);  /* turned by a, the pointer on top shows what was at 270 - a */
    w.from = w.a % 360; w.to = a + 360 * 6; w.t = Date.now(); w.ms = 4600; w.st = "spin"; w.win = c;
  }
  var WX = 176, WY = 38, BX = 622, BY = 2;
  function spinAt() { return { x: 18, y: 396, w: 150, h: 46 }; }
  function exitAt() { return { x: BX + 256, y: BY + 56, w: 64, h: 54 }; }
  function wheelClick(m) { var w = R.wheel; if (w.st === "spin" || Date.now() - w.t < 250) return; if (inside(m, exitAt())) { R.wheel = null; R.free = Date.now() - 300; return; } if (inside(m, spinAt())) spin(); }
  function boardPic() {  /* the prize board, with our prizes in its rows */
    if (board) return board; var p = art("WheelPrizes"), c = cv(p.width, p.height), g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.drawImage(p, 0, 0); g.drawImage(p, 70, 126, 1, 312, 20, 126, 210, 312); g.drawImage(p, 236, 90, 3, 12, 230, 126, 9, 312); g.drawImage(p, 70, 126, 1, 312, 229, 126, 1, 312); return (board = c);
  }
  function paintWheel(g, now) {
    var w = R.wheel, W = wheelPic(), P = art("WheelPointer"), e = now - w.t, k, jig = 0, m = mouse(), i; if (!W) return; if (w.st === "spin") { k = Math.min(1, e / w.ms); var z = 1 - Math.pow(1 - k, 3.2), old = w.a; w.a = w.from + (w.to - w.from) * z; jig = Math.min(1, (w.a - old) / 5) * Math.abs(Math.sin(w.a / 7)) * .35; if (k >= 1) { w.a = w.to % 360; w.st = "won"; w.t = now; var L = prizes(); w.text = L[w.win]; L[w.win][2](); } }
    g.save(); g.fillStyle = "rgba(12,10,24,.88)"; g.fillRect(0, 0, 960, 474); g.imageSmoothingEnabled = false; g.save(); g.translate(WX + 213, WY + 213); g.rotate(w.a * Math.PI / 180); g.drawImage(W, -213, -213); g.restore(); if (P) { g.save(); g.translate(WX + 214, WY - 52 + 50); g.rotate(-jig); g.drawImage(P, -15, -50); g.restore(); }
    g.drawImage(boardPic(), BX, BY); var C_ = chances(), L2 = prizes(); for (i = L2.length; i < 6; i++) g.drawImage(art("WheelPrizes"), 70, 430, 1, 12, BX + 17, BY + 82 + i * 50, 215, 50); for (i = 0; i < L2.length; i++) { var y = BY + 134 + i * 50, hit = w.st === "won" && w.win === i; if (hit) { g.fillStyle = "rgba(255,226,122," + (.12 + .12 * Math.sin(now / 130)) + ")"; g.fillRect(BX + 19, y + 1, 211, 44); } var fr = (R.goldWheel ? GOLD : COLORS)[i][1], ip = art(L2[i][3]); g.fillStyle = "#17131f"; g.fillRect(BX + 24, y + 3, 40, 40); g.fillStyle = "rgb(" + fr + ")"; g.fillRect(BX + 26, y + 5, 36, 36); g.fillStyle = "#1f1613"; g.fillRect(BX + 29, y + 8, 30, 30); if (ip) g.drawImage(fitTo(ip, 28), BX + 30, y + 9); fitWord(g, L2[i][0], BX + 72, y + 22, 19, L2[i][1], 154, "left"); word(g, (C_[i] < 10 ? C_[i].toFixed(1) : Math.round(C_[i])) + "%", BX + 72, y + 39, 14, "#b9a79c", "left"); if (hit) { var f = art("WheelWin"); if (f) g.drawImage(f, BX + 17, y - 2, 216, 50); } }
    g.textAlign = "center"; fitWord(g, R.goldWheel ? "Everything wins today!" : "What will it be?", BX + 125, BY + 106, 15, "#cdb9ad", 190); word(g, R.goldWheel && (!w.n || w.st === "spin") ? "Only one spin!" : w.n >= most() && w.st !== "spin" ? "That was it!" : ["First spin", "Second spin", "Last spin"][Math.min(2, w.st === "spin" ? w.n - 1 : w.n)], 93, 250, 24, "#ffe27a"); plate(g, 18, 264, 150, 118); var cs = spinCost(), c$ = art("Cash_x1"), end = w.n >= most() && w.st !== "spin"; word(g, end ? "You are out" : !w.n && w.st !== "spin" ? "You give up" : "Again for", 93, 290, 17, "#c3c9e2"); if (end) word(g, "of spins", 93, 312, 17, "#c3c9e2"); else if (!w.n && w.st !== "spin") { word(g, "your item", 93, 313, 20, "#ffffff"); word(g, "for this one", 93, 332, 16, "#ffffff"); } else { word(g, "$" + cs, 93, 320, 30, cash() >= cs ? "#ffe27a" : "#ff7070"); }
    if (c$) g.drawImage(fitTo(c$, 20), 40, 350); fitWord(g, String(Math.floor(cash())), 66, 366, 18, "#ffe27a", 90, "left"); var b = spinAt(), ok = canSpin(), on = ok && inside(m, b); if (!btnPics.spin) btnPics.spin = button(b.w, b.h, "Spin it!", null); g.globalAlpha = ok ? 1 : .4; g.drawImage(btnPics.spin, b.x, b.y - (on ? 3 : 0)); g.globalAlpha = 1; if (inside(m, exitAt()) && w.st !== "spin") { g.globalCompositeOperation = "lighter"; g.fillStyle = "rgba(255,255,255,.14)"; var x_ = exitAt(); g.fillRect(x_.x + 3, x_.y + 2, 58, 49); g.globalCompositeOperation = "source-over"; }
    if (w.st === "won") { var s = Math.min(1, (now - w.t) / 220), big = Math.round(44 * (1.5 - .5 * s)); g.globalAlpha = s; word(g, w.win === 5 ? "Unlucky!" : w.text[0] + "!", WX + 213, WY + 226, big, w.text[1]); if ((R.goldWheel ? w.win !== 2 : [0, 2, 4].indexOf(w.win) !== -1)) word(g, "Pick your card when you leave", WX + 213, WY + 256, 18, "#ffffff"); }
    g.restore();
  }
