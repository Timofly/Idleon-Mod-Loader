# IdleOn Mod Loader

A mod loader for **Legends of IdleOn** on Windows. It makes its own offline copy of the game, so you can play with mods without touching your real account.

> **Unofficial fan project.** Not made or supported by LavaFlame2. There are no game files in this repository. You need your own copy of IdleOn from Steam.

## Features

- **Your real game stays safe.** The Steam game is only read, never changed. The copy runs offline with its own local account.
- **Modpacks.** Tick the mods you want. Every modpack has its own save.
- **Easy to add mods.** Drop a `.js` or `.zip` on the window.
- **Save editor.** Change, import and export saves, with automatic backups.
- **Sharing.** Export a modpack as a `.zip`. Saves, game files and private mods are left out.
- **Broken mods don't ruin the fun.** If a mod crashes, the loader names it and offers to start without it.

Guilds, parties, chat, trading, the shop, tournaments and raids don't work, because the copy is offline.

## The mods

| Mod | In this repository? |
|---|---|
| [IdleOn Roguelike](#idleon-roguelike) | Yes |
| [The Way Back](#the-way-back) | No, only described |
| [Idleon Injector](#idleon-injector) | Only the connection to it |

### IdleOn Roguelike

IdleOn as a roguelike. Start with nothing, get stronger after every map, and lose it all when you die.

- Three classes: Warrior, Archer and Mage. Better versions can be unlocked.
- Three worlds, each with a shop and a boss
- Choose your way after every map. Harder maps give better items.
- Every enemy has its own attacks, with a warning before they hit
- Attacks can be upgraded and have an ultimate at the end
- Four difficulties, from Easy to Nightmare
- Flurbos from every run buy better classes

It works without an existing character, and your own characters are never used or changed. Keep it in a modpack of its own.

### The Way Back

A secret late-game world. Climb back out of the crash site, walk through the tutorial backwards, and then through Fortune Mill in reverse, up to the Boilerman.

- Ten maps, eleven enemies and a boss with three phases
- 24 quests from nine characters
- Nine minigames, eight secret case files, new gear and permanent upgrades
- Three difficulties: Story, Adventure and The Real Thing

**It can't be downloaded here.** It uses pictures, music and sounds from Fortune Mill and IdleOn, which belong to LavaFlame2.

### Idleon Injector

Opens the menu of the [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) in the offline copy, with the "Cheats" button or F1. The injector is a separate project and has to be downloaded there. See [`injector/README.md`](injector/README.md).

## Installation

1. Install IdleOn with Steam.
2. Install [Python 3](https://www.python.org/downloads/) and tick **Add python.exe to PATH**.
3. Click **Code**, then **Download ZIP**, and unzip it into a new folder.
4. Double-click `Build EXE.bat` once.
5. Start `IdleOnModLoader.exe`. Keep it in this folder.
6. Press **Play**. A modpack with the Roguelike is already there on the first start.

The mod loader finds IdleOn by itself. If it doesn't, start `Start Mod Loader.bat` and choose the game's `distBuild` folder there.

After an IdleOn update, use **Edit modpack**, then **Get a fresh copy of the game**.

## Make your own mod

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

## Folders

| Folder | What's inside |
|---|---|
| `loader` | The start window and everything that runs in the game |
| `offline` | The local replacement for the online server |
| `mods` | The mods |
| `mods-src/rogue` | Source of the Roguelike. `python mods-src/rogue/build.py` builds `mods/roguelike.js`. |
| `injector` | Place for the Idleon Injector |

## Problems?

Open an [issue](../../issues) and write what you did, what happened, and which mods were on.

## Credits

- Legends of IdleOn and Fortune Mill belong to LavaFlame2
- [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) by its contributors
- Fonts under the SIL Open Font License, see `loader/fonts/LICENSE.txt` and `mods-src/rogue/font-LICENSE.txt`
- Made by Timo, with help from Claude
