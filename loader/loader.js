/* IdleOn Mod Loader 0.2 - read-only milestone. Does not modify N.js. */
(function () {
  "use strict";
  if (window.IdleonMods) return;

  /* the save was edited outside the game: its own quick save in this window would bring the old values back */
  try {
    var asked = new XMLHttpRequest();
    asked.open("GET", "/offline/fresh", false);
    asked.send();
    if (asked.responseText === "1") localStorage.clear();
  } catch (e) { /* the game starts anyway */ }

  var base = document.currentScript.src.replace(/[^\/]*$/, "");

  /* Mods were switched on or off since the last start: that quick save can still wear items of a mod that is gone, and the
     game freezes on them. The launcher's save has them put aside, so the game must start from that one. */
  try {
    var listed = new XMLHttpRequest();
    listed.open("GET", base + "mods/mods.js?" + Date.now(), false);
    listed.send();
    if (listed.status === 200 && localStorage.getItem("idleonActiveMods") !== listed.responseText) {
      localStorage.clear();
      localStorage.setItem("idleonActiveMods", listed.responseText);
    }
  } catch (e) { /* the game starts anyway */ }

  var mods = [];
  var engine = null;
  var sceneJustLoaded = false;

  function log() {
    console.log.apply(console, ["[ModLoader]"].concat([].slice.call(arguments)));
  }

  /* ---------- small on-screen status box ---------- */
  var box, lines = {};
  function show(key, text) {
    lines[key] = text;
    if (!document.body) return;
    if (!box) {
      box = document.createElement("div");
      box.style.cssText = "position:fixed;top:4px;left:4px;z-index:2147483647;pointer-events:none;" +
        "background:rgba(0,0,0,.75);color:#7f7;font:12px monospace;padding:6px;white-space:pre";
      document.body.appendChild(box);
    }
    box.textContent = Object.keys(lines).map(function (k) { return lines[k]; }).filter(Boolean).join("\n");
  }

  /* ---------- controlled API handed to each mod ---------- */
  function copy(value) {
    if (value === null || typeof value !== "object") return value;
    try { return JSON.parse(JSON.stringify(value)); } catch (e) { return undefined; }
  }
  function apiFor(mod) {
    return Object.freeze({
      log: function () { log.apply(null, ["(" + mod.id + ")"].concat([].slice.call(arguments))); },
      show: function (text) { show(mod.id, String(text)); },
      getScene: function () {
        var s = engine && engine.scene;
        return s ? { id: s.ID, name: s.name } : null;
      },
      /* returns a COPY, so a mod cannot change the game by accident */
      getGameAttribute: function (name) {
        var a = engine && engine.gameAttributes;
        return a ? copy(a.h[name]) : undefined;
      },
      /* the mod's own data, kept in the modpack's save file. owns = {items, mobs, maps} the mod adds to the game:
         the save stays loadable without the mod, and its items come back with it */
      load: function (owns) { return window.__idleonSave ? window.__idleonSave.modLoad(mod.id, owns) : null; },
      save: function (data) { if (window.__idleonSave) window.__idleonSave.modSave(mod.id, data); }
    });
  }

  /* ---------- telling the launcher which mod broke ---------- */
  var told = {}, toast;
  function report(file, where, error) {
    if (!file) return;
    var text = where + ": " + (error && (error.stack || error.message) || String(error));
    if (told[file + text]) return;
    if (!told[file]) notice(file);
    told[file] = told[file + text] = true;
    fetch("/launcher/action", { method: "POST", headers: { "X-IdleOn-Offline": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ do: "mod-error", file: file, text: text }) }).catch(function () { /* the game goes on */ });
  }
  function notice(file) {
    if (!document.body) return;
    if (toast) toast.remove();
    toast = document.createElement("div");
    toast.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483647;pointer-events:none;background:#3a1420;" +
      "color:#ffdfe4;border:2px solid #ff6f7f;font:600 14px system-ui,sans-serif;padding:10px 14px;max-width:380px";
    toast.textContent = file + " has a problem. Close the game to see what happened and to start without it.";
    document.body.appendChild(toast);
    setTimeout(function () { toast.remove(); }, 9000);
  }
  function fileOf(src) { var m = /\/modloader\/mods\/([^\/?#]+\.js)/.exec(src || ""); return m && decodeURIComponent(m[1]); }
  window.addEventListener("error", function (e) {
    if (e.message) report(fileOf(e.filename), "While running", e.error || e.message);
  });
  window.addEventListener("unhandledrejection", function (e) {
    report(fileOf(e.reason && e.reason.stack), "While running", e.reason);
  });

  /* ---------- calling mods safely ---------- */
  function call(mod, hook, arg) {
    if (mod.disabled || typeof mod.def[hook] !== "function") return;
    try {
      mod.def[hook](mod.api, arg);
    } catch (e) {
      console.error("[ModLoader] " + mod.id + "." + hook, e);
      report(mod.file, "In " + hook, e);
      if (++mod.errors >= 5) { mod.disabled = true; log("disabled after 5 errors:", mod.id); }
    }
  }
  function emit(hook, arg) {
    for (var i = 0; i < mods.length; i++) call(mods[i], hook, arg);
  }

  /* ---------- the object placed into the engine's extension array ---------- */
  var extension = {
    initialize: function () { emit("onInit"); },
    loadScene: function (scene) {
      sceneJustLoaded = true;
      emit("onSceneLoad", scene ? { id: scene.ID, name: scene.name } : null);
    },
    cleanupScene: function () { sceneJustLoaded = false; emit("onSceneCleanup"); },
    preSceneUpdate: function () {
      /* first update after loadScene: the scene's actors exist now */
      if (sceneJustLoaded) { sceneJustLoaded = false; emit("onSceneReady"); }
      emit("onUpdate");
    },
    reloadGame: function () { emit("onReload"); engine = null; arm(); }
  };

  /* ---------- finding the engine ----------
     N.js keeps everything inside a closure. Its constructor calls
     this.onUpdate.bind(this) BEFORE it calls begin(), so we watch bind()
     until that one call appears, then remove the watcher again. */
  var previousBind = null;
  function watcher(thisArg) {
    var bound = previousBind.apply(this, arguments);
    try {
      if (thisArg && Array.isArray(thisArg.extensions) && thisArg.onUpdate === this &&
          typeof thisArg.begin === "function" && typeof thisArg.switchScene === "function") {
        engine = thisArg;
        if (engine.extensions.indexOf(extension) === -1) engine.extensions.push(extension);
        /* for the launcher's own files only (offline/fake-server.js), not for mods */
        Object.defineProperty(window, "__idleonEngine", { value: engine, configurable: true });
        disarm();
        log("engine found, extension registered");
        return guarded(bound, engine);
      }
    } catch (e) { console.error("[ModLoader] hook failed", e); }
    return bound;
  }
  /* IdleOn asks for its next frame at the very end of the last one. Without this, a single error in between would
     leave the game standing still for good. Now that one frame is lost, and the game goes on. */
  function guarded(frame, e) {
    return function () {
      try { return frame.apply(this, arguments); } catch (error) { e.acc = 0; gameError(error, e); }
    };
  }
  /* the same for an error while drawing: the stage would believe for ever that it is still at it */
  var nextFrame = window.requestAnimationFrame;
  window.requestAnimationFrame = function (f) {
    return nextFrame.call(window, function (t) {
      try { f(t); } catch (error) {
        var stage = engine && engine.root && engine.root.stage;
        if (!stage || !stage.__rendering) throw error;
        stage.__rendering = false; gameError(error, engine); window.requestAnimationFrame(f);
      }
    });
  };
  var gameErrors = {}, gameErrorCount = 0;
  function gameError(error, e) {
    var text = String(error && (error.stack || error.message) || error), key = text.slice(0, 400);
    if (gameErrors[key] || gameErrorCount >= 20) return;
    gameErrors[key] = true; gameErrorCount++;
    console.error("[ModLoader] error in the game, going on", error);
    report(fileOf(text), "While running", error);
    fetch("/launcher/action", { method: "POST", headers: { "X-IdleOn-Offline": "1", "Content-Type": "application/json" },
      body: JSON.stringify({ do: "game-error", text: "Scene " + (e.scene ? e.scene.ID + " " + e.scene.name : "none") +
        (e.leave ? ", on the way to " + e.sceneToEnter : "") + "\n" + text }) }).catch(function () { /* the game goes on */ });
  }
  function arm() {
    if (Function.prototype.bind === watcher) return;
    previousBind = Function.prototype.bind;
    Function.prototype.bind = watcher;
  }
  function disarm() {
    if (Function.prototype.bind === watcher) Function.prototype.bind = previousBind;
  }

  /* ---------- public entry point for mods ---------- */
  window.IdleonMods = Object.freeze({
    register: function (def) {
      if (!def || !def.id) throw new Error("A mod needs an id");
      if (mods.some(function (m) { return m.id === def.id; })) throw new Error("Duplicate mod id: " + def.id);
      var mod = { id: def.id, def: def, errors: 0, disabled: false, file: fileOf(document.currentScript && document.currentScript.src) };
      mod.api = apiFor(mod);
      mods.push(mod);
      log("registered mod:", mod.id);
      if (engine && engine.sceneInitialized) call(mod, "onInit");  /* late registration */
    }
  });

  arm();

  /* load the list of mods, then each mod */
  function addScript(path, done) {
    var s = document.createElement("script");
    s.src = base + path;
    s.async = false;
    s.onload = done || null;
    s.onerror = function () { log("could not load", path); if (path !== "mods/mods.js") report(path.replace(/^mods\//, ""), "Loading", "The file could not be loaded."); };
    (document.head || document.documentElement).appendChild(s);
  }
  addScript("ingame.js");  /* the launcher's menu on the character screen */
  addScript("mods/mods.js", function () {
    (window.IDLEON_MOD_LIST || []).forEach(function (file) { addScript("mods/" + file); });
  });
})();
