# IdleOn Mod Loader

A mod loader for **Legends of IdleOn** on Windows and Mac. It makes its own offline copy of the game, so you can play with mods without touching your real account.

> **Unofficial fan project.** Not made or supported by LavaFlame2. There are no game files in this repository. You need your own copy of IdleOn from Steam.

**[Download the newest version](../../releases/latest)**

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
| [Idleon Injector](#idleon-injector) | Only the connection to it |

### IdleOn Roguelike

IdleOn as a roguelike. Start with nothing, get stronger after every map, and lose it all when you die.

- Three classes: Warrior, Archer and Mage. After each of the first two bosses your class becomes a better one.
- Three worlds, each with a shop and a boss
- Choose your way after every map. Harder maps give better items.
- Every enemy has its own attacks, with a warning before they hit
- Attacks can be upgraded and have an ultimate at the end
- **Shift** to dash: slide out of danger without taking damage. It costs stamina, which comes back over time.
- **Tutorial:** the first map explains how a run works. You can skip it, or switch it on again on the class screen.
- **After every map:** take your item, heal to full, or try the wheel.
- **Attack combos:** upgrade two attacks of the same class twice, and a card can turn them into one new attack. There are 18 of them.
- **Enhancers** from the shop give you one of 21 powers: red for the weapon, blue for the armor, pink for the jewelry. Mobs drop them too, with a 1% chance.
- Event rooms, where characters from IdleOn make you an offer
- Some weapons have Lifesteal and heal you with every kill
- Four difficulties, from Easy to Nightmare
- Flurbos from every run buy talents that stay for good

It works without an existing character, and your own characters are never used or changed. Keep it in a modpack of its own.

### Idleon Injector

Opens the menu of the [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) in the offline copy, with the "Cheats" button or F1. Windows only. The injector is a separate project and has to be downloaded there. See [`injector/README.md`](injector/README.md).

## Installation

### Windows

1. Install IdleOn with Steam.
2. Download `IdleOn-Mod-Loader-Windows.zip` from the [newest release](../../releases/latest) and unzip it into a new folder.
3. Start `IdleOnModLoader.exe`. Keep it in this folder.
4. Press **Play**. A modpack with the Roguelike is already there on the first start.

Windows may warn you about the `.exe`, because it isn't signed. Click **More info**, then **Run anyway**.

The mod loader finds IdleOn by itself. If it doesn't, put the game's `distBuild` folder on the Desktop.

### Mac

**This version is new and hasn't been tested on a real Mac yet.** Please open an [issue](../../issues) if something doesn't work.

IdleOn has no Mac version on Steam, so the mod loader needs one file of your own Windows copy.

1. Get the file `app.asar` from a Windows PC with IdleOn. It is in `C:\Program Files (x86)\Steam\steamapps\common\Legends of Idleon\resources`.
2. Put it into the **Downloads** folder of your Mac. If you play IdleOn with CrossOver, you can skip these two steps.
3. Install [Python 3](https://www.python.org/downloads/).
4. Download `IdleOn-Mod-Loader-Mac.zip` from the [newest release](../../releases/latest) and unzip it into a new folder.
5. Double-click `Start Mod Loader.command`. The first start needs the internet and takes a bit longer.
6. Press **Play**.

If macOS blocks the file, open **System Settings > Privacy & Security**, scroll down and click **Open Anyway**.

The Idleon Injector only works on Windows. Everything else is the same.

### Updates

When a new version is released here, the mod loader tells you. **Update** downloads it from GitHub, replaces the mod loader's own files and its mods, and starts it again. Your modpacks, characters and own mods stay. The replaced files are kept in the folder `before-update`. You can switch the check off under **Settings**.

Version 1.3.1 and older can't update themselves. Download the new one once and move your `saves`, `instances`, `mods` and `settings.json` into its folder.

### After an IdleOn update

Every modpack has its own copy of the game, so an update can't break it. When there is a newer IdleOn on your computer, the mod loader tells you and you choose:

- **Update this modpack** gives it the newer game. Your characters stay, and a backup of them is made first.
- **Keep this version** leaves it as it is. You won't be asked again until the next update.

If something doesn't work afterwards, **Edit modpack**, then **Go back to the old IdleOn version**. The mod loader keeps the previous copy of the game for this. New modpacks always start with the newest version.

Mods, the Idleon Injector and the mod loader itself may need an update of their own after a big IdleOn update. On a Mac, replace `app.asar` first.

### Without the .exe

On Windows you can also download the code, install [Python 3](https://www.python.org/downloads/) with **Add python.exe to PATH** ticked, and build the `.exe` yourself with `Build EXE.bat`.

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

Open an [issue](../../issues) and write what you did, what happened, and which mods were on. If there is a `game-errors.txt` in the mod loader's folder, add it.

## Credits

- Legends of IdleOn belongs to LavaFlame2
- [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) by its contributors
- Fonts under the SIL Open Font License, see `loader/fonts/LICENSE.txt` and `mods-src/rogue/font-LICENSE.txt`
- Made by Timo, with help from Claude
