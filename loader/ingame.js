/* The launcher's menu inside the game: modpacks, mods and the save editor.
   Its button shows on the character screen, the login screen and in the tutorial. */
(function () {
  "use strict";
  /* the start window uses the save editor in here too: it brings its own way to load and store (loader/home.html) */
  var HOST = window.__saveEditorHost || null, SAVE = HOST ? "Save" : "Save and reload";
  function saves() { return HOST ? HOST.save : window.__idleonSave; }
  var SCENES = [10, 19, 20];  /* characters, login, tutorial */
  var HEADERS = { "X-IdleOn-Offline": "1", "Content-Type": "application/json" };
  var state = null, tab = "packs", picked = null, draft = null, dirty = false, root, body, message, tabs = {};

  /* ---------- helpers ---------- */
  function el(tag, props, children) {
    var e = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === "class") e.className = props[k]; else e[k] = props[k];
    });
    (children || []).forEach(function (c) { if (c !== null && c !== undefined) e.append(c); });
    return e;
  }
  function button(text, onclick, kind) {
    return el("button", { type: "button", class: "lm-btn " + (kind || ""), textContent: text, onclick: onclick });
  }
  /* a button that asks once more before it does something that can't be taken back */
  function sureButton(text, question, action) {
    var b = button(text, function () {
      if (b.dataset.sure) return action();
      b.dataset.sure = "1";
      b.textContent = question;
      setTimeout(function () { delete b.dataset.sure; b.textContent = text; }, 4000);
    }, "danger");
    return b;
  }
  function say(text, bad) {
    message.textContent = text || "";
    message.className = "lm-message" + (bad ? " bad" : "");
  }
  function failed(e) { say(e.message || String(e), true); }
  function ask(action) {
    if (HOST) return HOST.ask(action);
    return fetch("/launcher/action", { method: "POST", headers: HEADERS, body: JSON.stringify(action) })
      .then(function (r) { if (!r.ok) throw new Error("The mod loader did not answer."); return r.json(); })
      .then(function (answer) { if (answer.error) throw new Error(answer.error); return answer; });
  }
  function refresh() {
    if (HOST) return HOST.state().then(function (s) { state = s; });
    return fetch("/launcher/state", { headers: HEADERS, cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("The mod loader did not answer."); return r.json(); })
      .then(function (s) {
        state = s;
        if (!s.modpacks.some(function (p) { return p.name === picked; })) picked = s.current;
      });
  }

  /* ---------- tab 1: modpacks ---------- */
  var startedWith = null;  /* the mods this game was started with */
  function drawPacks() {
    var pack = state.modpacks.filter(function (p) { return p.name === picked; })[0];
    if (!startedWith) startedWith = state.modpacks.filter(function (p) { return p.name === state.current; })[0].mods.join();
    var list = el("div", { class: "lm-list" }, state.modpacks.map(function (p) {
      return el("button", {
        type: "button", class: "lm-item" + (p.name === picked ? " on" : ""),
        onclick: function () { picked = p.name; draw(); }
      }, [
        el("b", { textContent: p.name }), p.name === state.current ? el("span", { class: "lm-tag", textContent: "Playing" }) : null,
        el("small", { textContent: p.characters.length ? p.characters.join(", ") : "No characters yet" })
      ]);
    }));
    var name = el("input", { class: "lm-input", placeholder: "New modpack name", maxLength: 40 });
    var form = el("form", { class: "lm-row", onsubmit: function (e) {
      e.preventDefault();
      ask({ do: "create", name: name.value }).then(function (a) { picked = a.name; return refresh(); })
        .then(function () { draw(); say("Created. Tick its mods, then press Play."); }).catch(failed);
    } }, [name, el("button", { class: "lm-btn", textContent: "Create" })]);

    var mods = el("div", { class: "lm-mods" }, state.mods.map(function (m) {
      var box = el("input", { type: "checkbox", checked: pack.mods.indexOf(m.file) !== -1 });
      box.onchange = function () {
        var next = pack.mods.filter(function (f) { return f !== m.file; });
        if (box.checked) next.push(m.file);
        ask({ do: "mods", name: pack.name, mods: next }).then(refresh).then(draw).catch(failed);
      };
      return el("label", {}, [box, el("span", {}, [el("b", { textContent: m.name }), el("small", { textContent: m.description })])]);
    }));
    var file = el("input", { type: "file", accept: ".js", hidden: true });
    file.onchange = function () {
      var f = file.files[0];
      if (!f) return;
      f.text().then(function (text) { return ask({ do: "add-mod", file: f.name, text: text }); })
        .then(refresh).then(function () { draw(); say("Mod added. Tick it to use it."); }).catch(failed);
    };
    var isCurrent = pack.name === state.current;
    var changed = isCurrent && pack.mods.join() !== startedWith;
    var play = button(isCurrent ? (changed ? "Restart with these mods" : "Playing now") : "Play this modpack", function () {
      if (dirty && !confirmLeave()) return;
      say("Switching... this window closes and opens again in a moment.");
      play.disabled = true;
      ask({ do: "play", name: pack.name }).catch(failed);
    }, "go");
    play.disabled = isCurrent && !changed;
    body.append(el("div", { class: "lm-columns" }, [
      el("div", {}, [el("h3", { textContent: "Modpacks" }), list, form]),
      el("div", {}, [
        el("h3", { textContent: "Mods in \u201c" + pack.name + "\u201d" }), mods,
        el("div", { class: "lm-row" }, [
          button("Add mod file\u2026", function () { file.click(); }), file,
          isCurrent ? null : sureButton("Delete modpack", "Delete it and its characters?", function () {
            ask({ do: "delete", name: pack.name }).then(refresh).then(function () { draw(); say("Deleted."); }).catch(failed);
          }), el("span", { class: "lm-gap" }), play
        ]),
        el("p", { class: "lm-hint", textContent: "Every modpack has its own characters. Only add mods you trust: they run code in the game." })
      ])
    ]));
  }

  /* ---------- reading JSON from outside ---------- */
  var META = ["names", "charNames", "playerNames", "characterNames", "usernames", "account", "companion", "companions",
    "guildData", "serverVars", "tournament", "accountCreateTime", "lastUpdated", "data", "mods"];
  function isObject(v) { return v !== null && typeof v === "object" && !Array.isArray(v); }
  function looksLikeSave(v) {
    return isObject(v) && Object.keys(v).some(function (k) { return /^(Lv0|CharacterClass|Money|InventoryOrder)_\d+$/.test(k); });
  }
  /* the form Google's Firestore gives out: {"stringValue": "x"}, {"integerValue": "5"}, ... */
  function fromFirestore(v) {
    if (!isObject(v)) return v;
    if ("stringValue" in v) return v.stringValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return Number(v.doubleValue);
    if ("booleanValue" in v) return v.booleanValue;
    if ("nullValue" in v) return null;
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromFirestore);
    if ("mapValue" in v) return mapFields(v.mapValue.fields || {});
    return v;
  }
  function mapFields(fields) {
    var out = {};
    Object.keys(fields).forEach(function (k) { out[k] = fromFirestore(fields[k]); });
    return out;
  }
  function characterCount(data) {
    return Object.keys(data).reduce(function (n, k) {
      var m = /^(?:Lv0|CharacterClass)_(\d+)$/.exec(k);
      return m ? Math.max(n, Number(m[1]) + 1) : n;
    }, 0);
  }
  function readSave(text) {
    var v;
    try {
      v = saves().decode(text.replace(/^\uFEFF/, "").trim());
      if (typeof v === "string") v = saves().decode(v);  /* JSON inside JSON */
    } catch (e) { throw new Error("This is not valid JSON: " + e.message); }
    if (isObject(v) && Array.isArray(v.players) && isObject(v.save))
      throw new Error("This is a save copy of the Idleon Injector. Restore it in the injector's own menu.");
    var found = [v, v && v.data, v && v.save, v && v.saveData].filter(isObject)
      .map(function (o) { return isObject(o.fields) ? mapFields(o.fields) : o; }).filter(looksLikeSave)[0];
    if (!found) {
      if (isObject(v) && Array.isArray(v.names) && isObject(v.data)) return { names: v.names.map(String), data: v.data, mods: isObject(v.mods) ? v.mods : {} };
      throw new Error("No IdleOn save found in this JSON. It needs entries like Lv0_0 and CharacterClass_0.");
    }
    var names = [];
    [v, found].forEach(function (o) {
      META.slice(0, 5).forEach(function (k) { if (!names.length && Array.isArray(o[k])) names = o[k].map(String); });
    });
    var data = {};
    Object.keys(found).forEach(function (k) { if (META.indexOf(k) === -1) data[k] = found[k]; });
    for (var i = names.length; i < characterCount(data); i++) names.push("Player" + (i + 1));
    return { names: names, data: data, mods: isObject(v.mods) ? v.mods : {} };
  }

  /* ---------- tab 2: save editor ---------- */
  function markDirty() { dirty = true; drawSaveBar(); }
  function confirmLeave() {
    if (confirmLeave.asked) { confirmLeave.asked = false; dirty = false; return true; }
    confirmLeave.asked = true;
    say("You have unsaved changes in the save editor. Press again to leave without them.", true);
    return false;
  }
  function problem(save) {
    var seen = {};
    for (var i = 0; i < save.names.length; i++) {
      var n = save.names[i], low = n.toLowerCase();
      if (!/^[^\s"\\]{1,20}$/.test(n)) return "Character " + (i + 1) + ": use 1-20 characters without spaces.";
      if (seen[low]) return "Two characters are called " + n + ".";
      seen[low] = true;
    }
    return save.names.length ? null : "The save has no characters.";
  }
  function store() {
    var wrong = problem(draft);
    if (wrong) return say(wrong, true);
    say("Saving...");
    ask({ do: "backup" }).then(function () { return saves().replace(draft); }).then(function () {
      dirty = false;
      if (HOST) { close(); return HOST.saved(); }
      /* the game's own quick save in this window would bring old values back */
      try { localStorage.clear(); } catch (e) { /* the page still loads the new save */ }
      location.reload();
    }).catch(failed);
  }
  var saveBar;
  function drawSaveBar() {
    if (!saveBar) return;
    saveBar.textContent = "";
    saveBar.append(
      el("span", { class: "lm-gap lm-hint", textContent: dirty ? "Not saved yet." : "A backup is made each time you save." }),
      button("Undo changes", function () { draft = saves().get(); dirty = false; draw(); }),
      button(SAVE, store, "go"));
    saveBar.querySelectorAll("button").forEach(function (b) { b.disabled = !dirty; });
  }
  function take(text, from) {
    draft = readSave(text);
    dirty = true;
    section = "simple";
    draw();
    say(from + ": " + draft.names.length + (draft.names.length === 1 ? " character" : " characters") +
      ". Check the values, then press \u201c" + SAVE + "\u201d.");
  }
  var section = "simple";
  function drawSave() {
    if (!saves() || !saves().ready()) {
      body.append(el("p", { textContent: "The save is still loading. Try again in a moment." }));
      return;
    }
    if (!draft) draft = saves().get();
    var parts = { simple: "Simple", all: "All values", import: "Import", export: "Export and backups" };
    body.append(el("div", { class: "lm-sub" }, Object.keys(parts).map(function (k) {
      return el("button", { type: "button", class: section === k ? "on" : "", textContent: parts[k],
        onclick: function () { section = k; say(""); draw(); } });
    })));
    ({ simple: drawSimple, all: drawAll, import: drawImport, export: drawExport })[section]();
    saveBar = el("div", { class: "lm-row lm-savebar" });
    body.append(saveBar);
    drawSaveBar();
  }

  function numberField(label, get, set) {
    var input = el("input", { class: "lm-input", value: String(get()), inputMode: "decimal" });
    input.setAttribute("aria-label", label);
    input.oninput = function () {
      var n = Number(input.value);
      var ok = input.value.trim() !== "" && isFinite(n) && n >= 0;
      input.classList.toggle("bad", !ok);
      if (ok) { set(n); markDirty(); }
    };
    return input;
  }
  function drawSimple() {
    var d = draft.data;
    if (!draft.names.length) {
      body.append(el("p", { textContent: "This modpack has no characters yet. Create one in the game, or import a save." }),
        button("Import a save", function () { section = "import"; draw(); }, "go"));
      return;
    }
    var account = el("div", { class: "lm-fields" });
    [["Gems", "GemsOwned"], ["Coins in the bank", "MoneyBANK"]].forEach(function (f) {
      if (typeof d[f[1]] !== "number") return;
      account.append(el("label", {}, [f[0], numberField(f[0], function () { return d[f[1]]; }, function (n) { d[f[1]] = n; })]));
    });
    if (account.children.length) body.append(el("h3", { textContent: "Account" }), account);
    var table = el("table", { class: "lm-table" }, [el("tr", {}, ["Name", "Level", "Coins"].map(function (t) {
      return el("th", { textContent: t });
    }))]);
    draft.names.forEach(function (n, i) {
      var name = el("input", { class: "lm-input", value: n, maxLength: 20 });
      name.setAttribute("aria-label", "Name of character " + (i + 1));
      name.oninput = function () { draft.names[i] = name.value.trim(); markDirty(); };
      var level = d["Lv0_" + i], money = "Money_" + i;
      table.append(el("tr", {}, [el("td", {}, [name]),
        el("td", {}, [Array.isArray(level) ? numberField("Level of " + n, function () { return level[0]; },
          function (v) { level[0] = Math.max(1, Math.round(v)); }) : "\u2013"]),
        el("td", {}, [typeof d[money] === "number" ? numberField("Coins of " + n, function () { return d[money]; },
          function (v) { d[money] = v; }) : "\u2013"])]));
    });
    body.append(el("h3", { textContent: "Characters" }), table,
      el("p", { class: "lm-hint", textContent: "\u2013 means the character was never played. Everything else is under \u201cAll values\u201d." }));
  }

  /* many entries are JSON written as text: show those as JSON, and write them back as text */
  function unpack(value) {
    if (typeof value === "string" && /^\s*[[{]/.test(value)) {
      try { return { value: saves().decode(value), text: true }; } catch (e) { /* plain text */ }
    }
    return { value: value, text: false };
  }
  function pretty(v, indent) {
    indent = indent || "";
    var enc = saves().encode;
    if (v === null || typeof v !== "object") return enc(v);
    var keys = Object.keys(v), list = Array.isArray(v);
    if (!keys.length || (indent.length > 4) || (list && !v.some(function (x) { return x && typeof x === "object"; }))) return enc(v);
    var inner = keys.map(function (k) { return indent + "  " + (list ? "" : JSON.stringify(k) + ": ") + pretty(v[k], indent + "  "); });
    return (list ? "[" : "{") + "\n" + inner.join(",\n") + "\n" + indent + (list ? "]" : "}");
  }
  function kind(v) { return v === null ? "null" : Array.isArray(v) ? "a list" : typeof v === "object" ? "an object" : typeof v === "string" ? "text" : "a " + typeof v; }

  var search = "", chosen = null;
  function drawAll() {
    var find = el("input", { class: "lm-input", placeholder: "Search, for example Money or Lv0", value: search });
    var keys = el("div", { class: "lm-keys" }), right = el("div", { class: "lm-editor" });
    function drawKeys() {
      keys.textContent = "";
      var word = search.toLowerCase();
      Object.keys(draft.data).sort().filter(function (k) { return k.toLowerCase().indexOf(word) !== -1; }).forEach(function (k) {
        keys.append(el("button", { type: "button", class: k === chosen ? "on" : "", textContent: k,
          onclick: function () { chosen = k; drawKeys(); drawValue(); } }));
      });
      if (!keys.children.length) keys.append(el("p", { class: "lm-hint", textContent: "Nothing found." }));
    }
    function drawValue() {
      right.textContent = "";
      if (!chosen || !(chosen in draft.data)) {
        right.append(el("p", { class: "lm-hint", textContent: "Choose an entry on the left. Entries ending in _0 belong to the first character, _1 to the second, and so on." }));
        return;
      }
      var key = chosen, old = unpack(draft.data[key]), who = /_(\d+)$/.exec(key);
      var area = el("textarea", { class: "lm-input lm-code", value: pretty(old.value), spellcheck: false });
      area.setAttribute("aria-label", "Value of " + key);
      right.append(el("b", { textContent: key + (who && draft.names[who[1]] ? "  (" + draft.names[who[1]] + ")" : "") }), area,
        el("div", { class: "lm-row" }, [el("span", { class: "lm-gap" }), button("Apply", function () {
          var next;
          try { next = saves().decode(area.value); } catch (e) { return say("Not valid JSON: " + e.message, true); }
          if (kind(next) !== kind(old.value)) return say("This has to stay " + kind(old.value) + ", not " + kind(next) + ".", true);
          draft.data[key] = old.text ? saves().encode(next) : next;
          markDirty();
          say(key + " changed. Press \u201c" + SAVE + "\u201d when you are done.");
        })]));
    }
    find.oninput = function () { search = find.value; drawKeys(); };
    drawKeys(); drawValue();
    body.append(el("div", { class: "lm-columns lm-all" }, [el("div", {}, [find, keys]), right]));
  }

  function drawImport() {
    var file = el("input", { type: "file", accept: ".json,.txt,application/json", hidden: true });
    function read(f) {
      if (f) f.text().then(function (text) { take(text, f.name); }).catch(failed);
    }
    file.onchange = function () { read(file.files[0]); };
    var drop = el("button", { type: "button", class: "lm-drop", textContent: "Choose a JSON file, or drop it here",
      onclick: function () { file.click(); } });
    drop.ondragover = function (e) { e.preventDefault(); drop.classList.add("on"); };
    drop.ondragleave = function () { drop.classList.remove("on"); };
    drop.ondrop = function (e) { e.preventDefault(); drop.classList.remove("on"); read(e.dataTransfer.files[0]); };
    var area = el("textarea", { class: "lm-input lm-code", placeholder: "\u2026or paste the JSON text here", spellcheck: false });
    area.setAttribute("aria-label", "JSON text");
    body.append(
      el("p", { textContent: "Import replaces the whole save of \u201c" + state.current + "\u201d. Nothing changes until you press \u201c" + SAVE + "\u201d." }),
      drop, file, area,
      el("div", { class: "lm-row" }, [
        el("span", { class: "lm-gap lm-hint", textContent: "Works with exports from here and the raw account JSON of tools like Idleon Toolbox." }),
        button("Read pasted text", function () {
          if (!area.value.trim()) return say("Paste the JSON text first.", true);
          try { take(area.value, "Pasted text"); } catch (e) { failed(e); }
        }, "go")]));
  }

  function drawExport() {
    function text() { return saves().encode({ names: draft.names, data: draft.data, mods: draft.mods }); }
    body.append(el("h3", { textContent: "Export" }),
      el("div", { class: "lm-row" }, [
        button("Save as JSON file", function () {
          ask({ do: "export", text: text() }).then(function (a) { say("Saved: " + a.file); }).catch(failed);
        }),
        button("Copy as text", function () {
          var area = el("textarea", { value: text() });
          root.append(area);
          area.select();
          var ok = document.execCommand("copy");
          area.remove();
          say(ok ? "Copied." : "Copying did not work. Use the file instead.", !ok);
        })]),
      el("h3", { textContent: "Backups of \u201c" + state.current + "\u201d" }));
    if (!state.backups.length) body.append(el("p", { class: "lm-hint", textContent: "None yet. One is made each time the editor saves." }));
    body.append(el("div", { class: "lm-backups" }, state.backups.map(function (f) {
      return el("div", { class: "lm-row" }, [el("span", { class: "lm-gap", textContent: f.slice(state.current.length + 1, -5) }),
        button("Load", function () {
          ask({ do: "read-backup", file: f }).then(function (a) { take(a.text, "Backup"); }).catch(failed);
        })]);
    })));
  }

  /* ---------- the window ---------- */
  var CSS = "#lm-open{position:fixed;top:44px;left:50%;transform:translateX(-50%);z-index:2147483000}" +
    "#lm-open,.lm-btn{font:600 14px system-ui,sans-serif;padding:8px 14px;border:1px solid #8f6bd8;border-radius:7px;background:#3a2866;color:#fff;cursor:pointer}" +
    "#lm-open:hover,.lm-btn:hover:not(:disabled){background:#4d3687}.lm-btn:disabled{opacity:.45;cursor:default}" +
    ".lm-btn.go{background:#57d657;border-color:#57d657;color:#0b2b0b}.lm-btn.go:hover:not(:disabled){background:#74e874}" +
    ".lm-btn.danger{background:none;border-color:#e07a7a;color:#ffb3b3}.lm-btn.danger:hover{background:#5a2431}" +
    "#lm{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;font:14px/1.45 system-ui,sans-serif;color:#eee}" +
    "#lm *{box-sizing:border-box}#lm :focus-visible,#lm-open:focus-visible{outline:2px solid #fff;outline-offset:1px}" +
    ".lm-box{width:min(900px,94vw);height:min(620px,92vh);background:#21163b;border:2px solid #8f6bd8;border-radius:12px;display:flex;flex-direction:column;overflow:hidden}" +
    ".lm-head{display:flex;gap:4px;align-items:center;padding:10px 12px;background:#2d1f50}" +
    ".lm-head .tab,.lm-sub button{font:600 14px system-ui,sans-serif;background:none;border:0;color:#c9b8ee;padding:7px 12px;border-radius:7px;cursor:pointer}" +
    ".lm-head .tab.on,.lm-sub button.on{background:#4d3687;color:#fff}.lm-gap{flex:1;min-width:0}" +
    ".lm-body{flex:1;min-height:0;overflow:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px}" +
    ".lm-message{min-height:36px;padding:8px 16px;background:#1a1130;color:#9be89b;overflow-wrap:anywhere}.lm-message.bad{color:#ffb3b3}" +
    "#lm h3{font-size:15px;margin:4px 0 6px}#lm p{margin:0}#lm small,.lm-hint{color:#b7a8d8;font-size:13px}" +
    ".lm-columns{display:grid;grid-template-columns:260px 1fr;gap:18px;flex:1;min-height:0}.lm-columns>div{display:flex;flex-direction:column;gap:8px;min-height:0;min-width:0}" +
    ".lm-list,.lm-mods,.lm-keys,.lm-backups{overflow:auto;display:flex;flex-direction:column;gap:6px}.lm-list,.lm-mods{flex:0 1 auto}" +
    ".lm-item{text-align:left;font:inherit;color:inherit;background:#2d1f50;border:1px solid transparent;border-radius:8px;padding:8px 10px;cursor:pointer;flex:none}.lm-item.on{border-color:#8f6bd8;background:#3a2866}" +
    ".lm-item small,.lm-mods small{display:block;font-weight:400}.lm-tag{float:right;font-size:12px;color:#0b2b0b;background:#57d657;border-radius:5px;padding:1px 6px}" +
    ".lm-mods label{display:flex;gap:10px;align-items:flex-start;cursor:pointer}.lm-mods input{margin-top:4px}" +
    ".lm-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.lm-row .lm-input{flex:1}" +
    ".lm-input{font:14px system-ui,sans-serif;color:#fff;background:#160e29;border:1px solid #6a4fae;border-radius:7px;padding:7px 9px;width:100%;min-width:0}.lm-input.bad{border-color:#ff7b7b}" +
    ".lm-code{font:13px/1.4 Consolas,monospace;resize:none;flex:1;min-height:120px;white-space:pre;overflow:auto}" +
    ".lm-fields{display:grid;grid-template-columns:repeat(2,minmax(0,220px));gap:12px}.lm-table{border-spacing:0 5px;width:100%;max-width:640px}.lm-table th{text-align:left;color:#b7a8d8;font-weight:600}.lm-table td{padding-right:8px}" +
    ".lm-keys{flex:1;gap:1px}.lm-keys button{font:13px Consolas,monospace;text-align:left;background:none;border:0;color:#ddd;padding:4px 8px;border-radius:5px;cursor:pointer;flex:none}.lm-keys button:hover{background:#2d1f50}.lm-keys button.on{background:#4d3687;color:#fff}" +
    ".lm-editor{flex:1}.lm-drop{font:600 15px system-ui,sans-serif;color:#d9ccf7;background:#2d1f50;border:2px dashed #8f6bd8;border-radius:10px;padding:26px;cursor:pointer}.lm-drop.on,.lm-drop:hover{background:#3a2866}" +
    ".lm-savebar{margin-top:auto;padding-top:8px;border-top:1px solid #3d2b6b}";

  function draw() {
    Object.keys(tabs).forEach(function (k) { tabs[k].classList.toggle("on", k === tab); });
    body.textContent = "";
    saveBar = null;
    if (tab === "packs") drawPacks(); else drawSave();
  }
  function close() {
    if (dirty && !confirmLeave()) return;
    draft = null;
    root.remove();
    root = null;
  }
  function open() {
    if (root) return;
    if (HOST) { tab = "save"; section = "simple"; }
    body = el("div", { class: "lm-body" });
    message = el("div", { class: "lm-message" });
    message.setAttribute("role", "status");
    function tabButton(key, text) {
      return (tabs[key] = el("button", { type: "button", class: "tab", textContent: text,
        onclick: function () { tab = key; say(""); refresh().then(draw).catch(failed); } }));
    }
    root = el("div", { id: "lm", class: HOST ? "home" : "" }, [el("div", { class: "lm-box" }, [
      el("div", { class: "lm-head" }, HOST ? [el("h2", { textContent: "Characters and save of \u201c" + HOST.name + "\u201d" }), el("span", { class: "lm-gap" }), button("Close", close)] : [tabButton("packs", "Modpacks"), tabButton("save", "Save editor"),
        el("span", { class: "lm-gap" }), button("Close", close)]), body, message])]);
    /* typing and clicking here must not reach the game */
    ["keydown", "keyup", "keypress", "mousedown", "mouseup", "mousemove", "click", "wheel", "touchstart", "touchend", "touchmove",
      "pointerdown", "pointerup", "paste", "copy", "cut"].forEach(function (type) {
      root.addEventListener(type, function (e) {
        e.stopPropagation();
        if (type === "keydown" && e.key === "Escape") close();
      });
    });
    document.body.append(root);
    refresh().then(draw).catch(failed);
  }

  function scene() {
    try { return window.__idleonEngine.scene.ID; } catch (e) { return null; }
  }
  /* a modpack with characters starts on the character screen, not in the tutorial.
     Once per page, so that LOG OUT still leads to the tutorial. */
  var entered = false, waited = 0;
  function enter() {
    if (entered) return;
    try {
      if (scene() === 10) { entered = true; return; }
      if (scene() !== 20 || !window.__idleonSave.ready()) return;
      if (!window.__idleonSave.get().names.length) { entered = true; return; }
      var script = window.__idleonEngine.behaviors.behaviors.map(function (b) { return b.script; })
        .filter(function (s) { return s && "_loginval" in s; })[0];
      /* The game drops the switch while the tutorial still fades in: wait a moment, and try again if it was dropped. */
      if (!script || ++waited < 5 || (script._loginval === 3 && waited % 10)) return;
      if (script._loginval === 0 || script._loginval === 3) script._loginval = 1;
    } catch (e) { entered = true;  /* the player can still press LOG IN */ }
  }

  var openButton = el("button", { id: "lm-open", type: "button", textContent: "Modpacks and saves", hidden: true, onclick: open });
  ["mousedown", "mouseup", "click", "touchstart", "touchend", "pointerdown", "pointerup"].forEach(function (type) {
    openButton.addEventListener(type, function (e) { e.stopPropagation(); });
  });
  function begin() {
    document.head.append(el("style", { textContent: CSS + "#lm-open[hidden]{display:none}" }));
    document.body.append(openButton);
    var menu = false;
    fetch("/launcher/state", { headers: HEADERS }).then(function (r) { return r.json(); }).then(function (s) { menu = s.menu; }).catch(function () { menu = true; });
    setInterval(function () {
      openButton.hidden = !menu || SCENES.indexOf(scene()) === -1;
      enter();
      try { photos(); } catch (e) { /* only pictures */ }
    }, 300);
  }
  /* F11: the launcher's own window goes fullscreen; in a normal browser the page does */
  window.addEventListener("keydown", function (e) {
    if (e.key !== "F11") return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    var app = window.pywebview && window.pywebview.api;
    if (app && app.toggle_fullscreen) app.toggle_fullscreen();
    else if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(function () { /* not allowed here */ });
  }, true);

  /* photos of the characters, dressed as they are, for the launcher's start window */
  var seen = {}, sent = {};
  function photo(actor) {
    var E = window.__idleonEngine, s = actor.behaviors.getBehavior("ActorEvents_20"), U = window.__idleonClasses["lime._internal.graphics.ImageCanvasUtil"];
    var parts = [actor, s._CapeActor, s._WeaponActor, s._ShirtActor, s._HelmetActor], c = document.createElement("canvas"), g = c.getContext("2d");
    var k = E.root.__worldTransform.a || 1, at = actor.__worldTransform;
    c.width = 240; c.height = 150; g.imageSmoothingEnabled = false;
    (function walk(o) {
      if (!o || o.__visible === false) return;
      var b = o.__bitmapData || (o.img && o.img.__bitmapData), m = o.__worldTransform, src;
      if (b && b.image) {
        U.convertToCanvas(b.image);
        src = b.image.buffer.__srcCanvas || b.image.get_src();
        if (src) { g.setTransform(m.a / k, m.b / k, m.c / k, m.d / k, (m.tx - at.tx) / k + 120, (m.ty - at.ty) / k + 90); g.drawImage(src, 0, 0); }
      }
      (o === actor.parent ? o.__children.filter(function (x) { return parts.indexOf(x) !== -1; }) : o.__children || []).forEach(walk);
    })(actor.parent);
    var d = g.getImageData(0, 0, 240, 150).data, n = 0;
    for (var i = 3; i < d.length; i += 4) if (d[i]) n++;
    return n > 400 ? c.toDataURL("image/png").split(",")[1] : null;
  }
  function photos() {
    if (scene() !== 10) { seen = {}; sent = {}; return; }
    var list = [], all = window.__idleonEngine.gameAttributes.h.OtherPlayers.h;
    window.__idleonSave.get().names.forEach(function (name) {
      var a = all[name];
      if (sent[name] || !a || !a.parent) return;
      seen[name] = (seen[name] || 0) + 1;
      if (seen[name] < 6) return;  /* everything they wear is there after a moment */
      sent[name] = true;
      var png = photo(a);
      if (png) list.push({ name: name, png: png });
    });
    if (list.length) ask({ do: "portraits", pictures: list }).catch(function () { /* next time */ });
  }

  if (HOST) {
    document.head.append(el("style", { textContent: CSS }));
    HOST.open = open;
    return;
  }
  if (document.body) begin(); else document.addEventListener("DOMContentLoaded", begin);
})();
