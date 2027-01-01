  /* ================= event rooms: no fight, but somebody from IdleOn with an offer. Once in every world =================
     o: what you can choose. [words, what it means, can you, what happens]. What happens gives back the last words */
  function maxHP() { return A345._customBlock_DungeonStat("HP"); }
  function price(n) { return Math.round(n * [1, 2.6, 4.5][R.world]); }
  function money(n) { G.NONdummies[12] = Math.max(0, Math.floor(cash() + n)); hud()._CashDisp = G.NONdummies[12]; }
  function bleed(part) { return Math.max(1, Math.round(maxHP() * part)); }
  function give(r, kinds) { R.prizes.push({ ids: offer({ d: 2, r: r, prize: pick(kinds || ["weapon", "gear", "item"]) }), text: "Take your item" }); R.talk = false; takePrize(); }
  function boon() { return R.boon || (R.boon = { hp: 0, part: 1, dmg: 1 }); }
  function hasHP(n) { return num(G.PlayerHP) > n; }
  var EVENTS = [
    { who: "Secretkeeper", t: "I have something very good for you. All it costs is a little blood.", o: function () { var n = bleed(.4); return [["Pay with blood", "Lose " + n + " HP. Choose 1 of 3 Epic cards", hasHP(n), function () { G.PlayerHP -= n; give(3); return "A pleasure. Come back when you have more of it."; }]]; } },
    { who: "Picnic_Stowaway", t: "Psst! There is more than enough food in here for two.", o: function () { return [["Eat until you are full", "Heal to full HP", num(G.PlayerHP) < maxHP(), function () { G.PlayerHP = maxHP(); return "Mhm, those sandwiches..."; }], ["Take the vitamins", "+4 max HP for this run", true, function () { boon().hp += 4; G.PlayerHP = Math.min(maxHP(), num(G.PlayerHP) + 4); return "Strong bones! Now off you go."; }]]; } },
    { who: "Bandit_Bob", t: "Double or nothing, partner? The coin is fair. Mostly.", o: function () { function bet(part) { var n = Math.floor(cash() * part); return function () { if (Math.random() < .5) { money(n); return "Heads! You win $" + n + ". Beginner's luck."; } money(-n); return "Tails! That's $" + n + " for me."; }; } return [["Bet half", "50%: win $" + Math.floor(cash() / 2) + ", or lose it", cash() >= 10, bet(.5)], ["Bet everything", "50%: win $" + Math.floor(cash()) + ", or lose it", cash() >= 10, bet(1)]]; } },
    { who: "Promotheus", t: "I teach the great classes. For you, I'll make a good price.", o: function () {
      var c = price(70), n = bleed(.25), l = R.attacks.filter(canGrow).sort(function () { return Math.random() - .5; }).slice(0, 3); function teach() { R.prizes.push({ ids: l.map(attackCard), text: "Choose an upgrade" }); R.talk = false; takePrize(); return "Practice every day, and you will be almost as good as me."; }
      return [["Pay for the lesson", "$" + c + ". Upgrade one of your attacks", l.length > 0 && cash() >= c, function () { money(-c); return teach(); }], ["Train the hard way", "Lose " + n + " HP. Upgrade one of your attacks", l.length > 0 && hasHP(n), function () { G.PlayerHP -= n; return teach(); }]]; } },
    { who: "Giftmas_Blobulyte", t: "A present, in the middle of nowhere. It rattles a little.", o: function () { return [["Open it", "60%: a Rare item. 40%: an ambush", true, function () { if (Math.random() < .6) { give(2); return "Something nice! Who left this here?"; } ambush(); return "It was a trap!"; }]]; } },
    { who: "Mr_Pigibank", t: "Flurbos, my friend! I buy them, I sell them, I dream of them.", o: function () { var c = price(80), a = 6 + 3 * R.world, n = bleed(.3), b = 9 + 4 * R.world; function get(k) { R.earned = num(R.earned) + k; store().flurbo += k; keep(); return "+" + k + " Flurbos. Spend them wisely!"; }
      return [["Buy Flurbos", "$" + c + " for " + a + " Flurbos", cash() >= c, function () { money(-c); return get(a); }], ["Work for them", "Lose " + n + " HP for " + b + " Flurbos", hasHP(n), function () { G.PlayerHP -= n; return get(b); }]]; } },
    { who: "Tiki_Chief", t: "Big power. Small body. Tiki magic always takes something back.", o: function () { return [["Take the power", "+25% damage, but 20% less max HP for this run", true, function () { var b = boon(); b.dmg *= 1.25; b.part *= .8; G.PlayerHP = Math.min(num(G.PlayerHP), maxHP()); return "Ooga! Hit hard. Don't get hit."; }], ["Take the shield", "+20% max HP, but 15% less damage for this run", true, function () { var b = boon(); b.dmg *= .85; b.part *= 1.2; return "Booga! Slow and safe."; }]]; } }
  ];
  /* the present was a trap: one big mob and its friends, and a real reward for beating them */
  function ambush() { R.talk = false; R.event = null; var k = pick(WORLDS[R.world].tough)[1]; R.way = { m: [R.at[0], k], kind: "tough", d: 2, prize: "weapon", twist: null }; R.at = [R.at[0], k]; R.kind = "tough"; R.state = "ready"; R.ways = null; R.safe = Date.now() + 1800; hardness(); banner = { text: "Ambush!", sub: title(k), t: Date.now() }; later(1200, fight); }
  function eventWay(ways, n) {  /* one of the three ways leads to an event, once in every world */
    var E_ = R.evs || (R.evs = { seen: [], w: -1 }); if (E_.w !== n.w) { E_.w = n.w; E_.s = 1 + Math.floor(Math.random() * 3); E_.took = false; } if (E_.took || n.s < E_.s) return; var l = EVENTS.map(function (_, i) { return i; }).filter(function (i) { return E_.seen.indexOf(i) === -1; }), i = Math.floor(Math.random() * ways.length); if (!l.length) return;
    var ev = pick(l); ways[i] = { m: [roomOf(ev)[0], ways[i].m[1]], kind: "event", d: 1, ev: ev, twist: null };
  }
  /* ---------- a character of IdleOn, with its own animation ---------- */
  function person(name) {
    var k = "npc" + name; if (kept[k]) return kept[k]; var h = C["com.stencyl.Data"].get().resources.get(S.getActorType(83).spriteID).animations.h, a = null; Object.keys(h).forEach(function (i) { if (h[i].animName === name) a = h[i]; }); if (!a) return null; if (!a.graphicsLoaded) a.loadGraphics();
    var l = a.frames.slice(0, 24).map(toCanvas), x0 = 999, y0 = 999, x1 = 0, y1 = 0; l.forEach(function (c) { var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (var y = 0; y < c.height; y++) for (var x = 0; x < c.width; x++) if (d[(y * c.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); } });
    return kept[k] = { f: l.map(function (c) { var o = cv(x1 - x0, y1 - y0); o.getContext("2d").drawImage(c, -x0, -y0); return o; }), ms: Math.max(60, num((a.durations || [])[0]) || 120) };
  }
  function frameOf(q, now) { return q.f[Math.floor(now / q.ms) % q.f.length]; }
  function sizeOf() { return 2; }  /* as big as IdleOn shows them */
  function calledName(e) { return e.who === "Giftmas_Blobulyte" ? "Present" : e.who.replace(/_/g, " "); }
  function meet() {  /* somebody stands next to you */
    var e = EVENTS[R.way.ev], p = pc(), n = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0, a = num(G.NodeX[n]) + 60, b = num(G.NodeLength[n]) - 60, w2 = person(e.who).f[0].width + 60, x = p.x + w2 < b ? p.x + w2 : p.x - w2 > a ? p.x - w2 : clamp(p.x + 90, a, b), at_ = PLACE_[e.who][2]; if (at_ && at_ > a && at_ < b) { x = at_; stand(n, clamp(x - w2, a, b)); } R.evs.seen.push(R.way.ev); R.evs.took = true; R.event = { e: e, x: x, y: footY(n), done: false, last: "" };
  }
  function openTalk() { var v = R.event; if (!v) return; v.o = v.done ? [] : v.o || v.e.o(); R.talk = Date.now(); }
  function paintEvent(g, now) { var v = R.event, q = v && person(v.e.who); if (!q) return; var c = frameOf(q, now), k = sizeOf(q); v.dim = clamp(num(v.dim) + (v.done ? -.02 : .03), .35, 1); glow(g, v.x, v.y, PLACE_[v.e.who][1], now, v.dim); stamp(g, c, v.x, v.y + 2, k, { foot: true, flip: false }); word(g, calledName(v.e), v.x, v.y - c.height * k - 8, 18, "#ffffff"); if (v.done) return; var y = Math.round(v.y - c.height * k - 58 - Math.abs(Math.sin(now / 260)) * 6), x = Math.round(v.x); [["#17131f", 2], ["#ffe27a", 0]].forEach(function (q) { g.fillStyle = q[0]; g.fillRect(x - 4 - q[1], y - q[1], 8 + 2 * q[1], 18 + 2 * q[1]); g.fillRect(x - 4 - q[1], y + 22 - q[1], 8 + 2 * q[1], 6 + 2 * q[1]); }); }
  var TX = 220, TY = 96, TW = 520;
  function rows_() { var v = R.event, y = TY + 128; return (v.o || []).map(function (o, i) { return { x: TX + 20, y: y + i * 60, w: TW - 40, h: 54, o: o }; }); }
  function talkEnd() { var v = R.event; return TY + 128 + (v.o || []).length * 60; }
  function byeAt() { return { x: TX + TW / 2 - 90, y: talkEnd() + 4, w: 180, h: 42 }; }
  function paintTalk(g, now) {
    var v = R.event, m = mouse(), q = person(v.e.who), H = talkEnd() + 56 - TY; g.save(); g.fillStyle = "rgba(12,10,24,.45)"; g.fillRect(0, 0, 960, 474); g.fillStyle = PLACE_[v.e.who][1]; g.fillRect(TX - 3, TY - 3, TW + 6, H + 6); plate(g, TX, TY, TW, H); g.fillStyle = "#1c1b30"; g.fillRect(TX + 18, TY + 18, 98, 98); g.strokeStyle = "#4b5a96"; g.lineWidth = 2; g.strokeRect(TX + 18, TY + 18, 98, 98); if (q) { var c = frameOf(q, now), z = Math.min(2, 90 / c.width, 90 / c.height); g.imageSmoothingEnabled = z < 1; g.drawImage(c, TX + 67 - c.width * z / 2, TY + 112 - c.height * z, c.width * z, c.height * z); }
    word(g, calledName(v.e), TX + 132, TY + 40, 26, "#ffe27a", "left"); g.font = "19px " + FONT; wrapText(g, v.done ? v.last : v.e.t, TW - 156).slice(0, 4).forEach(function (l, i) { word(g, l, TX + 132, TY + 64 + i * 20, 19, "#ffffff", "left"); });
    rows_().forEach(function (b) { var on = b.o[2] && inside(m, b); g.fillStyle = "#17131f"; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = on ? "#ffe27a" : b.o[2] ? "#4b5a96" : "#34344f"; g.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); g.fillStyle = on ? "#2c2c48" : "#24243c"; g.fillRect(b.x + 4, b.y + 4, b.w - 8, b.h - 8); word(g, b.o[0], b.x + 16, b.y + 24, 21, b.o[2] ? "#ffffff" : "#7d809a", "left"); fitWord(g, b.o[1], b.x + 16, b.y + 43, 17, b.o[2] ? "#aab8ea" : "#6b6d84", b.w - 32, "left"); });
    var b = byeAt(), on = inside(m, b), key = v.done ? "Bye" : "No, thanks"; if (!btnPics["ev" + key]) btnPics["ev" + key] = button(b.w, b.h, key, null); g.imageSmoothingEnabled = false; g.drawImage(btnPics["ev" + key], b.x, b.y - (on ? 3 : 0)); g.restore();
  }
  function talkClick(m) {
    var v = R.event; if (!v) { R.talk = false; return; } if (Date.now() - R.talk < 250) return; if (inside(m, byeAt())) { R.talk = false; R.free = Date.now(); return; }
    var b = rows_().filter(function (b) { return b.o[2] && inside(m, b); })[0]; if (!b) return; v.done = true; v.o = []; R.free = Date.now(); v.last = b.o[3]();
  }
  function onPerson(m) { var v = R.event, q = v && person(v.e.who); if (!q) return false; var x = m.x + S.getScreenX() - v.x, y = v.y - m.y - S.getScreenY(); return Math.abs(x) < q.f[0].width * sizeOf(q) / 2 + 8 && y > -4 && y < q.f[0].height * sizeOf(q) + 30; }
