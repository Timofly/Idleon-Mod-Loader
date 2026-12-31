/* Offline replacement for static/game/lib/firebase.js (only used in a modpack's COPY).
   Nothing here talks to any online service. One local fake account per modpack,
   stored by the launcher in saves/<modpack>.json */
(function () {
  "use strict";
  var SAVE_URL = "/offline/save";
  var HEADERS = { "X-IdleOn-Offline": "1", "Content-Type": "application/json" };

  /* JSON cannot hold NaN/Infinity, so they are written as markers */
  function encode(v) {
    return JSON.stringify(v, function (k, x) {
      return typeof x === "number" && !isFinite(x) ? "__num:" + x : x;
    });
  }
  function decode(text) {
    return JSON.parse(text, function (k, x) {
      return typeof x === "string" && x.indexOf("__num:") === 0 ? Number(x.slice(6)) : x;
    });
  }
  function clone(v) { return v === undefined ? v : decode(encode(v)); }

  var store = { names: [], data: {}, account: null, mods: {} };
  var storeReady = false, loadFailed = false;
  fetch(SAVE_URL, { headers: HEADERS, cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
    .then(function (text) {
      var saved = decode(text);
      if (saved.names) store.names = saved.names;
      if (saved.data) store.data = saved.data;
      if (saved.account) store.account = saved.account;
      if (saved.mods) store.mods = saved.mods;
      storeReady = true;
    })
    .catch(function (e) { loadFailed = true; console.error("[Offline] could not read the save", e); });

  /* small "Saved" note, because the game window has no F12 console */
  function toast(text) {
    if (typeof document === "undefined" || !document.body) return;
    var t = document.createElement("div");
    t.textContent = text;
    t.style.cssText = "position:fixed;bottom:6px;right:6px;z-index:2147483647;pointer-events:none;" +
      "background:rgba(0,0,0,.75);color:#7f7;font:12px monospace;padding:4px 8px";
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2000);
  }

  /* ---------- saves and content mods ----------
     The game crashes on items, cards, monsters and maps it does not know. When a mod is switched off, everything it
     added is taken out of the save and parked; when it is switched on again, the parked items go back into free slots. */
  var activeMods = {}, modTimer = 0;
  function jsonText(v, change) {
    if (typeof v !== "string") return change(v);
    try { return JSON.stringify(change(JSON.parse(v))); } catch (e) { return v; }
  }
  function takeOut(list, amounts, maps, owns, parked) {
    if (!list || !amounts) return;
    Object.keys(list).forEach(function (i) {
      if (owns.items.indexOf(list[i]) === -1) return;
      var item = { name: list[i], amount: Number(amounts[i]) || 1 };
      if (maps && maps[i]) { item.stats = maps[i]; delete maps[i]; }
      parked.push(item);
      list[i] = "Blank";
      amounts[i] = 0;
    });
  }
  function fitMods() {
    var d = store.data, changed = false;
    Object.keys(store.mods).forEach(function (id) {
      var m = store.mods[id], owns = m.owns;
      if (!owns) return;
      m.parked = m.parked || [];
      if (activeMods[id]) {
        m.parked = m.parked.filter(function (item) {
          var list = d.InventoryOrder_0, at = list ? list.indexOf("Blank") : -1;
          if (at === -1 || !d.ItemQTY_0) return true;
          list[at] = item.name;
          d.ItemQTY_0[at] = item.amount;
          if (item.stats) d.IMm_0 = jsonText(d.IMm_0 || "{}", function (o) { o[at] = item.stats; return o; });
          changed = true;
          return false;
        });
        return;
      }
      var before = m.parked.length, was = encode(d);
      Object.keys(d).forEach(function (k) {
        var n = /_(\d+)$/.exec(k), c = n && n[1];
        if (/^InventoryOrder_\d+$/.test(k)) {
          d["IMm_" + c] = jsonText(d["IMm_" + c] || "{}", function (o) { takeOut(d[k], d["ItemQTY_" + c], o, owns, m.parked); return o; });
        } else if (k === "ChestOrder") {
          d.CMm = jsonText(d.CMm || "{}", function (o) { takeOut(d[k], d.ChestQuantity, o, owns, m.parked); return o; });
        } else if (/^EquipOrder_\d+$/.test(k)) {
          d[k].forEach(function (list, part) {
            var key = "EMm" + part + "_" + c;
            if (part < 2) d[key] = jsonText(d[key] || "{}", function (o) { takeOut(list, d["EquipQTY_" + c] && d["EquipQTY_" + c][part], o, owns, m.parked); return o; });
            else takeOut(list, d["EquipQTY_" + c] && d["EquipQTY_" + c][part], null, owns, m.parked);
          });
        } else if (/^CardEquip_\d+$/.test(k)) d[k] = d[k].map(function (x) { return owns.mobs.indexOf(x) === -1 ? x : "B"; });
        else if (/^CardPreset_\d+$/.test(k)) d[k] = jsonText(d[k], function (o) { return o.map(function (l) { return l.map(function (x) { return owns.mobs.indexOf(x) === -1 ? x : "B"; }); }); });
        else if (k === "Cards1") d[k] = jsonText(d[k], function (o) { return o.filter(function (x) { return owns.items.indexOf(x) === -1; }); });
        else if (/^AFKtarget_\d+$/.test(k) && owns.mobs.indexOf(d[k]) !== -1) d[k] = "Nothing";
        else if (/^(NPCdialogue|QuestStatus|QuestComplete)_\d+$/.test(k)) {  /* the mod remembers its own story */
          d[k] = jsonText(d[k], function (o) { (owns.npcs || []).concat(owns.quests || []).forEach(function (n) { delete o[n]; }); return o; });
        } else if (/^QuestHm_\d+$/.test(k)) d[k] = jsonText(d[k], function (o) { return Array.isArray(o) ? o.filter(function (q) { return (owns.quests || []).indexOf(Array.isArray(q) ? q[0] : q && q["0"]) === -1; }) : o; });
        else if (/^CurrentMap_\d+$/.test(k) && owns.maps.indexOf(d[k]) !== -1) d[k] = 0;
      });
      if (m.parked.length !== before || encode(d) !== was) changed = true;
    });
    if (changed) writeStore(true).catch(function (e) { console.error("[Offline] save failed", e); });
  }

  var writing = Promise.resolve();
  var savedAt = 0;  /* when the game itself last saved */
  var replaced = false;  /* the save editor wrote a new save: this page's older one must not overwrite it */
  function writeStore(quiet) {
    if (replaced) return Promise.resolve();
    var body = encode(store);
    writing = writing.catch(function () {}).then(function () {
      return fetch(SAVE_URL, { method: "POST", headers: HEADERS, body: body }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        console.log("[Offline] saved");
        if (!quiet) toast("Saved");
      });
    });
    return writing;
  }

  /* for the launcher's save editor (loader/ingame.js) */
  /* A mod can show the game other characters than the ones in the save (the roguelike's three classes). From then on nothing
     the game saves is kept, so the real characters stay exactly as they are. */
  var disguise = null, disguisedBy = null, shown = null;
  function view() {
    if (!disguise) return store;
    if (!shown) shown = disguise(clone(store));
    return shown;
  }

  Object.defineProperty(window, "__idleonSave", { value: Object.freeze({
    disguise: function (f, id) { disguise = f; disguisedBy = id; window.__idleonHold = true; },
    ready: function () { return storeReady; },
    savedAt: function () { return savedAt; },
    get: function () { return clone(store); },
    encode: encode,
    decode: decode,
    replace: function (next) {
      var body = encode({ names: next.names, data: next.data, account: next.account || store.account, mods: next.mods || store.mods });
      replaced = true;
      return writing.catch(function () {}).then(function () {
        return fetch(SAVE_URL, { method: "POST", headers: HEADERS, body: body });
      }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); })
        .catch(function (e) { replaced = false; throw e; });
    },
    modLoad: function (id, owns) {
      activeMods[id] = true;
      var m = store.mods[id] = store.mods[id] || {};
      if (owns) m.owns = owns;
      return m.data === undefined ? null : clone(m.data);
    },
    modSave: function (id, data) {
      if (shown && id !== disguisedBy) return;
      var m = store.mods[id] = store.mods[id] || {};
      m.data = clone(data);
      clearTimeout(modTimer);
      modTimer = setTimeout(function () { writeStore(true).catch(function (e) { console.error("[Offline] save failed", e); }); }, 1500);
    }
  }) });

  var signedIn = false, names = null, register = 0;
  var pending = {}, loaded = null, loadStatus = 0, saveStatus = 0, varStatus = 0, time = -1;

  function get(name, fallback) {
    return loaded && Object.prototype.hasOwnProperty.call(loaded, name) ? clone(loaded[name]) : fallback;
  }

  /* ---------- the local account (one per modpack) ---------- */
  function hasAccount() { return !!disguise || !!store.account || store.names.length > 0; }  /* a disguise brings its own characters */

  /* the tutorial's own script, while the tutorial is open (null anywhere else) */
  function tutorialScript() {
    try {
      return window.__idleonEngine.behaviors.behaviors.map(function (b) { return b.script; })
        .filter(function (s) { return s && "_loginval" in s; })[0] || null;
    } catch (e) { return null; }
  }

  /* The tutorial signs in and then waits (value 4) when the account has no characters yet.
     Value 2 is its own "go to the character screen", where the first character is made. */
  function leaveTutorial() {
    var tries = 0;
    var timer = setInterval(function () {
      var script = tutorialScript();
      if (script && script._loginval === 4) script._loginval = 2;
      else if (++tries < 100) return;
      clearInterval(timer);
    }, 100);
  }

  var accountWindow = null;
  function el(tag, css, text) {
    var e = document.createElement(tag);
    e.style.cssText = css;
    if (text) e.textContent = text;
    return e;
  }
  function closeAccountWindow(cancelled) {
    if (!accountWindow) return;
    accountWindow.remove();
    accountWindow = null;
    /* cancelled: the tutorial's button only works again once its value is back to 0 */
    var script = tutorialScript();
    if (cancelled && script && script._loginval === 1) script._loginval = 0;
  }
  function openAccountWindow() {
    if (accountWindow || !document.body) return;
    var button = "font:bold 15px sans-serif;padding:9px 14px;border:0;border-radius:6px;cursor:pointer;";
    accountWindow = el("div", "position:fixed;inset:0;z-index:2147483645;background:rgba(0,0,0,.6);" +
      "display:flex;align-items:center;justify-content:center;font:14px sans-serif;color:#eee");
    var form = el("form", "width:300px;background:#2a1c4a;border:2px solid #8f6bd8;border-radius:10px;padding:18px;" +
      "display:flex;flex-direction:column;gap:12px");
    form.id = "offline-account";
    form.append(el("div", "font:bold 18px sans-serif", "Create offline account"),
      el("div", "line-height:1.4", "Saved only on this PC, for this modpack. No email or password needed."));
    var input = el("input", "font:15px sans-serif;padding:8px;border-radius:6px;border:1px solid #8f6bd8;" +
      "background:#160e29;color:#fff");
    input.placeholder = "Account name";
    input.maxLength = 20;
    input.setAttribute("aria-label", "Account name");
    var note = el("div", "color:#ff9d9d;min-height:17px");
    var row = el("div", "display:flex;justify-content:flex-end;gap:8px");
    var cancel = el("button", button + "background:#4b3a75;color:#fff", "Cancel");
    cancel.type = "button";
    cancel.onclick = function () { closeAccountWindow(true); };
    var create = el("button", button + "background:#57d657;color:#0b2b0b", "Create account");
    row.append(cancel, create);
    form.append(input, note, row);
    form.onsubmit = function (e) {
      e.preventDefault();
      var name = input.value.trim();
      if (!name) { note.textContent = "Type a name first."; return; }
      if (!storeReady) {
        note.textContent = loadFailed ? "The save file could not be read. Restart the mod loader." : "One moment, still loading...";
        return;
      }
      create.disabled = true;
      store.account = { name: name, created: Date.now() };
      writeStore().then(function () {
        signedIn = true;
        closeAccountWindow(false);
        toast("Account created: " + name);
        leaveTutorial();
      }, function () {
        store.account = null;
        create.disabled = false;
        note.textContent = "Could not save the account. Is the mod loader still open?";
      });
    };
    accountWindow.append(form);
    /* typing and clicking here must not reach the game */
    ["keydown", "keyup", "keypress", "mousedown", "mouseup", "click", "wheel", "touchstart", "touchend"].forEach(function (type) {
      accountWindow.addEventListener(type, function (e) {
        e.stopPropagation();
        if (type === "keydown" && e.key === "Escape") closeAccountWindow(true);
      });
    });
    document.body.appendChild(accountWindow);
    input.focus();
  }

  /* Server settings the game asks for. Anything missing is -1 / "" / []. */
  var VARS = {
    GameVERSION: 146,
    votePercent: [0, 0, 0, 0], votePercent2: [0, 0, 0, 0],
    voteCategories: [0, 1, 2, 3], voteCat2: [0, 1, 2, 3]
  };
  function serverVar(name, fallback) {
    /* the game only starts if the server names its own version: the mod loader has read it out of the game (core.py) */
    if (name === "GameVERSION" && window.IDLEON_GAME_VERSION > 0) return window.IDLEON_GAME_VERSION;
    return Object.prototype.hasOwnProperty.call(VARS, name) ? clone(VARS[name]) : fallback;
  }

  var api = {
    init: function () { if (storeReady && hasAccount()) signedIn = true; },
    signIn: function () {
      if (!hasAccount()) { openAccountWindow(); return; }
      signedIn = true;
      if (!view().names.length) leaveTutorial();
    },
    signout: function () { signedIn = false; names = null; },
    getSignInStatus: function () { return signedIn ? 1 : 0; },
    getUserNameList: function () {
      if (!signedIn || !storeReady) return null;
      if (!names) names = view().names.slice();
      return names;
    },
    attemptRegisterPlayerName: function (name, index) {
      register = 0;
      setTimeout(function () {
        var lower = String(name).toLowerCase();
        if (!storeReady || shown || store.names.some(function (n) { return String(n).toLowerCase() === lower; })) {
          register = -1;
          return;
        }
        var at = index >= 0 && index <= store.names.length ? index : store.names.length;
        store.names[at] = name;
        if (names) names[at] = name;
        writeStore().catch(function (e) { console.error("[Offline] save failed", e); });
        register = 1;
      }, 200);
    },
    getRegisterPlayerNameStatus: function () { return register; },

    startLoad: function () {
      loadStatus = 0;
      (function wait() {
        if (loadFailed) { loadStatus = 2; return; }
        if (!storeReady) { setTimeout(wait, 50); return; }
        fitMods();
        var data = view().data, empty = Object.keys(data).length === 0;
        loaded = empty ? null : clone(data);
        loadStatus = empty ? 3 : 1;
      })();
    },
    loadStatus: function () { return loadStatus; },
    getLoad: function (n) { return get(n, -1); },
    getLoadString: function (n) { return get(n, ""); },
    getLoadList: function (n) {
      var list = get(n, []);
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (item && typeof item === "object") {
          var out = [];
          if (item.length) for (var j = 0; j < item.length; j++) out[j] = item["" + j];
          else for (var key in item) out[parseInt(key, 10)] = item[key];
          list[i] = out;
        }
      }
      return list;
    },
    getLoadMapKeys: function (n) { return Object.keys(get(n, {})); },
    getLoadMapValue: function (n, k) { return get(n, {})[k]; },
    isStringType: function (n) { return typeof get(n, null) === "string"; },

    beginSave: function () { saveStatus = 0; pending = {}; },
    addSaveEntry: function (n, v) { pending[n] = v; },
    addSaveEntryString: function (n, v) { pending[n] = v; },
    addSaveEntryList: function (n, v) {
      pending[n] = v.slice().map(function (item) {
        if (!Array.isArray(item)) return item;
        var out = {};
        for (var i = 0; i < item.length; i++) out["" + i] = item[i];
        out.length = item.length;
        return out;
      });
    },
    addSaveEntryStringMap: function (n, v) { pending[n] = JSON.stringify(v.h); },
    addSaveEntryStringMapMap: function (n, v) {
      var out = {};
      for (var k in v.h) out[k] = v.h[k].h;
      pending[n] = JSON.stringify(out);
    },
    addSaveEntryMap: function (n, v) { pending[n] = v.h; },
    commitSave: function () {
      /* never overwrite a save that could not be read */
      if (!storeReady) { saveStatus = 2; return; }
      /* a mod is running something that must not reach the save (a roguelike run) */
      if (window.__idleonHold) { pending = {}; saveStatus = 1; return; }
      try {
        var changes = clone(pending);
        for (var k in changes) store.data[k] = changes[k];
        writeStore().then(function () { saveStatus = 1; savedAt = Date.now(); },
          function (e) { saveStatus = 2; console.error("[Offline] save failed", e); });
      } catch (e) { saveStatus = 2; console.error("[Offline] save failed", e); }
    },
    saveStatus: function () { return saveStatus; },

    startServerVarLoad: function () { varStatus = 1; },
    loadVarStatus: function () { return varStatus; },
    getServerVarLoad: function (n) { return serverVar(n, -1); },
    getServerVarLoadString: function (n) { return serverVar(n, ""); },
    getServerVarLoadList: function (n) { return serverVar(n, []); },

    requestTime: function () { time = Date.now(); },
    getTime: function () { var t = time; time = -1; return t; },
    isElectron: function () { return true; }
  };

  /* Online features (guilds, parties, trading, shop, tournaments, raids...):
     they do nothing and report "nothing there". */
  function answer(value, list) {
    list.split(" ").forEach(function (name) { api[name] = function () { return clone(value); }; });
  }
  answer([], "getEvents getPartyEvents getPartyMembers getPartyInvites getPartyRequests getLoot " +
    "getCurrentFriendsList getGuildMembers getGuildApplicants getGuildEvents getFromGuild " +
    "getCompanionInfoMe getInboundTrades getOutboundTrades getTournamentDivReqs getShopData " +
    "getTournamentRewards getLevelUpData getRaidRewards getSuperPowerList getRaidLineupList");
  answer(-1, "getGuildPoints getMyStars getStorage getTotalBoxesOpened getCompanionGuarantee " +
    "getFreeCompanionRemainingTime getFreeCompanionRemainingTimeDaily getAprilFoolsRank getAprilFoolsTimer " +
    "statusAllPlayerMatches getPlayerMatchDay getPlayerMatchDivison statusFinalsMatches getTournamentRankPoints " +
    "getTournamentDay getCurrentRaidDay statusPlayerRaid getPlayerRaidDifficulty getPlayerRaidDay");
  answer(0, "getCreateGuildStatus getCompanionRaffleTickets countAllPlayerMatches getShopDay " +
    "getHighestUnlockedRaid getTournamentBackground");
  answer(null, "getCurrentCompanion getCompanionInfoOther getPlayerMatch getPlayerRaidWinnings getPlayerRaid");
  answer(false, "isSteamDeck hasPurchasedItem hasPurchasedLevelUp isTournamentRegisterationClosed " +
    "isRaidRegisterationClosed hasDoneLevelUpFree");
  answer(true, "isRegisteredForCurrentTournament isRegisteredForCurrentRaid");
  answer([0, 0], "getMyBestAttempt");
  answer([0], "getAvailableTournamentBackgrounds");
  answer(1, "getSuperPowerAvailSlots");

  window.React = {
    createElement: function (name, args) {
      var fn = api[name];
      return fn ? fn.apply(null, args || []) : undefined;
    }
  };
  window.jsGetDelta = function () { return []; };
  window.jsSetPlayerDisplay = function () {};
  console.log("[Offline] local fake server active");
})();
