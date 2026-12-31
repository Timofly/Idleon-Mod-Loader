  /* ================= the dash: kick the feet in front and slide =================
     running up, the kick and getting up are IdleOn's own pictures of the character. Only the slide itself does not exist there:
     it is drawn here by the same rules. # line, o body, s shadow; one black line around, a shadow two pixels wide on the back */
  var SLIDE = {
    a: [
      ".......###",
      ".....##soo##",
      "....#ssooooo#",
      "....#soooooo#",
      "...#ssooooooo#......###",
      "...#ssooooooo#.....#ooo#",
      "...#ssooooooo#....#oooo#",
      "....#ssooooo#...##oooo#",
      "....#sssssss###ooooos#",
      ".....###sss##oooooss#",
      "...##sso###oooooos##...###",
      "..#sssssooooooooos#..##sso##",
      "..#ssss#soooooooos#.#sssoooo#",
      ".#ssss#.#sooooooooo##ssoooooo#..##",
      ".#sss#..#ssooooooooo#sssoosss#.#oo#",
      ".#oos#...#ssooooooooossss#sss###ooo#",
      "#oooo#...#sssoooooooooooooooosssooo#",
      "#ooo#.....#ssssooooooooooooooooooos#",
      ".###.......##ssssssooooooooooooooss#",
      ".............####ssssssssssssssss##",
      ".................################"],
    b: [
      ".......###",
      ".....##soo##",
      "....#ssooooo#",
      "....#soooooo#",
      "...#ssooooooo#",
      "...#ssooooooo#.......####",
      "...#ssooooooo#.....##oooo#",
      "....#ssooooo#...###oooooo#",
      "....#sssssss###oooooooos#",
      ".....###sss##oooooooss##",
      "...##sso###ooooooss##",
      "..#sssssoooooooos##...####",
      "..#ssss#sooooooos#..##ssoo##....##",
      ".#ssss#.#soooooooo##ssoooooo#..#oo#",
      ".#sss#..#ssoooooooo#ssooosooo#.#ooo#",
      ".#oos#...#ssoooooooossoss#soo###ooo#",
      "#oooo#...#sssooooooooooooo##sssoooo#",
      "#ooo#.....#ssssooooooooooooooooooos#",
      ".###.......##sssssoooooooooooooooss#",
      ".............####ssssssssssssssss##",
      ".................################"]
  };
  /* [picture, from when on, how far the weapon on the back leans]: ["8", 7] is picture 7 of IdleOn's animation 8 */
  var FILM = [["1", 1, 0, 0], ["8", 7, .11, -.2], ["a", 0, .23, -.75], ["b", 0, .45, -.75], ["a", 0, .64, -.75], ["Za", 0, .83, 0], ["Za", 1, .92, 0]], FW = 76, FH = 56;
  var TINT = { Warrior: [[255, 250, 250], [255, 189, 183]], Archer: [[247, 255, 247], [150, 233, 154]], Mage: [[254, 251, 255], [233, 195, 255]] };
  var STAMINA = 100, DASHCOST = 40, REGEN = 13, DASHTIME = 460, DASHWAY = 190, figs = {}, held = {};  /* stamina per dash and per second, how long and how far a dash is */
  /* the hat and the weapon come from the character itself, so they are always the ones you wear */
  function bmp(i) { var b = i.img || i; return b.get_bitmapData ? b.get_bitmapData() : b.bitmapData; }
  function hatOf(a) { return (a.attachedImages || []).filter(function (i) { try { var b = bmp(i); return b && b.width === 30 && b.height === 50; } catch (e) { return false; } })[0]; }
  function gearPics() {
    var now = Date.now(); if (now - num(R.gearT) < 400) return; R.gearT = now; var a = player(), W = (S.getActorsOfType(S.getActorType(24)) || [])[0], key = G.EquipmentOrder[0][0] + "|" + G.EquipmentOrder[0][1]; if (!a || R.gearKey === key) return;
    if (!W || W.currAnimationName !== "0" || a.currAnimationName !== "0") return; var im = hatOf(a), hat = G.EquipmentOrder[0][0]; if (!im && hat && hat !== "Blank") return; R.hatPic = im ? toCanvas(bmp(im)) : null; R.gunPic = toCanvas(W.currAnimation.get_bitmapData()); R.gearKey = key; figs = {};
  }
  function lavas(name, n) { var h = C["com.stencyl.Data"].get().resources.get(S.getActorType(20).spriteID).animations.h, a = null; Object.keys(h).forEach(function (i) { if (h[i].animName === name) a = h[i]; }); if (!a.graphicsLoaded) a.loadGraphics(); return toCanvas(a.frames[n]); }
  function bounds(c) {  /* what is drawn, and where the head is: its top is always three pixels wide */
    var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, x, y, t = -1, u = 0, l = 999, r = 0; for (y = 0; y < c.height; y++) for (x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 99) { if (t < 0) t = y; u = y; if (y === t) { l = Math.min(l, x); r = Math.max(r, x); } } return { top: t, bottom: u, hx: (l + r) / 2, hy: t + 5 };
  }
  function dyed(c, tint) {  /* his body is white and teal: in a run every class has its own colors */
    var o = cv(c.width, c.height), g = o.getContext("2d"), im = c.getContext("2d").getImageData(0, 0, c.width, c.height), d = im.data; for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 99 && d[i + 1] > 60) { var q = d[i] > 200 ? tint[0] : tint[1]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2]; } g.putImageData(im, 0, 0); return o;
  }
  function drawn(l) { var c = cv(36, l.length), g = c.getContext("2d"); l.forEach(function (s, y) { for (var x = 0; x < s.length; x++) if (s[x] !== ".") { g.fillStyle = s[x] === "#" ? "#000000" : s[x] === "o" ? "#f5ffff" : "#84e7ea"; g.fillRect(x, y, 1, 1); } }); return c; }
  function fig(k, plain) {
    var n = 0; FILM.forEach(function (f, i) { if (k >= f[2]) n = i; }); var F = FILM[n], own_ = SLIDE[F[0]], id = R.cls.name + F[0] + F[1] + (plain ? "p" : ""); if (figs[id]) return figs[id];
    var pic = dyed(own_ ? drawn(own_) : lavas(F[0], F[1]), TINT[R.cls.name]), b = bounds(pic), z = bounds(lavas("0", 0)), x0 = 38 - (own_ ? 16 : 47), y0 = FH - 1 - b.bottom, c = cv(FW, FH), g = c.getContext("2d"), hx = x0 + b.hx, hy = y0 + b.hy; g.imageSmoothingEnabled = false;
    /* hat and weapon lie over IdleOn's standing picture at a fixed place: the same place seen from the head */
    if (R.gunPic && !plain) { g.save(); g.translate(Math.round(hx), Math.round(hy + 9)); g.rotate(F[3]); g.drawImage(R.gunPic, -Math.round(z.hx), -Math.round(z.hy + 9)); g.restore(); }
    g.drawImage(pic, x0, y0); if (R.hatPic) g.drawImage(R.hatPic, Math.round(hx - z.hx + 32), Math.round(hy - z.hy + 1));
    if (plain) { g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(" + TINT[R.cls.name][1] + ")"; g.fillRect(0, 0, FW, FH); } return figs[id] = c;
  }
  function body() { var l = []; [20, 24, 573, 683].forEach(function (t) { (S.getActorsOfType(S.getActorType(t)) || []).forEach(function (a) { if (a && !a.dead && !a.recycled) l.push(a); }); }); return l; }
  function mayDash() { var a = player(); if (!a || !R.cls || R.dash || /^(travel|over)$/.test(R.state) || R.ask || R.route || R.book || R.shop || R.talk || menuOpen() || num(G.PlayerHP) <= 0) return false; var s = num(G.PlayerMoveMaps[0].h[user()]); return s < 3 && Math.abs(footY(a.behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0) - pc().y) < 14; }
  function dashNow() {
    if (!mayDash()) return; if (num(R.sta) < DASHCOST) { R.weak = Date.now(); return; } var a = player(), P = a.behaviors.getBehavior("ActorEvents_20"), v = a.getXVelocity(), d = held.l && !held.r ? -1 : held.r && !held.l ? 1 : Math.abs(v) > 1 ? (v < 0 ? -1 : 1) : P._PlayerDirection ? 1 : -1, now = Date.now();
    R.sta -= DASHCOST; R.dash = { t: now, d: d, x: pc().x, node: P._PlayerNode | 0, old: [], puff: 0 }; P._PlayerDirection = d > 0 ? 1 : 0; R.safe = Math.max(R.safe, now + DASHTIME + 60); hatOn(0); body().forEach(function (b) { b.disableActorDrawing(); });
  }
  function hatOn(v) { var im = R.hatPic && player() && hatOf(player()); if (im && im.set_alpha) im.set_alpha(v); }
  function dashTick() {
    var now = Date.now(), dt = clamp((now - num(R.staT || now)) / 1000, 0, .1), D = R.dash, a = player(); R.staT = now; if (R.sta === undefined) R.sta = STAMINA; if (!D) { if (now - num(R.dashed) > 450) R.sta = Math.min(STAMINA, R.sta + REGEN * dt); }
    G.PlayerMP = Math.floor(R.sta / STAMINA * num(A345._customBlock_DungeonStat("MP"))); if (!D) { gearPics(); return; } if (!a || R.state === "travel" || R.state === "over" || num(G.PlayerHP) <= 0) { endDash(); return; }
    var k = Math.min(1, (now - D.t) / DASHTIME), n = D.node, x = clamp(D.x + D.d * DASHWAY * (1 - Math.pow(1 - k, 1.7)), num(G.NodeX[n]) + 8, num(G.NodeLength[n]) - 8), M = G.PlayerMoveMaps, u = user(); D.now = x; D.k = k;
    M[0].h[u] = 1; M[1].h[u] = 0; M[2].h[u] = n; a.setXVelocity(0); a.setYVelocity(0); a.setX(x - 47); a.setY(footY(n) - 49); if (now - D.puff > 75 && k > .1 && k < .8) { D.puff = now; D.old.push([x, now, k]); } if (k >= 1) endDash();
  }
  function endDash() { var D = R.dash; R.dash = null; R.dashed = Date.now(); hatOn(1); body().forEach(function (b) { b.enableActorDrawing(); }); if (D && player() && R.state !== "travel") { var M = G.PlayerMoveMaps, u = user(); M[0].h[u] = 1; M[1].h[u] = 0; M[2].h[u] = D.node; } }
  function paintDash(g, now) {
    var D = R.dash; if (!D || D.now === undefined) return; var y = footY(D.node), f = { flip: D.d < 0, foot: true }, fast = clamp(Math.min(D.k / .15, (1 - D.k) / .35), 0, 1), dust = fx("199:4").f;
    D.old.forEach(function (o) { var e = now - o[1], i = Math.floor(e / 45); if (i < dust.length) stamp(g, dust[i], o[0] - D.d * 6, y - 5, .9, { a: .85 }); });  /* a little dust where the hand touches the ground */
    D.old.slice(-2).forEach(function (o) { var e = (now - o[1]) / 220; if (e < 1 && Math.abs(o[0] - D.now) > 14) stamp(g, fig(o[2], true), o[0], y + 2, 2, { flip: f.flip, foot: true, a: .32 * (1 - e) }); });
    g.fillStyle = "#ffffff"; [[10, 34, 30], [20, 26, 46], [30, 32, 24]].forEach(function (l) { g.globalAlpha = .55 * fast; var w = Math.round(l[2] * fast), x = D.now - D.d * l[1]; g.fillRect(Math.round(D.d > 0 ? x - w : x), Math.round(y - l[0]), w, 2); }); g.globalAlpha = 1;
    stamp(g, fig(D.k), D.now, y + 2, 2, f);
  }
  function paintStamina(g) {  /* the blue bar was mana, which nothing in a run needs */
    var s = num(R.sta), low = s < DASHCOST, now = Date.now(), red = now - num(R.weak) < 350; fitWord(g, "Stamina", 149, 511, 13, "#ffffff", 38); g.fillStyle = "#17131f"; g.fillRect(168, 498, 224, 15); g.fillStyle = "#34344f"; g.fillRect(170, 500, 220, 11); g.fillStyle = red ? "#ff7070" : low ? "#b58a2c" : "#ffc93d"; g.fillRect(170, 500, Math.round(220 * s / STAMINA), 11); g.fillStyle = "rgba(255,255,255,.3)"; g.fillRect(170, 500, Math.round(220 * s / STAMINA), 3);
    g.fillStyle = "#17131f"; for (var c = DASHCOST; c < STAMINA; c += DASHCOST) g.fillRect(170 + Math.round(220 * c / STAMINA) - 1, 500, 2, 11);
  }
  function dashKeys() {
    function key(e, on) { if (e.keyCode === 65 || e.keyCode === 37) held.l = on; if (e.keyCode === 68 || e.keyCode === 39) held.r = on; if (on && e.keyCode === 16 && !e.repeat && ready && R && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "")) try { dashNow(); } catch (x) { fail(x); } }
    window.addEventListener("keydown", function (e) { key(e, true); }, true); window.addEventListener("keyup", function (e) { key(e, false); }, true); window.addEventListener("blur", function () { held = {}; });
  }
