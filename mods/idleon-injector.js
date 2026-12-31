// @name Idleon Injector
// @description The real Idleon Injector with its full menu. Click "Cheats" at the top of the game, or press F1.
// @needs injector
(function () {
  "use strict";
  /* The launcher starts the injector program itself; this only adds F1 as a second way to open and close its menu. */
  window.addEventListener("keydown", function (e) {
    if (e.key !== "F1") return;
    e.preventDefault();
    if (e.repeat) return;
    var root = document.getElementById("cheat-ui-container");
    var open = root && root.classList.contains("is-open");
    var button = document.getElementById(open ? "cheat-ui-close" : "cheat-ui-toggle");
    if (button) button.click();
  }, true);
  IdleonMods.register({ id: "idleon-injector" });
})();
