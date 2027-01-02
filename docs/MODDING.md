# Make your own mod

A mod is one `.js` file in the `mods` folder:

```js
// @name My Mod
// @description What it does
// @version 1.0
// @author You
IdleonMods.register({
  id: "my-mod",
  onInit: function (api) { api.log("Hello IdleOn!"); }
});
```

| | |
|---|---|
| Events | `onInit`, `onSceneLoad`, `onSceneReady`, `onUpdate`, `onSceneCleanup`, `onReload` |
| API | `api.log`, `api.show`, `api.getScene`, `api.getGameAttribute` (read only), `api.load(owns)`, `api.save(data)` |

- Pictures and sounds go into a folder with the same name as the mod.
- `// @private Why` in the first lines keeps a mod out of exported modpacks.

For a small example that works, see [`mods/idleon-injector.js`](../mods/idleon-injector.js). For a big one, see [`mods-src/rogue`](../mods-src/rogue).

[Back to the mod loader](../README.md)
