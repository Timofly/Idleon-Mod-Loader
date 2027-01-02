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
  var STAMINA = 100, DASHCOST = 50, REGEN = 16, DASHTIME = 460, DASHWAY = 190, figs = {}, held = {};  /* stamina per dash and per second, how long and how far a dash is */
  /* the hat and the weapon come from the character itself, so they are always the ones you wear */
  function bmp(i) { var b = i.img || i; return b.get_bitmapData ? b.get_bitmapData() : b.bitmapData; }
  function hatOf(a) { return (a.attachedImages || []).filter(function (i) { try { var b = bmp(i); return b && b.width === 30 && b.height === 50; } catch (e) { return false; } })[0]; }
  function gearPics() {
    var now = Date.now(); if (now - num(R.gearT) < 400) return; R.gearT = now; var a = player(), W = (S.getActorsOfType(S.getActorType(24)) || [])[0], key = G.EquipmentOrder[0][0] + "|" + G.EquipmentOrder[0][1] + "|" + G.EquipmentOrder[0][8]; if (!a || R.gearKey === key) return;
    if (!W || W.currAnimationName !== "0" || a.currAnimationName !== "0") return; var im = hatOf(a), hat = G.EquipmentOrder[0][8] !== "Blank" ? G.EquipmentOrder[0][8] : G.EquipmentOrder[0][0]; if (!im && hat && hat !== "Blank") return; R.hatPic = im ? toCanvas(bmp(im)) : null; R.gunPic = toCanvas(W.currAnimation.get_bitmapData()); R.gearKey = key; figs = {};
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
    var n = 0; FILM.forEach(function (f, i) { if (k >= f[2]) n = i; }); var F = FILM[n], own_ = SLIDE[F[0]], id = R.cls.name + look("skin") + F[0] + F[1] + (plain ? "p" : ""); if (figs[id]) return figs[id];
    var pic = dyed(own_ ? drawn(own_) : lavas(F[0], F[1]), skinTint()), b = bounds(pic), z = bounds(lavas("0", 0)), x0 = 38 - (own_ ? 16 : 47), y0 = FH - 1 - b.bottom, c = cv(FW, FH), g = c.getContext("2d"), hx = x0 + b.hx, hy = y0 + b.hy; g.imageSmoothingEnabled = false;
    /* hat and weapon lie over IdleOn's standing picture at a fixed place: the same place seen from the head */
    if (R.gunPic && !plain) { g.save(); g.translate(Math.round(hx), Math.round(hy + 9)); g.rotate(F[3]); g.drawImage(R.gunPic, -Math.round(z.hx), -Math.round(z.hy + 9)); g.restore(); }
    g.drawImage(pic, x0, y0); if (R.hatPic) g.drawImage(R.hatPic, Math.round(hx - z.hx + 32), Math.round(hy - z.hy + 1));
    if (plain) { g.globalCompositeOperation = "source-in"; g.fillStyle = "rgb(" + skinTint()[1] + ")"; g.fillRect(0, 0, FW, FH); } return figs[id] = c;
  }
  function body() { var l = []; [20, 24, 573, 683].forEach(function (t) { (S.getActorsOfType(S.getActorType(t)) || []).forEach(function (a) { if (a && !a.dead && !a.recycled) l.push(a); }); }); return l; }
  function mayDash() { var a = player(); if (!a || !R.cls || R.dash || /^(travel|over)$/.test(R.state) || R.ask || R.route || R.book || R.shop || R.talk || R.wheel || R.jobAsk || (R.swaps || []).length || menuOpen() || num(G.PlayerHP) <= 0) return false; var s = num(G.PlayerMoveMaps[0].h[user()]); return s < 3 && Math.abs(footY(a.behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0) - pc().y) < 14; }
  /* the dash does not stop at the end of a platform: it goes up or down a step, just like walking.
     Gives back where it leaves (from), where it lands (to) and on which platform (m), or nothing if there is none */
  function overEdge(n, x, d) {
    var e = num(d > 0 ? G.NodeLength[n] : G.NodeX[n]), y = footY(n), best = null; if ((e - x) * d > DASHWAY - 24) return null;
    nodes().forEach(function (q) {
      var m = q[0], a = num(G.NodeX[m]), b = num(G.NodeLength[m]), dy = footY(m) - y; if (m === n || q[1] < 60 || !real(m)) return; var near_ = d > 0 ? a : b, far_ = d > 0 ? b : a, j = (G.NodeNeighbors[n] || []).map(Number).indexOf(m), step = j !== -1 && num(G.NodeNeighborType[n][j]) === 0 && Math.abs(dy) < 76 && (near_ - e) * d > -46 && (near_ - e) * d < 36; if (!step) return;  /* only where you could walk too: nothing that floats there, and no falling down */
      var want = e + d * (dy < 0 ? 30 : clamp(34 + dy * .22, 34, 110)), to = d > 0 ? clamp(want, a + 16, b - 12) : clamp(want, a + 12, b - 16), gap = Math.max(0, (near_ - e) * d);
      if ((far_ - e) * d < 30 || gap > 36 || (to - e) * d < 6 || (to - x) * d > 330) return; var cost = Math.abs(dy) + gap; if (!best || cost < best.cost) best = { m: m, from: e - d * (dy < 0 ? 52 : 2), lip: dy < 0 ? (near_ - e) * d > 0 ? near_ - d * 4 : e - d * 4 : e, in_: near_ + d * 9, to: to, dy: dy, ms: (dy < 0 ? 120 : 110) + Math.abs(dy) * 1.1, cost: cost };
    }); return best;
  }
  function dashCost() { return perkOn("light2") ? 40 : DASHCOST; }
  function dashNow() {
    if (!mayDash()) return; if (num(R.sta) < dashCost()) { R.weak = Date.now(); return; } var a = player(), P = a.behaviors.getBehavior("ActorEvents_20"), v = a.getXVelocity(), d = held.l && !held.r ? -1 : held.r && !held.l ? 1 : Math.abs(v) > 1 ? (v < 0 ? -1 : 1) : P._PlayerDirection ? 1 : -1, now = Date.now();
    var n_ = P._PlayerNode | 0, x_ = pc().x, hop_ = overEdge(n_, x_, d), way = hop_ ? Math.max(DASHWAY, (hop_.to - x_) * d + 14) : DASHWAY;
    R.sta -= dashCost(); R.dash = { t: now, d: d, x: x_, y: footY(n_), node: n_, old: [], puff: 0, was: num(G.PlayerMoveMaps[0].h[user()]), hop: hop_, way: way, ms: DASHTIME * clamp(way / DASHWAY, 1, 1.4) }; P._PlayerDirection = d > 0 ? 1 : 0; R.safe = Math.max(R.safe, now + R.dash.ms + 60); hatOn(0); body().forEach(function (b) { b.disableActorDrawing(); });
  }
  function hatOn(v) { var im = R.hatPic && player() && hatOf(player()); if (im && im.set_alpha) im.set_alpha(v); }
  function dashTick() {
    var now = Date.now(), dt = clamp((now - num(R.staT || now)) / 1000, 0, .1), D = R.dash, a = player(); R.staT = now; if (R.sta === undefined) R.sta = staMax(); if (!D) { if (now - num(R.dashed) > 450) R.sta = Math.min(staMax(), R.sta + REGEN * (1 + tsum("sta") / 100) * (job("light") ? 1.5 : 1) * dt); }
    G.PlayerMP = Math.floor(R.sta); barTick(); if (!D) { gearPics(); return; } if (!a || R.state === "travel" || R.state === "over" || num(G.PlayerHP) <= 0) { endDash(); return; }
    var k = Math.min(1, (now - D.t) / D.ms), n = D.node, H = D.hop, M = G.PlayerMoveMaps, u = user(), step_ = clamp(now - num(D.last || now), 0, 50), v = D.way * 1.7 / D.ms * Math.pow(1 - k, .7), x = D.now === undefined ? D.x : D.now, r = 1; D.last = now;
    if (H && !D.in) {  /* over a step: a little hop that takes its time, no matter where the dash began. Going up, you wait at the edge until you are high enough */
      x += D.d * Math.max(v, .3) * step_; if (!D.up && (x - H.from) * D.d >= 0) D.up = now; r = D.up ? clamp((now - D.up) / H.ms, 0, 1) : 0; if (H.dy < 0 && r < .7 && (x - H.lip) * D.d > 0) x = H.lip;
      D.y = footY(n) + (H.dy < 0 ? H.dy * Math.sin(r * Math.PI / 2) - 10 * Math.sin(r * Math.PI) : H.dy * r * r - 8 * Math.sin(r * Math.PI)); if (r >= 1 && (x - H.in_) * D.d >= 0) { D.in = true; n = D.node = H.m; D.y = footY(n); a.behaviors.getBehavior("ActorEvents_20")._PlayerNode = n; } if (k >= 1 && !D.in && now - D.t < D.ms + 700) k = .97;
    } else { x += D.d * v * step_; x = clamp(x, num(G.NodeX[n]) + 8, num(G.NodeLength[n]) - 8); D.y = footY(n); }
    D.now = x; D.k = k; trailTick(D, now); R.safe = Math.max(R.safe, now + 60);
    M[0].h[u] = 1; M[1].h[u] = 0; M[2].h[u] = n; a.setXVelocity(0); a.setYVelocity(0); a.setX(x - 47); a.setY(D.y - 49); if (now - D.puff > 75 && k > .1 && k < .8) { D.puff = now; D.old.push([x, now, k, D.y, !H || !D.up || D.in]); } if (k >= 1) endDash();
  }
  function endDash() { var D = R.dash; R.dash = null; R.dashed = Date.now(); hatOn(1); body().forEach(function (b) { b.enableActorDrawing(); }); if (D && player() && R.state !== "travel") { if (D.k >= 1) crash(D); var M = G.PlayerMoveMaps, u = user(); M[0].h[u] = D.was === 1 && !D.in ? 1 : 0; M[1].h[u] = 0; M[2].h[u] = D.node; } }  /* whoever stood still stays there, and does not walk to where the last click was */
  function paintDash(g, now) {
    var D = R.dash; if (!D || D.now === undefined) return; var y = D.y, f = { flip: D.d < 0, foot: true }, fast = clamp(Math.min(D.k / .15, (1 - D.k) / .35), 0, 1), dust = fx("199:4").f;
    D.old.forEach(function (o) { var e = now - o[1], i = Math.floor(e / 45); if (i < dust.length && o[4]) stamp(g, dust[i], o[0] - D.d * 6, o[3] - 5, .9, { a: .85 }); });  /* a little dust where the hand touches the ground */
    D.old.slice(-2).forEach(function (o) { var e = (now - o[1]) / 220; if (e < 1 && Math.abs(o[0] - D.now) > 14) stamp(g, fig(o[2], true), o[0], o[3] + 2, 2, { flip: f.flip, foot: true, a: .32 * (1 - e) }); });
    g.fillStyle = "#ffffff"; [[10, 34, 30], [20, 26, 46], [30, 32, 24]].forEach(function (l) { g.globalAlpha = .55 * fast; var w = Math.round(l[2] * fast), x = D.now - D.d * l[1]; g.fillRect(Math.round(D.d > 0 ? x - w : x), Math.round(y - l[0]), w, 2); }); g.globalAlpha = 1;
    stamp(g, fig(D.k), D.now, y + 2, 2, f);
  }
  function dashKeys() {
    function key(e, on) { if (e.keyCode === 65 || e.keyCode === 37) held.l = on; if (e.keyCode === 68 || e.keyCode === 39) held.r = on; if (on && e.keyCode === 16 && !e.repeat && ready && R && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || "")) try { dashNow(); } catch (x) { fail(x); } }
    window.addEventListener("keydown", function (e) { key(e, true); }, true); window.addEventListener("keyup", function (e) { key(e, false); }, true); window.addEventListener("blur", function () { held = {}; });
  }
