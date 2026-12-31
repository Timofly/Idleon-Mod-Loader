
  /* ================= the top of the screen: what the real dungeon shows there goes, what a run needs comes ================= */
  function hideTop() { if (!R.cls && R.state === "travel") return; var U = hud()._UIinventory10; [0, 1, 2, 3, 7, 8].forEach(function (i) { if (U[i] && U[i].set_alpha) U[i].set_alpha(0); }); U[4].forEach(function (p) { if (p && p.set_alpha) p.set_alpha(0); }); }
  function gone(s, x, y) { return R && R.cls && R.state !== "over" && (y < 80 && x < 660 && !menuOpen() || Math.abs(y - 521) < 2 && x < 400 && /^\d+\/\d+$/.test(s)); }
  /* IdleOn's own dungeon panel, in any size: its corners stay, the rest is stretched */
  function plate(g, x, y, w, h) {
    var p = art("DungShopBG"), c = 8, i, j; if (!p) return; var X = [0, c, p.width - c], Y = [0, c, p.height - c], W = [c, p.width - 2 * c, c], H = [c, p.height - 2 * c, c], DX = [x, x + c, x + w - c], DY = [y, y + c, y + h - c], DW = [c, w - 2 * c, c], DH = [c, h - 2 * c, c]; g.save(); g.imageSmoothingEnabled = false; for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) g.drawImage(p, X[i], Y[j], W[i], H[j], DX[i], DY[j], DW[i], DH[j]); g.restore();
  }
  /* the gold star of IdleOn's falling stars; dark if it is not there yet */
  var gold = null; function star(g, x, y, r, c) { if (!gold) { var p = piece("479:4", 0, 0)[0]; gold = trim((function () { var q = cv(17, p.height); q.getContext("2d").drawImage(p, 0, 0); return q; })()); } var dark = c === "#3a3a58", k = r * 2.3 / gold.width; g.save(); g.imageSmoothingEnabled = k < 1; if (dark) { g.globalAlpha = .4; g.filter = "grayscale(1) brightness(.6)"; } g.drawImage(gold, x - gold.width * k / 2, y - gold.height * k / 2, gold.width * k, gold.height * k); g.restore(); }
  function topBar(g) {
    if (!R.cls || !player()) return; var m = mouse(), T = G.CustomMaps.h.DungItems.h, tip = null, over = null, i; g.save(); g.imageSmoothingEnabled = false;
    plate(g, 6, 6, 104, 36); var c = art("Cash_x1"); if (c) g.drawImage(fitTo(c, 28), 11, 10); fitWord(g, String(Math.floor(cash())), 72, 31, 22, "#ffe27a", 62);
    var ids = Object.keys(G.DungItems.h).map(Number).filter(function (n) { return n < 48 && num(G.DungItems.h[n]) > 0; }), step = Math.min(38, 540 / Math.max(1, ids.length));
    ids.forEach(function (n, q) { var x = 118 + Math.round(q * step), p = art("DungItems" + n), k = num(G.DungItems.h[n]); g.fillStyle = "#17131f"; g.fillRect(x, 6, 36, 36); g.fillStyle = RARE[num(T[n][3])]; g.fillRect(x + 2, 8, 32, 32); g.fillStyle = "#1c1b30"; g.fillRect(x + 4, 10, 28, 28); if (p) g.drawImage(fitTo(p, 28), x + 4, 10); if (k > 1) word(g, "x" + k, x + 28, 41, 14, "#ffffff"); if (m.x > x && m.x < x + step && m.y > 6 && m.y < 42) tip = { x: x, n: n, k: k }; });
    /* where you are */
    plate(g, 700, 6, 254, 46); if (R.state !== "travel" || !R.here || E.scene.ID === S.getIDForScene(G.CustomLists.h.MapName[R.at[0]])) R.here = { at: R.at[0], w: Math.floor(R.at[0] / 50), d: R.way ? R.way.d : 0, kind: R.kind, stop: (R.kind === "boss" ? ROOMS : R.step) + 1 };  /* from the map itself, and only once it is there */
    var H = R.here, D = DIFF[H.d], boss = H.kind === "boss", shopNow = H.kind === "shop", evNow = H.kind === "event", stop = H.stop, tag = shopNow ? "Shop" : evNow ? "Event" : boss ? H.d === 3 ? "Extreme boss" : "Boss" : D.name; fitWord(g, WORLDS[H.w].name + "  " + stop + "/" + (ROOMS + 1), 712, 27, 18, "#ffffff", 150, "left"); fitWord(g, tag, 944, 27, 18, shopNow || evNow ? "#ffe27a" : D.c, 80, "right");
    fitWord(g, R.state === "clear" ? shopNow || evNow ? "Take your time" : "Cleared!" : boss ? "Good luck!" : R.waves ? "Wave " + Math.max(1, R.wave + 1) + " of " + R.waves.length + "   Mobs left: " + num(R.left) : "Get ready", 712, 45, 16, "#c9cfe4", 232, "left");
    if (!menuOpen()) {  /* the third bar at the bottom: how far through this world */
      paintStamina(g); word(g, "Map", 153, 530, 14, "#ffffff"); g.fillStyle = "#17131f"; g.fillRect(168, 517, 224, 15); var part_ = 220 / (ROOMS + 1); for (i = 0; i <= ROOMS; i++) { g.fillStyle = i < stop - 1 || i === stop - 1 && (R.state === "clear" || H.at !== R.at[0]) ? "#7ddc5c" : i === stop - 1 ? "#ffe27a" : "#34344f"; g.fillRect(Math.round(170 + i * part_), 519, Math.round(part_) - 2, 11); }
      if (num(G.MenuType) === 6) { var L = G.AttackLoadout[num(G.OptionsList[1]) | 0] || []; for (i = 0; i < 6; i++) { var k = (R.names || {})[L[i]], n = k ? stars(k) : 0; if (n >= ULT) star(g, 582 + i * 61, 525, 9, "#ff9a3d"); else for (var s = 0; s < n - 1; s++) star(g, 582 + i * 61 + (s - (n - 2) / 2) * 11, 527, 5, "#ffe27a"); if (k && m.x > 554 + i * 61 && m.x < 610 + i * 61 && m.y > 476) over = k; } }
    }
    if (over) sheet(g, over, 500, 342, 440);
    if (!btnPics.book) btnPics.book = button(104, 30, "Attacks", null); g.drawImage(btnPics.book, 6, m.x > 6 && m.x < 110 && m.y > 44 && m.y < 76 ? 44 : 46);
    if (tip) { var t = T[tip.n], txt = String(t[4]).replace(/_/g, " ").replace("{", String(Math.round(num(t[6]) * tip.k * 10) / 10)), lines = [], cur = ""; g.font = "16px " + FONT; txt.split(" ").forEach(function (w) { if (g.measureText(cur + w).width > 250) { lines.push(cur); cur = ""; } cur += w + " "; }); lines.push(cur); plate(g, tip.x, 46, 276, 36 + lines.length * 18); word(g, String(t[0]).replace(/_/g, " "), tip.x + 12, 68, 18, RARE[num(t[3])], "left"); lines.forEach(function (s, i) { word(g, s, tip.x + 12, 87 + i * 18, 16, "#ffffff", "left"); }); }
    g.restore();
  }
