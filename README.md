# IdleOn Mod Loader

Play **Legends of IdleOn** with mods, on Windows and Mac. The mod loader makes its own offline copy of the game, so your real account stays untouched.

**[Download the newest version](../../releases/latest)** | [Roguelike](ROGUELIKE.md) | [Make a mod](docs/MODDING.md) | [Report a problem](../../issues/new/choose)

![The window of the mod loader: modpacks on the left, the mods of one modpack on the right](docs/window.png)

> **Unofficial fan project.** Not made or supported by LavaFlame2. There are no game files in this repository. You need your own copy of IdleOn from Steam.

## What it does

- **Your real game stays safe.** The Steam game is only read, never changed.
- **Modpacks.** Tick the mods you want. Every modpack has its own save.
- **Easy to add mods.** Drop a `.js` or `.zip` on the window.
- **Save editor.** Change, import and export saves, with automatic backups.
- **Sharing.** Export a modpack as a `.zip`. Saves, game files and private mods are left out.
- **Updates itself.** And it tells you when IdleOn has a newer version. [More about updates](docs/UPDATES.md)
- **Broken mods don't ruin the fun.** If a mod crashes, the loader names it and offers to start without it.

The copy is offline, so guilds, parties, chat, trading, the shop, tournaments and raids don't work.

## Install

**Windows**

1. Install IdleOn with Steam.
2. Download `IdleOn-Mod-Loader-Windows.zip` from the [newest release](../../releases/latest) and unzip it into a new folder.
3. Start `IdleOnModLoader.exe`. Keep it in this folder.
4. Press **Play**. A modpack with the Roguelike is already there.

Windows may warn you about the `.exe`, because it isn't signed. Click **More info**, then **Run anyway**. If the mod loader doesn't find IdleOn, put the game's `distBuild` folder on the Desktop.

**Mac:** it takes a few more steps and hasn't been tested on a real Mac yet. See [Installing on a Mac](docs/MAC.md).

## Mods

| Mod | |
|---|---|
| **[IdleOn Roguelike](ROGUELIKE.md)** | Start with nothing, get stronger after every map, beat three bosses, and lose it all when you die. Already included. |
| **Idleon Injector** | Opens the menu of the [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) with the "Cheats" button or F1. Windows only. You download the injector itself from its own page, see [`injector/README.md`](injector/README.md). |

Want to make one? A mod is a single `.js` file. [Here is how](docs/MODDING.md).

## Problems?

[Open an issue](../../issues/new/choose). The form asks for everything I need to know.

## For developers

To build the `.exe` yourself, download the code, install [Python 3](https://www.python.org/downloads/) with **Add python.exe to PATH** ticked, and run `Build EXE.bat`.

| Folder | What's inside |
|---|---|
| `loader` | The start window and everything that runs in the game |
| `offline` | The local replacement for the online server |
| `mods` | The mods |
| `mods-src/rogue` | Source of the Roguelike. `python mods-src/rogue/build.py` builds `mods/roguelike.js`. |
| `injector` | Place for the Idleon Injector |

## Credits

- Legends of IdleOn belongs to LavaFlame2
- [Idleon Injector](https://github.com/Idleon-Injector/Idleon-Injector) by its contributors
- Fonts under the SIL Open Font License, see `loader/fonts/LICENSE.txt` and `mods-src/rogue/font-LICENSE.txt`
- Made by Timo, with help from Claude
- The landscapes in the picture are our own. In the mod loader you see the ones from your own game.
