
  /* ================= the top of the screen: what the real dungeon shows there goes, what a run needs comes ================= */
  function hideTop() { if (!R.cls && R.state === "travel") return; var U = hud()._UIinventory10; [0, 1, 2, 3, 7, 8].forEach(function (i) { if (U[i] && U[i].set_alpha) U[i].set_alpha(0); }); U[4].forEach(function (p) { if (p && p.set_alpha) p.set_alpha(0); }); }
  function gone(s, x, y) { return R && R.cls && R.state !== "over" && (y < 80 && x < 660 && !menuOpen() || menuOpen() && y < 64 && x < 660 && num(G.MenuType) === 1 && num(G.MenuType2) === 0); }
  /* ================= the bars at the bottom: IdleOn's own mana bar is the stamina, its XP bar is the way through this world =================
     the game draws, moves and numbers them as always. Only their pictures, their names on the panel and what they show are new */
  var LETTERS = { S: [".WWWWW.", "WWWWWWW", "WW...WW", "WW.....", "WWWWWW.", ".WWWWWW", ".....WW", ".....WW", "WW...WW", "WWWWWWW", ".ccccc."], T: ["WWWWWW", "WWWWWW", "..WW..", "..WW..", "..WW..", "..WW..", "..WW..", "..WW..", "..WW..", "..WW..", "..cc.."],
    A: [".WWWWW.", "WWWWWWW", "WW...WW", "WW...WW", "WW...WW", "WWWWWWW", "WWWWWWW", "WW...WW", "WW...WW", "WW...WW", "cc...cc"], M: ["WW....WW", "WWW..WWW", "WWWWWWWW", "WWWWWWWW", "WW.WW.WW", "WW....WW", "WW....WW", "WW....WW", "WW....WW", "WW....WW", "cc....cc"], P: ["WWWWWW.", "WWWWWWW", "WW...WW", "WW...WW", "WW...WW", "WWWWWWW", "WWWWWW.", "WW.....", "WW.....", "WW.....", "cc....."] };
  var BAR = { sta: ["#ffc93d", "#fff0a6", "#d07a00"], low: ["#b58a2c", "#d8b766", "#7d5410"], weak: ["#ff5d5d", "#ffb0a0", "#b01c3a"], map: ["#6fd257", "#c2f7a4", "#2f8a3f"] }, barPics = {}, panels = {};
  function bd(c) { return BD.fromCanvas(c, true); }
  function barPic(k) {  /* the same three stripes as IdleOn's red and blue bar */
    if (!barPics[k]) { var c = cv(1, 14), g = c.getContext("2d"), q = BAR[k]; g.fillStyle = q[0]; g.fillRect(0, 0, 1, 14); g.fillStyle = q[1]; g.fillRect(0, 1, 1, 4); g.fillStyle = q[2]; g.fillRect(0, 9, 1, 5); barPics[k] = bd(c); } return barPics[k];
  }
  function ticks(k) {  /* thin lines: one dash each, one map each */
    if (k !== "map") k = "sta" + staMax() + "c" + dashCost(); if (!barPics["t" + k]) { var c = cv(218, 14), g = c.getContext("2d"), i, n = k === "map" ? ROOMS + 1 : staMax() / dashCost(); g.fillStyle = "rgba(20,14,26,.75)"; for (i = 1; i < n; i++) g.fillRect(Math.round(218 * i / n) - 1, 0, 2, 14); barPics["t" + k] = bd(c); } var im = A124._customBlock_addImgInst("Blank.png"); show(im, barPics["t" + k]); if (k !== "map") R.staTicks = im; return im;
  }
  function newTicks() { if (!R.staTicks) return; var im = R.staTicks; ticks("sta"); show(im, barPics["tsta" + staMax() + "c" + dashCost()]); R.staTicks = im; }
  function panel(n) {  /* MP and XP on the panel become STA and MAP, in the same letters */
    if (!panels[n]) { var c = asset(n), g; if (!c) return null; g = c.getContext("2d"); rename(g, 28, "STA");  panels[n] = bd(c); } return panels[n];
  }
  function rename(g, y0, text) {
    var x, y, im = g.getImageData(0, y0 - 1, 170, 13), d = im.data, set = {}, at = 138; function px(x, y) { return (y * 170 + x) * 4; } function put(x, y, q) { var i = px(x, y); d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; d[i + 3] = 255; }
    for (y = 0; y < 13; y++) { var clean = [139, 140, 141, 142].map(function (x) { var i = px(x, y); return [d[i], d[i + 1], d[i + 2]]; }); for (x = 143; x < 164; x++) put(x, y, clean[(x - 143) % 4]); }
    text.split("").forEach(function (l) { LETTERS[l].forEach(function (s, r) { for (var i = 0; i < s.length; i++) if (s[i] !== ".") set[at + i + "," + (r + 1)] = s[i] === "W" ? [255, 255, 255] : [150, 226, 235]; }); at += LETTERS[l][0].length + 1; });
    Object.keys(set).forEach(function (k) { var q = k.split(","), a = +q[0], b = +q[1]; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (o) { if (!set[a + o[0] + "," + (b + o[1])] && b + o[1] >= 0 && b + o[1] < 13) put(a + o[0], b + o[1], [22, 20, 30]); }); });
    Object.keys(set).forEach(function (k) { var q = k.split(","); put(+q[0], +q[1], set[k]); }); g.putImageData(im, 0, y0 - 1);
  }
  function wrapBars() {
    var add = A124._customBlock_addImgInst, grow = A124._customBlock_GrowImgInstREAL, attach = S.attachImageToActor, front = S.bringImageToFront;
    A124._customBlock_addImgInst = function (n) {
      var im = add.apply(this, arguments), p; if (!R || !im) return im; if (n === "VaultBut.png") show(im, bd(cv(1, 1))); var sk = /^UISkillIcon(\d+)\.png$/.exec(n), z = sk && combo((R.names || {})[sk[1]]); if (z) { var both = bothIcon(z.q), id = "s" + z.q.n; if (!barPics[id]) barPics[id] = bd(both); show(im, barPics[id]); return im; }
      if (n === "BarB2.png") { show(im, barPic("sta")); im.__rl = "sta"; R.staBar = im; R.staPic = "sta"; } else if (n === "BarY2.png") im.__rl = "map"; else if (/^UImain(_\w)?\.png$/.test(n) && (p = panel(n.slice(0, -4)))) show(im, p); return im;
    };
    A124._customBlock_GrowImgInstREAL = function (im) { if (R && im && im.__rl === "map") arguments[1] = 100 * Math.round(218 * xpDone()); return grow.apply(this, arguments); };
    S.attachImageToActor = function (im, a) { var v = attach.apply(this, arguments); if (R && im && im.__rl === "sta") attach.call(this, ticks(im.__rl), a, 169, im.__rl === "map" ? 519 : 500, 1); return v; };
    S.bringImageToFront = function (im) { if (R && im && im.__rl) return; return front.apply(this, arguments); };  /* the lines stay above their bar */
  }
  function xpText() { var d = lvData(R.base.name); return d.l >= TOP ? "MAX" : Math.floor(d.x) + "/" + xpNeed(d.l); }
  function xpDone() { var d = R && R.base && lvData(R.base.name); return !d ? 0 : d.l >= TOP ? 1 : clamp(d.x / xpNeed(d.l), 0, 1); }
  function mapDone() {  /* every wave brings you a little further */
    var H = R.here; if (!H) return 0; var part = R.state === "clear" || R.state === "travel" ? 1 : R.waves && R.waves.length ? clamp(num(R.wave) / R.waves.length, 0, 1) : 0; return clamp((H.stop - 1 + part) / (ROOMS + 1), 0, 1);
  }
  function barTick() {  /* too little for a dash: dark. Tried it anyway: red for a moment */
    var k = Date.now() - num(R.weak) < 350 ? "weak" : num(R.sta) < dashCost() ? "low" : "sta"; if (R.staBar && k !== R.staPic) { R.staPic = k; show(R.staBar, barPic(k)); }
  }
  /* IdleOn's own dungeon panel, in any size: its corners stay, the rest is stretched */
  function plate(g, x, y, w, h) {
    var p = art("DungShopBG"), c = 8, i, j; if (!p) return; var X = [0, c, p.width - c], Y = [0, c, p.height - c], W = [c, p.width - 2 * c, c], H = [c, p.height - 2 * c, c], DX = [x, x + c, x + w - c], DY = [y, y + c, y + h - c], DW = [c, w - 2 * c, c], DH = [c, h - 2 * c, c]; g.save(); g.imageSmoothingEnabled = false; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) g.drawImage(p, X[i], Y[j], W[i], H[j], DX[i], DY[j], DW[i], DH[j]); g.restore();
  }
  /* the gold star of IdleOn's falling stars; dark if it is not there yet */
  var gold = null; function star(g, x, y, r, c) { if (!gold) { var p = piece("479:4", 0, 0)[0]; gold = trim((function () { var q = cv(17, p.height); q.getContext("2d").drawImage(p, 0, 0); return q; })()); } var dark = c === "#3a3a58", k = r * 2.3 / gold.width; g.save(); g.imageSmoothingEnabled = k < 1; if (dark) { g.globalAlpha = .4; g.filter = "grayscale(1) brightness(.6)"; } g.drawImage(gold, x - gold.width * k / 2, y - gold.height * k / 2, gold.width * k, gold.height * k); g.restore(); }
  function topBar(g) {
    if (!R.cls || !player()) return; var m = mouse(), T = G.CustomMaps.h.DungItems.h, tip = null, over = null, i; g.save(); g.imageSmoothingEnabled = false;
    plate(g, 6, 6, 104, 36); var c = art("Cash_x1"); if (c) g.drawImage(fitTo(c, 28), 11, 10); fitWord(g, String(Math.floor(cash())), 72, 31, 22, "#ffe27a", 62);
    var ids = Object.keys(G.DungItems.h).map(Number).filter(function (n) { return n < 48 && num(G.DungItems.h[n]) > 0; }), off = relicBar(g, m), step = Math.min(38, (540 - off) / Math.max(1, ids.length));
    ids.forEach(function (n, q) { var x = 118 + off + Math.round(q * step), p = art("DungItems" + n), k = num(G.DungItems.h[n]); g.fillStyle = "#17131f"; g.fillRect(x, 6, 36, 36); g.fillStyle = RARE[num(T[n][3])]; g.fillRect(x + 2, 8, 32, 32); g.fillStyle = "#1c1b30"; g.fillRect(x + 4, 10, 28, 28); if (p) g.drawImage(fitTo(p, 28), x + 4, 10); if (k > 1) word(g, "x" + k, x + 28, 41, 14, "#ffffff"); if (m.x > x && m.x < x + step && m.y > 6 && m.y < 42) tip = { x: x, n: n, k: k }; });
    /* where you are */
    plate(g, 700, 6, 254, 46); if (R.state !== "travel" || !R.here || E.scene.ID === S.getIDForScene(G.CustomLists.h.MapName[R.at[0]])) R.here = { at: R.at[0], w: R.world, d: R.way ? R.way.d : 0, kind: R.kind, stop: (R.kind === "boss" ? ROOMS : R.step) + 1 };  /* from the map itself, and only once it is there */
    var H = R.here, D = DIFF[H.d], boss = H.kind === "boss", shopNow = H.kind === "shop", evNow = H.kind === "event", stop = H.stop, tag = shopNow ? "Shop" : evNow ? "Event" : boss ? H.d === 3 ? "Extreme boss" : "Boss" : D.name; fitWord(g, R.drill ? "Training" : WORLDS[H.w].name + "  " + stop + "/" + (ROOMS + 1), 712, 27, 18, "#ffffff", 150, "left"); fitWord(g, tag, 944, 27, 18, shopNow || evNow ? "#ffe27a" : D.c, 80, "right");
    fitWord(g, R.state === "clear" ? shopNow || evNow ? "Take your time" : "Cleared!" : boss ? "Good luck!" : R.waves && R.state === "fight" ? "Wave " + Math.max(1, R.wave + 1) + " of " + R.waves.length + "   Mobs left: " + (num(R.left) + (R.pend || []).length) : R.way && R.way.twist ? TWIST[R.way.twist] : String(G.CustomLists.h.MapDispName[H.at]).replace(/_/g, " "), 712, 45, 16, "#c9cfe4", 232, "left");
    if (!menuOpen()) {  /* the third bar at the bottom: how far through this world */
      if (num(G.MenuType) === 6) { var L = G.AttackLoadout[num(G.OptionsList[1]) | 0] || []; for (i = 0; i < 6; i++) { var k = (R.names || {})[L[i]], n = k ? stars(k) : 0; if (k && combo(k) || n >= ULT) star(g, 582 + i * 61, 525, 9, "#ff9a3d"); else for (var s = 0; s < n - 1; s++) star(g, 582 + i * 61 + (s - (n - 2) / 2) * 11, 527, 5, "#ffe27a"); if (k && m.x > 554 + i * 61 && m.x < 610 + i * 61 && m.y > 476) over = k; } }
    }
    waveBar(g); if (over) sheet(g, over, 500, 342, 440);
    if (!btnPics.book) btnPics.book = button(104, 30, "Attacks", null); g.drawImage(btnPics.book, 6, m.x > 6 && m.x < 110 && m.y > 44 && m.y < 76 ? 44 : 46);
    if (R.relTip) relicTip(g, R.relTip); if (R.jobTip) jobTip(g, R.jobTip); if (tip) { var t = T[tip.n], txt = String(t[4]).replace(/_/g, " ").replace("{", String(Math.round(num(t[6]) * tip.k * 10) / 10)), lines = [], cur = ""; g.font = "16px " + FONT; txt.split(" ").forEach(function (w) { if (g.measureText(cur + w).width > 250) { lines.push(cur); cur = ""; } cur += w + " "; }); lines.push(cur); plate(g, tip.x, 46, 276, 36 + lines.length * 18); word(g, String(t[0]).replace(/_/g, " "), tip.x + 12, 68, 18, RARE[num(t[3])], "left"); lines.forEach(function (s, i) { word(g, s, tip.x + 12, 87 + i * 18, 16, "#ffffff", "left"); }); }
    g.restore();
  }
