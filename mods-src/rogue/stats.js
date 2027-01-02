
  /* ================= the stats next to the inventory: IdleOn's page only knows five of them in a dungeon ================= */
  var NATIVE = { "Damage:": 1, "Crit_Chance:": 1, "Crit_Damage:": 1, "Block_Chance:": 1, "Movement_Speed:": 1 }, page = { t: 0, at: {}, v: {} };
  function statText(s, x, y) {  /* true: the game does not draw this one. It tells us that the page is open, and two numbers we take over from it */
    if (!R || !R.cls || R.gone || !menuOpen() || num(G.MenuType2) !== 0) return false; y = Math.round(y); if (NATIVE[s]) { page.t = Date.now(); page.at[y] = s; return true; } if (Date.now() - page.t > 400 || x < 200 || x > 400) return false; var k = page.at[y + 1]; if (!k) return false; page.v[k] = s; return true;
  }
  function luck() { return num(A345._customBlock_DungeonStat("DropRarity")) + tsum("luck"); }  /* drop rate, in percent: how much more often something rare comes, and how much more mobs drop */
  function plus(n) { return (n < 0 ? "-" : "+") + Math.abs(Math.round(n * 10) / 10) + "%"; }
  function statList() {
    function D(n) { return num(A345._customBlock_DungeonStat(n)); } var cd = num(G.DNSM.h.DungeonStats.h.abilityCD) + tsum("cd"), l = [["Max HP", Math.round(maxHP()), "#ff8d8d"], ["Stamina", Math.round(staMax()), "#ffc93d"], ["Weapon Power", Math.round(own("Weapon_Power")), "#ffe27a"], ["Damage", String(page.v["Damage:"] || Math.round(D("DMG"))).replace(/_/g, " "), "#ffe27a"], ["Crit Chance", Math.round(D("CRITCHANCE")) + "%"], ["Crit Damage", "x" + D("CRITDMG").toFixed(2)], ["Boss Damage", plus(D("BossDMG") + tsum("boss"))], ["Attacks per second", (1 / Math.max(.05, swingTime())).toFixed(2)], ["Cooldown speed", plus(cd)], ["Block Chance", Math.round(own("Defence")) + "%"], ["Movement Speed", String(page.v["Movement_Speed:"] || "")], ["Lifesteal", own("Lifesteal") + tsum("leech") + "%"], ["Cash from mobs", plus((D("cash") - 1) * 100)], ["Drop Rate", plus(luck()), "#7dffa0"]]; return l;
  }
  function paintStats(g) {
    var x = 193, y = 180; statList().forEach(function (q, i) { var yy = y + i * 19; word(g, q[0], x, yy, 16, "#c9cfe4", "left"); word(g, String(q[1]), 411, yy, 16, q[2] || "#ffffff", "right"); }); g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(x, 440, 218, 1); word(g, "Drop Rate brings rarer cards", 302, 457, 14, "#8f98bf");
  }

  /* ================= Stampede, what a Beast Master brings: every 20 seconds a herd of IdleOn's sheep runs over your platform ================= */
  var HERD = { gap: 20000, n: 7, v: 470, far: 620 };
  function herdTick(now, p) {
    if (!job("friend") || R.state !== "fight" || R.tut) { R.herd = null; R.herdAt = now + 3500; return; } var H = R.herd;
    if (!H) { if (now < num(R.herdAt) || !near(p.x, p.y, 560).length) return; var l = 0, n = player().behaviors.getBehavior("ActorEvents_20")._PlayerNode | 0; each(function (q) { if (!q.toy) l += at(q).x < p.x ? -1 : 1; }); var d = l < 0 ? -1 : 1; H = R.herd = { d: d, t: now, x: p.x - d * HERD.far, y: footY(n), hit: [] }; R.herdAt = now + HERD.gap; S.startShakingScreen(.004, .5); return; }
    var go_ = (now - H.t) / 1000 * HERD.v, first = H.x + H.d * go_, last = first - H.d * HERD.n * 44; if (go_ > HERD.far * 2 + HERD.n * 44) { R.herd = null; return; }
    each(function (q) { var a = at(q), w = q.big ? 70 : 24; if (q.toy || q.hidden || H.hit.indexOf(q) !== -1 || Math.abs(a.y - H.y) > 46 || high(q) > 50 || a.x < Math.min(first, last) - w || a.x > Math.max(first, last) + w) return; H.hit.push(q); puff(a.x, a.y - 20); tap(q, 1.5); if (!q.big && !q.elite && alive(q)) knock(q); });
  }
  function paintHerd(g, now) {
    var H = R.herd, F, i; if (!H) return; F = piece("2:sheep", 0, 19); for (i = 0; i < HERD.n; i++) { var x = H.x + H.d * ((now - H.t) / 1000 * HERD.v - i * 44 - (i % 2) * 9), y = H.y, f = F[Math.floor(now / 42 + i * 3) % F.length], up = Math.abs(Math.sin(now / 95 + i * 1.3)) * 7, e = Math.abs(x - H.x - H.d * HERD.far); if (!f || Math.abs(x - H.x) > HERD.far * 2 || (x - H.x) * H.d < 0) continue; stamp(g, f, x, y + 3 - up, 1.35 + i % 3 * .12, { foot: true, flip: H.d < 0, a: clamp((HERD.far - e) / 90, 0, 1) * (floorAt(x, H.y) ? 1 : 0) }); }
    if (now - num(H.dust) > 90) { H.dust = now; var z = H.x + H.d * ((now - H.t) / 1000 * HERD.v - between(0, HERD.n * 44)); if (Math.abs(z - H.x - H.d * HERD.far) < HERD.far && floorAt(z, H.y)) dust(z, H.y, .8); }
  }
