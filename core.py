"""Logic of the launcher (no window code here)."""
import base64, functools, hashlib, io, json, os, re, shutil, socket, stat, struct, subprocess, sys, threading, time, uuid, zipfile, zlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

TAG = b'<script src="modloader/loader.js" data-idleon-modloader></script>'
OLD_LOCK = re.compile(rb'<meta http-equiv="Content-Security-Policy" data-idleon-offline[^>]*>')
# Offline lock: the browser refuses every request that is not to this local server.
CSP = "default-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; form-action 'self'"
SIGNATURES = (b"Ma.extensions=[]", b"this.extensions=t",
              b'a.stage.addEventListener("enterFrame",x(this,this.onUpdate))')
RESERVED = {"con", "prn", "aux", "nul"} | {p + str(i) for p in ("com", "lpt") for i in range(1, 10)}
FIRST_PORT = 8100
NOT_FOUND = ("IdleOn was not found on this Mac. Put the file 'app.asar' of your own IdleOn into the Downloads folder. "
             "The README says where to get it." if sys.platform == "darwin" else
             "IdleOn was not found. Install it with Steam, or put its 'distBuild' folder on the Desktop.")
# tags of launcher 0.4, which imitated the injector inside the page: removed again from old copies
INJECTOR_TAG = re.compile(rb'<script [^>]*data-idleon-injector></script>\r?\n?')
OLD_PATCH = re.compile(rb'window\.__idleon_cheats__=\w+;')
# content mods (new maps, monsters, items) need the game's own classes: the copy's N.js hands them out
CLASSES_AT = re.compile(rb'(\b\w+)\.ApplicationMain\s*?=')
CLASSES_TAG = b"window.__idleonClasses="
VERSION_AT = re.compile(rb'(\d+)==[\w$.]+\(\s*"GameVERSION"\s*\)')
# scripts and styles from the internet: useless offline, and the page never needs to ask for them
EXTERNAL = re.compile(rb'<script [^>]*src="https?://[^>]*>\s*</script>|<link\s[^>]*href="https?://[^>]*>', re.I)
INJECTOR_EXE = "InjectCheatsUI.exe"
INJECTOR_ZIP = "InjectCheatsUI-Windows.zip"
DEBUG_PORT = 32123  # the injector's fixed port for talking to the game window
MENU_PORTS = range(8090, 8100)
SAVE_PATH = "/offline/save"
ALIVE_PATH = "/offline/alive"
FRESH_PATH = "/offline/fresh"    # asked once when the game page opens: was the save edited since the last game?
STATE_PATH = "/launcher/state"    # what the menu in the game shows
ACTION_PATH = "/launcher/action"  # what its buttons do
KEEP_BACKUPS = 20
MAX_PACKAGE = 400_000_000
MOD_FILES = {".js", ".json", ".txt", ".css", ".pack", ".bin", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg",
             ".mp3", ".ogg", ".wav", ".woff", ".woff2", ".ttf"}
LAUNCHER_PARTS = ("IdleOnModLoader.exe", "IdleOnModLauncher.exe", "app.py", "core.py", "home.py", "launcher.py", "Start Mod Loader.bat", "Start Mod Loader.command", "README.md",
                  "loader", "offline", "injector")
VERSION = "1.4.0"              # of the mod loader: the same number as the release's tag on GitHub (v1.4.0)
REPO = "Timofly/Idleon-Mod-Loader"
UPDATE_PARTS = ("app.py", "core.py", "home.py", "launcher.py", "README.md", "Start Mod Loader.command", "loader/", "offline/", "mods/")
INSTALL_VERSION = 2            # raise it when prepare() changes what it does to the game copy
BRIDGE = "lib/firebase.js"     # the online connection: the fake server takes its place
_SAVE_LOCK = threading.Lock()


class LauncherError(Exception):
    pass


def _read_code(path):
    """The game's code. path: a 'distBuild' folder, or the app.asar of an IdleOn installed with Steam (distBuild is packed inside)."""
    if path.lower().endswith(".asar"):
        with open(path, "rb") as f:
            files = dict(_asar_files(f))
            for name in ("index.html", "N.js", "lib/firebase.js"):
                if "static/game/" + name not in files:
                    raise LauncherError("This app.asar is not IdleOn's. Missing: static/game/" + name)
            start, size = files["static/game/N.js"]
            f.seek(start)
            code = f.read(size)
    else:
        game = os.path.join(path, "static", "game")
        for name in ("index.html", "N.js"):
            if not os.path.isfile(os.path.join(game, name)):
                raise LauncherError("Choose the 'distBuild' folder. Missing: static/game/" + name)
        with open(os.path.join(game, "N.js"), "rb") as f:
            code = f.read()
    return code


def check_source(path):
    if any(s not in _read_code(path) for s in SIGNATURES):
        raise LauncherError("This IdleOn version is not supported yet. The mod loader needs an update.")


def _clean(code):
    """Take launcher 0.4's change out of the copy's N.js (the injector patches it itself, in memory)
    and let content mods reach the game's classes."""
    code = OLD_PATCH.sub(b"", code)
    return code if CLASSES_TAG in code else CLASSES_AT.sub(lambda m: CLASSES_TAG + m[1] + b";" + m[0], code, count=1)


def _game_version(code):
    """The number the game wants to hear from its server. It goes up with every bigger update."""
    return max((int(n) for n in VERSION_AT.findall(code) if int(n) < 9999), default=0)


def _game_file(path):
    return path if path.lower().endswith(".asar") else os.path.join(path, "static", "game", "N.js")


def game_info(path):
    """Which IdleOn this is. Two copies of the same version have the same id, also when one is already prepared for mods."""
    code = _read_code(path)
    return {"id": hashlib.sha256(_clean(code)).hexdigest()[:16], "version": _game_version(code),
            "ok": all(s in code for s in SIGNATURES), "time": int(os.path.getmtime(_game_file(path)))}


def _asar_files(f):
    """What is packed in an Electron app.asar under distBuild: (path, (start, size))."""
    try:
        head = struct.unpack("<4I", f.read(16))
        tree = json.loads(f.read(head[3]).decode("utf-8"))["files"]["distBuild"]
    except (struct.error, ValueError, KeyError):
        raise LauncherError("This app.asar can't be read.")
    base = 8 + head[1]

    def walk(node, at):
        for name, entry in node["files"].items():
            if name in ("", ".", "..") or re.search(r'[\\/:]', name):
                raise LauncherError("This app.asar can't be read.")
            if "files" in entry:
                yield from walk(entry, at + name + "/")
            elif "offset" in entry:
                yield at + name, (base + int(entry["offset"]), entry["size"])
    return walk(tree, "")


def _unpack_asar(path, target):
    with open(path, "rb") as f:
        for name, (start, size) in list(_asar_files(f)):
            file = os.path.join(target, *name.split("/"))
            os.makedirs(os.path.dirname(file), exist_ok=True)
            f.seek(start)
            data = f.read(size)
            if len(data) != size:
                raise LauncherError("IdleOn's app.asar is incomplete. Let Steam check the game files, then try again.")
            with open(file, "wb") as out:
                out.write(data)


def _steam_folders():
    """Every Steam library on this computer."""
    roots = []
    try:
        import winreg
        for hive, key, value in ((winreg.HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamPath"),
                                 (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath")):
            try:
                with winreg.OpenKey(hive, key) as k:
                    roots.append(winreg.QueryValueEx(k, value)[0])
            except OSError:
                pass
    except ImportError:
        pass
    roots += [os.path.join(os.environ.get(v, ""), "Steam") for v in ("ProgramFiles(x86)", "ProgramFiles") if os.environ.get(v)]
    if sys.platform == "darwin":  # IdleOn has no Mac version: Steam for Windows inside CrossOver has it
        support = os.path.expanduser("~/Library/Application Support")
        bottles = os.path.join(support, "CrossOver", "Bottles")
        roots.append(os.path.join(support, "Steam"))
        roots += [os.path.join(bottles, b, "drive_c", "Program Files (x86)", "Steam")
                  for b in (sorted(os.listdir(bottles)) if os.path.isdir(bottles) else [])]
    found = []
    for root in roots:
        try:
            with open(os.path.join(root, "steamapps", "libraryfolders.vdf"), encoding="utf-8", errors="replace") as f:
                more = [p.replace("\\\\", "\\") for p in re.findall(r'"path"\s+"([^"]+)"', f.read())]
        except OSError:
            more = []
        for folder in [root] + more:
            folder = os.path.normpath(folder)
            if folder.lower() not in (x.lower() for x in found):
                found.append(folder)
    return found


def find_games():
    """Where IdleOn could be: installed with Steam, or a distBuild folder in one of the usual places."""
    for library in _steam_folders():
        common = os.path.join(library, "steamapps", "common")
        try:
            names = sorted(n for n in os.listdir(common) if "idleon" in n.lower())
        except OSError:
            continue
        for name in names:
            yield os.path.join(common, name, "resources", "app.asar")
            yield os.path.join(common, name, "resources", "app", "distBuild")
    home = os.path.expanduser("~")
    for base in (home, os.environ.get("OneDrive", home)):
        for place in ("Desktop", "Downloads", "Documents"):
            yield os.path.join(base, place, "distBuild")
            yield os.path.join(base, place, "app.asar")
    yield os.path.join(os.path.dirname(os.path.abspath(__file__)), "app.asar")


def _remove_tree(path):
    def retry(func, p, _):
        os.chmod(p, stat.S_IWRITE)
        func(p)
    if os.path.isdir(path):
        shutil.rmtree(path, onerror=retry)


def _number(version):
    """'v1.10.2' as something that can be compared, None if it isn't a version."""
    match = re.fullmatch(r"v?(\d+(?:\.\d+){0,3})", str(version or "").strip())
    parts = [int(n) for n in match[1].split(".")] if match else None
    return parts and tuple(parts + [0] * (4 - len(parts)))


def _fetch(url, limit):
    """Something from GitHub."""
    from urllib import error, request
    try:
        with request.urlopen(request.Request(url, headers={"User-Agent": "IdleOn-Mod-Loader"}), timeout=20) as r:
            data = r.read(limit + 1)
    except error.HTTPError as e:
        raise LauncherError("GitHub did not answer (%d). Try again later." % e.code)
    except OSError:
        curl = shutil.which("curl")  # some Pythons on a Mac have no certificates of their own
        if not curl:
            raise LauncherError("GitHub can't be reached. Are you online?")
        run = subprocess.run([curl, "-fsSL", "--proto", "=https", "--max-time", "60", url], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                             stdin=subprocess.DEVNULL, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        if run.returncode:
            raise LauncherError("GitHub can't be reached. Are you online?")
        data = run.stdout
    if len(data) > limit:
        raise LauncherError("The answer from GitHub is too big.")
    return data


def _mark(path):
    """Tells two versions of a file apart without reading it."""
    info = os.stat(path)
    return [info.st_size, info.st_mtime_ns]


def _same(path, target):
    return os.path.isfile(target) and _mark(path) == _mark(target)


def _mod_info(file, head):
    info = dict(re.findall(r"^//\s*@(name|description|needs|version|author|private)\s+(.+?)\s*$", head, re.M))
    # private: the reason why this mod must not be passed on; it is left out of everything that is made for others
    return {"file": file, "name": info.get("name", file), "description": info.get("description", ""),
            "needs": info.get("needs", ""), "version": info.get("version", ""), "author": info.get("author", ""),
            "private": info.get("private", "")}


class Launcher:
    def __init__(self, root):
        self.root = os.path.abspath(root)
        self.mods_dir = os.path.join(self.root, "mods")
        self.instances_dir = os.path.join(self.root, "instances")
        self.saves_dir = os.path.join(self.root, "saves")
        self.settings_file = os.path.join(self.root, "settings.json")
        os.makedirs(self.mods_dir, exist_ok=True)
        os.makedirs(self.instances_dir, exist_ok=True)
        os.makedirs(self.saves_dir, exist_ok=True)
        self.data = {"source": "", "modpacks": {}, "next_port": FIRST_PORT}
        if os.path.isfile(self.settings_file):
            with open(self.settings_file, encoding="utf-8") as f:
                self.data.update(json.load(f))
        self.server = None
        self.injector = None  # the running injector program
        self.current = None   # the modpack that is being played
        self.next = None      # the modpack the menu in the game asked for; the window code switches to it
        self.updates = {}        # {modpack: a newer IdleOn}, see look_for_updates
        self.page_seen = False
        self.problems = {}    # modpack: what its mods did wrong in the last game
        self.lock = threading.RLock()

    def save(self):
        with self.lock:
            tmp = self.settings_file + ".tmp"
            with open(tmp, "w", encoding="utf-8") as f:
                json.dump(self.data, f, indent=2)
            os.replace(tmp, self.settings_file)

    # ----- mods -----
    def mods(self):
        result = []
        for file in sorted(os.listdir(self.mods_dir), key=str.lower):
            if not file.lower().endswith(".js"):
                continue
            with open(os.path.join(self.mods_dir, file), encoding="utf-8", errors="replace") as f:
                head = f.read(2000)
            result.append(_mod_info(file, head))
        return result

    def _mod_name(self, path):
        name = re.sub(r"[^A-Za-z0-9._-]", "-", os.path.basename(path))
        if not name.lower().endswith(".js") or name.lower() == "mods.js":
            raise LauncherError("A mod is a .js file (not named mods.js).")
        if os.path.exists(os.path.join(self.mods_dir, name)):
            raise LauncherError("A mod called %s already exists. Delete it in the mods folder first." % name)
        return name

    def add_mod(self, path):
        name = self._mod_name(path)
        shutil.copyfile(path, os.path.join(self.mods_dir, name))
        return name

    def delete_mod(self, file):
        """Take a mod off this computer and out of every modpack."""
        with self.lock:
            if file not in {m["file"] for m in self.mods()}:
                raise LauncherError("That mod is gone already.")
            stem = os.path.join(self.mods_dir, os.path.splitext(file)[0])
            for pack in self.data["modpacks"].values():
                pack["mods"] = [f for f in pack["mods"] if f != file]
            self.data["deleted"] = sorted(set(self.data.get("deleted", [])) | {file})  # an update doesn't bring it back
            self.save()
            os.remove(os.path.join(self.mods_dir, file))
            _remove_tree(stem)

    # ----- mods and modpacks from a file, and for a friend -----
    def read_package(self, file, data):
        """Look into a .js mod, or a .zip with a mod or a modpack in it. Nothing is installed yet."""
        base = os.path.basename(file.replace("\\", "/"))
        if base.lower().endswith(".js"):
            files, pack = {base: data}, None
        elif base.lower().endswith(".zip"):
            files, pack = _read_zip(data)
        else:
            raise LauncherError("%s is not a mod. Use a .js file, or a .zip with a mod or modpack in it." % base)
        mods, have = [], {m["file"].lower(): m for m in self.mods()}
        for name in sorted(files, key=str.lower):
            if "/" in name or not name.lower().endswith(".js") or name.lower() == "mods.js":
                continue
            text = files[name].decode("utf-8", "replace")
            if "IdleonMods" not in text and not re.search(r"^//\s*@(name|needs)\s", text[:2000], re.M):
                continue
            safe = re.sub(r"[^A-Za-z0-9._-]", "-", name)
            stem = os.path.splitext(name)[0]
            parts = {safe: files[name]}
            for path, content in files.items():
                if path.startswith(stem + "/"):
                    parts[os.path.splitext(safe)[0] + path[len(stem):]] = content
            old = have.get(safe.lower())
            mods.append(dict(_mod_info(safe, text[:2000]), files=parts, replaces=bool(old), old=old["version"] if old else "",
                             same=bool(old) and self._same_mod(parts)))
        if not mods and not pack:
            raise LauncherError("There is no mod in %s." % base)
        return {"pack": pack, "mods": mods}

    def _same_mod(self, parts):
        for name, content in parts.items():
            path = os.path.join(self.mods_dir, *name.split("/"))
            if not os.path.isfile(path) or os.path.getsize(path) != len(content):
                return False
            with open(path, "rb") as f:
                if f.read() != content:
                    return False
        return True

    def install_package(self, package, into=None):
        """Install what read_package found. A modpack becomes a new modpack; single mods are switched on in `into`."""
        with self.lock:
            for mod in package["mods"]:
                if mod["same"]:
                    continue
                stem = os.path.splitext(mod["file"])[0]
                incoming = os.path.join(self.mods_dir, ".incoming")
                _remove_tree(incoming)
                for name, content in mod["files"].items():
                    path = os.path.join(incoming, *name.split("/"))
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(content)
                _remove_tree(os.path.join(self.mods_dir, stem))
                for name in os.listdir(incoming):
                    os.replace(os.path.join(incoming, name), os.path.join(self.mods_dir, name))
                _remove_tree(incoming)
            files = [m["file"] for m in package["mods"]]
            if package["pack"]:
                known = {m["file"] for m in self.mods()}
                wish = re.sub(r"[^A-Za-z0-9 _-]", " ", str(package["pack"].get("name", ""))).strip()[:34] or "Modpack"
                name, n = wish, 1
                while name.lower() in (x.lower() for x in self.data["modpacks"]) or name.lower() in RESERVED:
                    n += 1
                    name = "%s %d" % (wish, n)
                listed = package["pack"].get("mods")
                listed = [str(f) for f in listed] if isinstance(listed, list) else files
                self.create_modpack(name, [f for f in listed if f in known])
                return name
            if into:
                self.instance_path(into)  # checks that the modpack exists
                mine = self.data["modpacks"][into]["mods"]
                mine.extend(f for f in files if f not in mine)
                self.save()
            return into

    def export_pack(self, name, with_launcher=False):
        """A clean .zip for a friend: the modpack's mods, and the launcher too if wanted. Never saves, game files,
        or mods that are marked as private. Returns the path and the names of the mods that were left out."""
        self.instance_path(name)  # checks that the modpack exists
        chosen = [m for m in self.mods() if m["file"] in self.data["modpacks"][name]["mods"]]
        shared, left_out = [m for m in chosen if not m["private"]], [m["name"] for m in chosen if m["private"]]
        if not shared and not with_launcher:
            raise LauncherError("There is nothing in '%s' that can be passed on%s." %
                                (name, ": " + ", ".join(left_out) + " is private" if left_out else ""))
        entries = {}
        for mod in shared:
            stem = os.path.splitext(mod["file"])[0]
            entries["mods/" + mod["file"]] = os.path.join(self.mods_dir, mod["file"])
            for folder, _, files in os.walk(os.path.join(self.mods_dir, stem)):
                for file in files:
                    path = os.path.join(folder, file)
                    entries["mods/" + os.path.relpath(path, self.mods_dir).replace(os.sep, "/")] = path
        if with_launcher:
            for part in LAUNCHER_PARTS:
                path = os.path.join(self.root, part)
                if os.path.isfile(path):
                    entries[part] = path
                for folder, _, files in os.walk(path):
                    for file in files:
                        full = os.path.join(folder, file)
                        entries[os.path.relpath(full, self.root).replace(os.sep, "/")] = full
        about = {"format": "idleon-modpack", "version": 1, "name": name, "mods": [m["file"] for m in shared]}
        folder = os.path.join(self.root, "exports")
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, name + (" with mod loader" if with_launcher else "") + ".zip")
        top = "IdleOnModLoader/" if with_launcher else ""
        with zipfile.ZipFile(path + ".tmp", "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr(top + "modpack.json", json.dumps(about, indent=2))
            for inside, source in sorted(entries.items()):
                z.write(source, top + inside)
        os.replace(path + ".tmp", path)
        return path, left_out

    def first_pack(self):
        """The very first start: the modpack that came with the launcher, or an empty one with the injector."""
        if self.data["modpacks"]:
            return
        name, mods = "My first pack", [m["file"] for m in self.mods() if m["needs"] == "injector"]
        try:
            with open(os.path.join(self.root, "modpack.json"), encoding="utf-8") as f:
                about = json.load(f)
            known = {m["file"] for m in self.mods()}
            self.create_modpack(str(about["name"]), [m for m in about["mods"] if m in known])
        except (OSError, ValueError, KeyError, TypeError, LauncherError):
            self.create_modpack(name, mods)

    # ----- modpacks -----
    def create_modpack(self, name, mods=()):
        name = name.strip()
        if not re.fullmatch(r"[A-Za-z0-9 _-]{1,40}", name) or name.lower() in RESERVED:
            raise LauncherError("Use 1-40 letters, numbers, spaces, - or _.")
        if name.lower() in (n.lower() for n in self.data["modpacks"]):
            raise LauncherError("That modpack already exists.")
        # every modpack gets its own port, so the browser keeps its stored data separate
        self.data["modpacks"][name] = {"mods": list(mods), "port": self.data["next_port"]}
        self.data["next_port"] += 1
        self.save()
        return name

    def instance_path(self, name):
        if name not in self.data["modpacks"]:
            raise LauncherError("Unknown modpack.")
        return os.path.join(self.instances_dir, name)

    def save_path(self, name):
        self.instance_path(name)  # checks that the modpack exists
        return os.path.join(self.saves_dir, name + ".json")

    def delete_save(self, name):
        if name == self.current:
            self.stop()
        for path in (self.save_path(name), self.save_path(name) + ".bak", self._save_before(name)):
            if os.path.isfile(path):
                os.remove(path)
        _remove_tree(os.path.join(self.root, "portraits", name))

    def delete_modpack(self, name):
        playing = name == self.current
        self.delete_save(name)
        if playing:
            self.wait_for_injector()
        _remove_tree(self.instance_path(name))
        _remove_tree(self.injector_path(name))
        del self.data["modpacks"][name]
        self.save()

    def find_source(self):
        """Look for IdleOn on this computer. True if a copy that works was found."""
        for path in find_games():
            if not os.path.exists(path):
                continue
            try:
                check_source(path)
            except (LauncherError, OSError):
                continue
            self.data["source"] = os.path.normpath(path)
            self.save()
            return True
        return False

    # ----- a new version of the mod loader and its mods, from the releases on GitHub -----
    def look_for_release(self):
        """Remember the newest release. Only its number and its text are read, nothing is installed."""
        try:
            found = json.loads(_fetch("https://api.github.com/repos/%s/releases?per_page=50" % REPO, 4_000_000).decode("utf-8"))
            # mods have releases of their own there, like roguelike-0.12.0: only v1.2.3 is the mod loader
            found = [r for r in found if _number(r["tag_name"]) and not r.get("draft") and not r.get("prerelease")]
            info = max(found, key=lambda r: _number(r["tag_name"]), default=None)
            tag, notes = (str(info["tag_name"]), str(info.get("body") or "")) if info else ("", "")
        except (ValueError, KeyError, TypeError, AttributeError):
            raise LauncherError("GitHub's answer can't be read. Try again later.")
        if not info:
            raise LauncherError("There is no release with a version number.")
        with self.lock:
            self.data["release"] = {"tag": tag, "notes": notes[:4000]}
            self.save()
        return self.release()

    def release(self):
        """The release that is newer than this mod loader, or None."""
        found = self.data.get("release") or {}
        if not _number(found.get("tag")) or _number(found["tag"]) <= _number(VERSION):
            return None
        return {"version": found["tag"].lstrip("v"), "notes": found["notes"], "skipped": self.data.get("skip_release") == found["tag"]}

    def skip_release(self):
        self.data["skip_release"] = (self.data.get("release") or {}).get("tag")
        self.save()

    def install_release(self):
        """Replace the mod loader's own files and its mods. Modpacks, characters, other mods and the injector aren't in it."""
        news = self.release()
        if not news:
            raise LauncherError("You already have the newest version.")
        tag = self.data["release"]["tag"]
        files = self._read_release(_fetch("https://codeload.github.com/%s/zip/refs/tags/%s" % (REPO, tag), 60_000_000), news["version"])
        with self.lock:
            files = self._wanted_mods(files)
            fresh, before = os.path.join(self.root, "update.partial"), os.path.join(self.root, "before-update")
            _remove_tree(fresh)
            changed = []
            try:
                for name, content in files.items():
                    old = os.path.join(self.root, *name.split("/"))
                    if os.path.isfile(old):
                        with open(old, "rb") as f:
                            if f.read() == content:
                                continue
                    path = os.path.join(fresh, *name.split("/"))
                    os.makedirs(os.path.dirname(path), exist_ok=True)
                    with open(path, "wb") as f:
                        f.write(content)
                    changed.append(name)
                _remove_tree(before)
                os.makedirs(before)
                done = []
                try:
                    for name in changed:
                        old, new, kept = (os.path.join(top, *name.split("/")) for top in (self.root, fresh, before))
                        os.makedirs(os.path.dirname(old), exist_ok=True)
                        there = os.path.isfile(old)
                        if there:
                            os.makedirs(os.path.dirname(kept), exist_ok=True)
                            shutil.copy2(old, kept)
                            os.chmod(new, stat.S_IMODE(os.stat(old).st_mode) | stat.S_IWRITE)
                            os.chmod(old, stat.S_IWRITE | stat.S_IREAD)
                        os.replace(new, old)
                        done.append((old, kept if there else None))
                except OSError as error:
                    for old, kept in reversed(done):  # all of it or nothing
                        if kept:
                            shutil.copy2(kept, old)
                        else:
                            os.remove(old)
                    raise LauncherError("The update could not be written, so nothing was changed. (%s)" % error)
            finally:
                _remove_tree(fresh)
            self.data["updated"] = news["version"]
            self.save()
        return news["version"]

    @staticmethod
    def _read_release(content, version):
        """The files of a release that belong into the mod loader's folder: {name: content}."""
        files = {}
        try:
            with zipfile.ZipFile(io.BytesIO(content)) as z:
                for info in z.infolist():
                    name = info.filename.partition("/")[2]  # everything is in one folder, named after the release
                    if info.is_dir() or name.endswith(".command") and sys.platform != "darwin" or not any(name == p or p.endswith("/") and name.startswith(p) for p in UPDATE_PARTS):
                        continue
                    if any(part in ("", ".", "..") or re.search(r'[\\:*?"<>|]', part) for part in name.split("/")):
                        raise LauncherError("The update is damaged. Nothing was changed.")
                    files[name] = z.read(info)
            for name in ("core.py", "home.py", "launcher.py"):
                compile(files[name], name, "exec")
            if not files["loader/home.html"] or ('\nVERSION = "%s"' % version).encode() not in files["core.py"].replace(b"\r", b""):
                raise KeyError
        except (zipfile.BadZipFile, KeyError, SyntaxError, ValueError, zlib.error, EOFError):
            raise LauncherError("The update is incomplete. Nothing was changed.")
        return files

    def _wanted_mods(self, files):
        """Leave out mods the player deleted, and those that are here in the same or a newer version."""
        mine, deleted = {m["file"]: m for m in self.mods()}, self.data.get("deleted", [])
        leave = []
        for name in files:
            if name.startswith("mods/") and name.count("/") == 1 and name.endswith(".js"):
                file = name[5:]
                new = _number(_mod_info(file, files[name][:2000].decode("utf-8", "replace")).get("version"))
                old = _number(mine[file].get("version")) if file in mine else None
                if file in deleted and file not in mine or new and old and new <= old:
                    leave.append(name[:-3])
        return {n: c for n, c in files.items() if not any(n.startswith((stem + ".", stem + "/")) for stem in leave)}

    # ----- a new version of IdleOn: every modpack keeps its own until the player wants the new one -----
    def _known(self, path):
        """game_info, but the file is only read again when it has changed."""
        file, cache = _game_file(path), self.data.setdefault("games", {})
        mark = _mark(file)
        old = cache.get(path)
        if not old or old["mark"] != mark:
            info = game_info(path)
            with self.lock:
                for gone in [p for p in cache if not os.path.exists(p)]:
                    del cache[gone]
                old = cache[path] = dict(info, mark=mark)
                self.save()
        return old

    def _newest(self):
        """The newest IdleOn on this computer: (path, info), or None."""
        best = None
        for path in dict.fromkeys([self.data["source"]] + list(find_games())):
            try:
                if not path or not os.path.exists(path):
                    continue
                path = os.path.normpath(path)
                info = self._known(path)
            except (LauncherError, OSError):  # Steam is just writing it, or it is something else
                continue
            if not best or (info["version"], info["time"]) > (best[1]["version"], best[1]["time"]):
                best = (path, info)
        return best

    def _best_source(self):
        """Where a new copy comes from: the chosen game, or a newer version if there is one."""
        best = self._newest()
        if best and best[1]["ok"]:
            self.data["source"] = best[0]
        return self.data["source"]

    def _age(self, name):
        """From when the modpack's game is: a small update doesn't change the version number, only the date."""
        pack = self.data["modpacks"][name]
        if "game_time" not in pack:  # made before this was written down: the files the mods never touch still tell
            game = os.path.join(self._dist(name), "static", "game")
            pack["game_time"] = int(max((os.path.getmtime(e.path) for e in os.scandir(game)
                                         if e.is_file() and e.name not in ("index.html", "N.js")), default=0)
                                    or os.path.getmtime(os.path.join(game, "N.js")))
        return pack["game_time"]

    def _dist(self, name):
        return os.path.join(self.instance_path(name), "distBuild")

    def _save_before(self, name):
        return os.path.join(self.saves_dir, name + ".before-update.json")

    def look_for_updates(self):
        """Fills self.updates: {modpack: the newer IdleOn}. Reading a game takes a moment, so this runs in the background."""
        best, found = self._newest(), {}
        for name, pack in list(self.data["modpacks"].items()):
            dist = self._dist(name)
            try:
                if not best or not os.path.isfile(_game_file(dist)):
                    continue  # not installed yet: the first start takes the newest one anyway
                mine = self._known(dist)
                age = self._age(name)
            except (LauncherError, OSError):
                continue
            info = best[1]
            # the same number but other code is a small update
            if info["id"] != mine["id"] and (info["version"] > mine["version"] or
                                             info["version"] == mine["version"] and info["time"] > age):
                found[name] = {"id": info["id"], "from": mine["version"], "to": info["version"], "ok": info["ok"],
                               "kept": pack.get("keep") == info["id"]}
        self.updates = found
        return found

    def keep_version(self, name):
        """The player doesn't want this version: say nothing until there is another one."""
        self.instance_path(name)
        if name in self.updates:
            self.data["modpacks"][name]["keep"] = self.updates[name]["id"]
            self.updates[name]["kept"] = True
            self.save()

    def _copy_game(self, source, dist):
        """Copy the game next to dist, complete or not at all."""
        partial = dist + ".partial"
        _remove_tree(partial)
        try:
            if source.lower().endswith(".asar"):
                _unpack_asar(source, partial)
            else:
                shutil.copytree(source, partial)
            check_source(partial)
        except BaseException:
            _remove_tree(partial)
            raise
        return partial

    def update_game(self, name):
        """Give a modpack the newest IdleOn. Its save is a file of its own and isn't touched; the old game stays for going back."""
        if name == self.current:
            raise LauncherError("Close the game first.")
        best = self._newest()
        if not best:
            raise LauncherError(NOT_FOUND)
        if not best[1]["ok"]:
            raise LauncherError("This IdleOn version is not supported yet. The mod loader needs an update. "
                                "Your modpack keeps working as it is.")
        dist, pack = self._dist(name), self.data["modpacks"][name]
        before, tmp, mine = self._save_before(name), self._save_before(name) + ".tmp", None
        if os.path.isfile(_game_file(dist)):
            mine = dict(self._known(dist), age=self._age(name))
        keep_old = bool(mine) and mine["id"] != best[1]["id"]  # a fresh copy of the same version needs no way back
        partial = self._copy_game(best[0], dist)
        self.backup(name)
        if keep_old and os.path.isfile(self.save_path(name)):
            with _SAVE_LOCK:
                shutil.copyfile(self.save_path(name), tmp)
        self._swap(name, partial, keep_old)
        if keep_old:
            if os.path.isfile(tmp):
                os.replace(tmp, before)
            elif os.path.isfile(before):
                os.remove(before)
            pack["old"] = {"version": mine["version"], "time": int(time.time()), "age": mine["age"]}
        pack.pop("keep", None)
        pack["game_time"] = best[1]["time"]
        self.data["source"] = best[0]
        self.updates.pop(name, None)
        self.save()
        return best[1]["version"]

    def _swap(self, name, new, keep_old):
        """new becomes the modpack's game. If Windows doesn't let go of a file, everything stays as it was."""
        dist, old = self._dist(name), self._dist(name) + ".old"
        stamp = os.path.join(self.instance_path(name), "installed.json")
        try:
            if os.path.isdir(dist):
                aside = dist + ".aside"
                _remove_tree(aside)
                os.rename(dist, aside)
                try:
                    os.rename(new, dist)
                except OSError:
                    os.rename(aside, dist)
                    raise
                if keep_old:
                    _remove_tree(old)
                    os.rename(aside, old)
                else:
                    _remove_tree(aside)
            else:
                os.rename(new, dist)
        except OSError:
            raise LauncherError("Windows is still using the game's files. Close the game, wait a moment and try again. Nothing was changed.")
        if os.path.isfile(stamp):
            os.remove(stamp)  # the next start prepares the new copy for the mods

    def go_back(self, name, old_save):
        """Back to the IdleOn from before the update, with the save of today or the one from then."""
        if name == self.current:
            raise LauncherError("Close the game first.")
        old, before = self._dist(name) + ".old", self._save_before(name)
        if not os.path.isdir(old):
            raise LauncherError("The old version is gone.")
        self.backup(name)
        self._swap(name, old, keep_old=False)
        pack = self.data["modpacks"][name]
        if old_save and os.path.isfile(before):
            with _SAVE_LOCK:
                shutil.copyfile(before, self.save_path(name))
            pack["edited"] = True  # the game must drop its own quick save, see FRESH_PATH
        if os.path.isfile(before):
            os.remove(before)
        pack["game_time"] = pack.pop("old", {}).get("age", 0)
        best = self._newest()
        if best:
            pack["keep"] = best[1]["id"]  # don't offer the same update again right away
        self.save()
        self.look_for_updates()

    def prepare(self, name):
        """Install the modpack as a game of its own. After that a start copies nothing:
        only what changed since (a mod that was updated, ticked or unticked) is replaced."""
        dist = os.path.join(self.instance_path(name), "distBuild")
        chosen, wanted = self._wanted(name)
        stamp_file = os.path.join(self.instance_path(name), "installed.json")
        stamp = {"version": INSTALL_VERSION, "mods": chosen, "files": {k: _mark(v) for k, v in wanted.items()}}
        if self._installed(dist, stamp_file, stamp):
            return dist
        if os.path.isfile(stamp_file):
            os.remove(stamp_file)  # an install that is cut off halfway is done again next time
        if not os.path.isdir(dist) and os.path.isdir(dist + ".aside"):
            os.rename(dist + ".aside", dist)  # an update that was cut off in the middle
        if not os.path.isdir(dist):
            if not os.path.exists(self.data["source"] or "") and not self.find_source():
                raise LauncherError(NOT_FOUND)
            source = self._best_source()
            check_source(source)
            real_source = os.path.realpath(source)
            if os.path.realpath(self.instances_dir).startswith(real_source + os.sep):
                raise LauncherError("The mod loader must not be inside the game folder.")
            os.rename(self._copy_game(source, dist), dist)
            with self.lock:
                self.data["modpacks"][name]["game_time"] = int(os.path.getmtime(_game_file(source)))
                self.save()
        check_source(dist)
        game = os.path.join(dist, "static", "game")

        loader_dir = os.path.join(game, "modloader")
        os.makedirs(os.path.join(loader_dir, "mods"), exist_ok=True)
        for folder, _, files in os.walk(loader_dir, topdown=False):  # mods that are switched off or gone
            for file in files:
                path = os.path.join(folder, file)
                if os.path.relpath(path, game).replace(os.sep, "/") not in wanted:
                    os.chmod(path, stat.S_IWRITE | stat.S_IREAD)
                    os.remove(path)
            if folder != loader_dir and os.path.basename(folder) != "mods" and not os.listdir(folder):
                os.rmdir(folder)
        for inside, path in wanted.items():
            target = os.path.join(game, *inside.split("/"))
            if inside != BRIDGE and not _same(path, target):
                os.makedirs(os.path.dirname(target), exist_ok=True)
                if os.path.isfile(target):
                    os.chmod(target, stat.S_IWRITE | stat.S_IREAD)
                shutil.copy2(path, target)
        with open(os.path.join(loader_dir, "mods", "mods.js"), "w", encoding="utf-8") as f:
            f.write("window.IDLEON_MOD_LIST = %s;\nwindow.IDLEON_GAME_VERSION = %d;\n" %
                    (json.dumps(chosen), self._unpatch(os.path.join(game, "N.js"))))

        # the copy gets the offline fake server instead of the online connection
        bridge = os.path.join(game, "lib", "firebase.js")
        if not os.path.isfile(bridge):
            raise LauncherError("Missing static/game/lib/firebase.js in the game copy.")
        os.chmod(bridge, stat.S_IWRITE | stat.S_IREAD)
        shutil.copyfile(wanted[BRIDGE], bridge)

        index = os.path.join(game, "index.html")
        with open(index, "rb") as f:
            html = f.read()
        html = EXTERNAL.sub(b"", INJECTOR_TAG.sub(b"", html))
        html = OLD_LOCK.sub(b"", html.replace(TAG + b"\n", b"").replace(TAG, b""))
        match = re.search(rb"<script\b", html, re.I)
        if not match:
            raise LauncherError("No <script> tag in index.html.")
        with open(index, "wb") as f:
            f.write(html[:match.start()] + TAG + b"\n" + html[match.start():])
        with open(stamp_file, "w", encoding="utf-8") as f:
            json.dump(dict(stamp, game={f: _mark(os.path.join(game, f)) for f in ("index.html", "N.js")}), f, indent=1)
        return dist

    def _wanted(self, name):
        """The modpack's mods, and every file that belongs into its game: {place in the game: where it comes from}."""
        available = {m["file"] for m in self.mods()}
        chosen = [f for f in self.data["modpacks"][name]["mods"] if f in available]
        wanted = {"modloader/" + f: os.path.join(self.root, "loader", f) for f in ("loader.js", "ingame.js")}
        wanted[BRIDGE] = os.path.join(self.root, "offline", "fake-server.js")
        for file in chosen:
            wanted["modloader/mods/" + file] = os.path.join(self.mods_dir, file)
            base = os.path.join(self.mods_dir, os.path.splitext(file)[0])  # a bigger mod keeps its files in a folder of its own name
            for folder, _, files in os.walk(base):
                for f in files:
                    path = os.path.join(folder, f)
                    wanted["modloader/mods/" + os.path.relpath(path, self.mods_dir).replace(os.sep, "/")] = path
        return chosen, wanted

    @staticmethod
    def _installed(dist, stamp_file, stamp):
        game = os.path.join(dist, "static", "game")
        try:
            with open(stamp_file, encoding="utf-8") as f:
                old = json.load(f)
            marks = old.pop("game")  # the game's own files, as the install left them
            return (old == stamp and all(_mark(os.path.join(game, f)) == m for f, m in marks.items())
                    and all(os.path.isfile(os.path.join(game, *f.split("/")))
                            for f in list(stamp["files"]) + ["modloader/mods/mods.js"]))
        except (OSError, ValueError, KeyError, AttributeError):
            return False

    @staticmethod
    def _unpatch(path):
        """Prepare the copy's N.js for mods. Gives back the game's version number."""
        with open(path, "rb") as f:
            code = f.read()
        clean = _clean(code)
        if clean != code:
            os.chmod(path, stat.S_IWRITE | stat.S_IREAD)
            with open(path, "wb") as f:
                f.write(clean)
        return _game_version(clean)

    # ----- Idleon Injector (the real program) -----
    def uses_injector(self, name):
        enabled = self.data["modpacks"][name]["mods"]
        return any(m["file"] in enabled and m["needs"] == "injector" for m in self.mods())

    def injector_path(self, name):
        """Each modpack has its own injector folder: settings, pins, save copies and logs."""
        self.instance_path(name)  # checks that the modpack exists
        return os.path.join(self.root, "injector-data", name)

    def _injector_program(self):
        folder = os.path.join(self.root, "injector")
        exe = os.path.join(folder, INJECTOR_EXE)
        if os.path.isfile(exe):
            return exe
        archive = os.path.join(folder, INJECTOR_ZIP)
        parts = sorted(f for f in os.listdir(folder) if re.fullmatch(re.escape(INJECTOR_ZIP) + r"\.\d{3}", f))
        if not os.path.isfile(archive) and parts:
            with open(archive + ".tmp", "wb") as out:
                for part in parts:
                    with open(os.path.join(folder, part), "rb") as f:
                        shutil.copyfileobj(f, out)
            os.replace(archive + ".tmp", archive)
        if not os.path.isfile(archive):
            raise LauncherError("The Idleon Injector is missing. Put %s into this folder:\n%s" % (INJECTOR_ZIP, folder))
        try:
            with zipfile.ZipFile(archive) as z, z.open(INJECTOR_EXE) as f, open(exe + ".tmp", "wb") as out:
                shutil.copyfileobj(f, out)
        except (zipfile.BadZipFile, KeyError):
            raise LauncherError("%s is damaged. Download it again and put it into:\n%s" % (INJECTOR_ZIP, folder))
        os.replace(exe + ".tmp", exe)
        for file in [INJECTOR_ZIP] + parts:  # no longer needed, saves space
            if os.path.isfile(os.path.join(folder, file)):
                os.remove(os.path.join(folder, file))
        return exe

    def prepare_injector(self, name, url, browser, menu_port):
        """Make the modpack's injector folder and point its settings at the offline game."""
        folder = self.injector_path(name)
        os.makedirs(folder, exist_ok=True)
        program = self._injector_program()
        for source in (program, os.path.join(self.root, "injector", "cheats.js"),
                       os.path.join(self.root, "injector", "config.js")):
            target = os.path.join(folder, os.path.basename(source))
            if not os.path.isfile(source):
                raise LauncherError("Missing injector\\" + os.path.basename(source))
            if not os.path.isfile(target):  # one that is there may be newer: the injector can update itself
                try:
                    os.link(source, target)  # the same file twice, without using the space twice
                except OSError:
                    shutil.copy2(source, target)
        settings = {"target": "web", "webUrl": url, "browserPath": browser.replace("\\", "/"),
                    "browserUserDataDir": os.path.join(self.root, "webview-data").replace("\\", "/"),
                    "webPort": menu_port}
        path = os.path.join(folder, "config.custom.js")
        text = "exports.injectorConfig = {\n};\nexports.cheatConfig = {\n    ingameUI: true,\n};\n"
        if os.path.isfile(path):
            with open(path, encoding="utf-8") as f:
                text = f.read()
        with open(path + ".tmp", "w", encoding="utf-8") as f:
            f.write(set_injector_settings(text, settings))
        os.replace(path + ".tmp", path)
        return os.path.join(folder, INJECTOR_EXE)

    def start_injector(self, name, url, browser):
        if sys.platform == "darwin":
            raise LauncherError("The Idleon Injector only works on Windows. Untick it in this modpack, then press Play again.")
        self.wait_for_injector()
        until = time.monotonic() + 8  # a game window that was just closed needs a moment
        while not _port_free(DEBUG_PORT) and time.monotonic() < until:
            time.sleep(0.5)
        if not _port_free(DEBUG_PORT):
            raise LauncherError("Another game window or Idleon Injector is still open. Close it, then press PLAY again.")
        menu_port = next((p for p in MENU_PORTS if _port_free(p)), None)
        if menu_port is None:
            raise LauncherError("No free port for the injector's menu (8090-8099).")
        program = self.prepare_injector(name, url, browser, menu_port)
        # PyInstaller: the game window is a fresh start of the launcher's .exe, not a part of this one
        env = dict(os.environ, PYINSTALLER_RESET_ENVIRONMENT="1")
        with open(os.path.join(self.injector_path(name), "last-start.txt"), "wb") as log:
            self.injector = subprocess.Popen([program], cwd=self.injector_path(name), env=env,
                                             stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT,
                                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))

    def injector_problem(self, name):
        """What went wrong if the injector ended with an error, else None."""
        if not self.injector or self.injector.poll() in (None, 0):
            return None
        self.injector = None
        with open(os.path.join(self.injector_path(name), "last-start.txt"), encoding="utf-8", errors="replace") as f:
            return f.read()[-1200:]

    def wait_for_injector(self, seconds=10):
        """It closes itself, after saving its settings, once the game window is gone."""
        if self.injector and self.injector.poll() is None:
            try:
                self.injector.wait(seconds)
            except subprocess.TimeoutExpired:
                self.injector.kill()
                self.injector.wait()
        self.injector = None

    # ----- the menu inside the game (loader/ingame.js) -----
    def _characters(self, name):
        try:
            with open(self.save_path(name), encoding="utf-8") as f:
                names = json.load(f).get("names", [])
        except (OSError, ValueError, AttributeError):
            return []
        return [str(n) for n in names] if isinstance(names, list) else []

    def menu_state(self):
        with self.lock:
            packs = [{"name": n, "mods": p["mods"], "characters": self._characters(n)}
                     for n, p in self.data["modpacks"].items()]
            return {"current": self.current, "modpacks": packs, "mods": self.mods(), "backups": self.backups(),
                    "menu": bool(self.data.get("auto"))}  # the menu in the game is for those who skip the start window

    def menu_action(self, data):
        with self.lock:
            what, name = data["do"], data.get("name")
            if what == "create":
                return {"name": self.create_modpack(str(name))}
            if what == "delete":
                if name == self.current:
                    raise LauncherError("You are playing this modpack. Switch to another one first.")
                self.delete_modpack(name)
            elif what == "mods":
                self.instance_path(name)  # checks that the modpack exists
                known = {m["file"] for m in self.mods()}
                self.data["modpacks"][name]["mods"] = [f for f in data["mods"] if f in known]
                self.save()
            elif what == "add-mod":
                return {"file": self.add_mod_text(str(data["file"]), str(data["text"]))}
            elif what == "play":
                self.instance_path(name)
                self.next = name
            elif what == "mod-error":  # from loader/loader.js
                known = {m["file"]: m["name"] for m in self.mods()}
                list_ = self.problems.setdefault(self.current, [])
                problem = {"file": str(data["file"]), "text": str(data["text"])[:3000]}
                problem["name"] = known.get(problem["file"])
                if self.current and problem["name"] and problem not in list_ and len(list_) < 20:
                    list_.append(problem)
            elif what == "game-error":  # from loader/loader.js: kept for finding out later what it was
                path = os.path.join(self.root, "game-errors.txt")
                old = ""
                if os.path.isfile(path):
                    with open(path, encoding="utf-8", errors="replace") as f:
                        old = f.read()[-60000:]
                with open(path, "w", encoding="utf-8") as f:
                    f.write(old + time.strftime("%Y-%m-%d %H:%M:%S ") + str(self.current) + "\n" + str(data["text"])[:3000] + "\n\n")
            elif what == "portraits":  # from loader/ingame.js
                self.keep_portraits(data["pictures"])
            elif what == "backup":
                self.backup()
            elif what == "read-backup":
                if data["file"] not in self.backups():
                    raise LauncherError("That backup is gone.")
                with open(os.path.join(self.saves_dir, "backups", data["file"]), encoding="utf-8") as f:
                    return {"text": f.read()}
            elif what == "export":
                return {"file": self.export(str(data["text"]))}
            else:
                raise LauncherError("Unknown action.")
            return {}

    def add_mod_text(self, file, text):
        name = self._mod_name(file)
        with open(os.path.join(self.mods_dir, name), "x", encoding="utf-8", newline="") as f:
            f.write(text)
        return name

    def backups(self, name=None):
        """A modpack's save backups (the current one's), newest first."""
        name, folder = name or self.current, os.path.join(self.saves_dir, "backups")
        if not name or not os.path.isdir(folder):
            return []
        mine = re.compile(re.escape(name) + r" \d{4}-\d\d-\d\d \d\d-\d\d-\d\d\.json")
        return sorted((f for f in os.listdir(folder) if mine.fullmatch(f)), reverse=True)

    def backup(self, name=None):
        """Keep the save as it is now, before the save editor changes it."""
        name = name or self.current
        source = self.save_path(name)
        if not os.path.isfile(source):
            return
        folder = os.path.join(self.saves_dir, "backups")
        os.makedirs(folder, exist_ok=True)
        with _SAVE_LOCK:
            shutil.copyfile(source, os.path.join(folder, name + time.strftime(" %Y-%m-%d %H-%M-%S.json")))
        for old in self.backups(name)[KEEP_BACKUPS:]:
            os.remove(os.path.join(folder, old))

    def write_save(self, name, text):
        """The save editor in the start window: a new save for a modpack that isn't being played."""
        save = json.loads(text)
        if not isinstance(save, dict) or not isinstance(save.get("names"), list) or not isinstance(save.get("data"), dict):
            raise LauncherError("This is not a save.")
        self.backup(name)
        path = self.save_path(name)
        with _SAVE_LOCK:
            with open(path + ".tmp", "w", encoding="utf-8") as f:
                f.write(text)
            os.replace(path + ".tmp", path)
        self.data["modpacks"][name]["edited"] = True  # the game must drop its own quick save, see FRESH_PATH
        self.save()

    def portrait_path(self, name, who):
        return os.path.join(self.root, "portraits", name, who.encode("utf-8").hex()[:120] + ".png")

    def keep_portraits(self, pictures):
        """Photos of the characters as they stand on the game's character screen. They stay on this computer."""
        known = self._characters(self.current) if self.current else []
        for picture in pictures[:20]:
            who, data = str(picture["name"]), base64.b64decode(picture["png"])
            if who not in known or not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > 300_000:
                continue
            path = self.portrait_path(self.current, who)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            with open(path + ".tmp", "wb") as f:
                f.write(data)
            os.replace(path + ".tmp", path)

    def export(self, text, name=None):
        name = name or self.current
        folder = os.path.join(self.root, "exports")
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, name + time.strftime(" %Y-%m-%d %H-%M-%S.json"))
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        if os.name == "nt":
            os.startfile(folder)
        elif sys.platform == "darwin":
            subprocess.Popen(["open", folder])
        return path

    # ----- local web server -----
    def start(self, name):
        dist = self.prepare(name)
        self.stop()
        port = self.data["modpacks"][name]["port"]
        until = time.monotonic() + 6  # one that is just closing needs a moment
        while True:
            try:
                self.server = _Server(("127.0.0.1", port), functools.partial(_Handler, directory=dist,
                                                                          save_file=self.save_path(name)))
                break
            except OSError:
                if time.monotonic() > until:
                    raise LauncherError("An IdleOn mod loader from before is still running in the background (port %d). "
                                        "End it in the Task Manager or restart the computer, then try again." % port)
                time.sleep(0.5)
        self.server.token = uuid.uuid4().hex
        self.server.launcher = self
        self.current, self.next, self.page_seen = name, None, False
        self.problems.pop(name, None)
        self.data["last"] = name
        self.save()
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return "http://localhost:%d/static/game/index.html" % port

    def ask_window_to_close(self):
        if self.server:
            self.server.token = ""

    def stop(self):
        self.current = None
        if self.server:
            self.server.shutdown()
            self.server.server_close()
            self.server = None


def set_injector_settings(text, settings):
    """Set entries of exports.injectorConfig in a config.custom.js, leaving everything else as it is."""
    head = re.search(r"exports\.injectorConfig\s*=\s*\{", text)
    if not head:
        return "exports.injectorConfig = {\n%s};\n%s" % (
            "".join("    %s: %s,\n" % (k, json.dumps(v)) for k, v in settings.items()), text)
    end = re.search(r"^\};?|\}\s*;", text[head.end():], re.M)
    end = head.end() + end.start() if end else len(text)
    body = text[head.end():end]
    for key in settings:
        body = re.sub(r'(?m)^[ \t]*"?%s"?:[^\n]*(?:\n|$)' % key, "", body)
    lines = "".join("    %s: %s,\n" % (k, json.dumps(v)) for k, v in settings.items())
    return text[:head.end()] + "\n" + lines + body.lstrip("\r\n") + text[end:]


def _port_free(port):
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) != 0


def _read_zip(data):
    """The files of a mod or modpack .zip by name, and its modpack.json. Only kinds of files a mod can use."""
    files, total = {}, 0
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            entries = [e for e in z.infolist() if not e.is_dir() and not e.filename.startswith("__MACOSX")]
            names = [e.filename.replace("\\", "/") for e in entries]
            if any(p in ("", ".", "..") or re.search(r'[<>:"|?*\x00-\x1f]', p) or p.split(".")[0].lower() in RESERVED
                   for n in names for p in n.split("/")):
                raise LauncherError("This .zip has a file with an unsafe name.")
            tops = {n.split("/")[0] for n in names}
            strip = ""
            if len(tops) == 1 and all("/" in n for n in names):  # everything sits in one folder
                strip = tops.pop() + "/"
            if len(entries) > 5000:
                raise LauncherError("This .zip has too many files for a mod.")
            for entry, name in zip(entries, names):
                name = name[len(strip):]
                if name != "modpack.json" and os.path.splitext(name)[1].lower() not in MOD_FILES:
                    continue
                total += entry.file_size
                if total > MAX_PACKAGE:
                    raise LauncherError("This .zip is too big for a mod.")
                files[name] = z.read(entry)
    except (zipfile.BadZipFile, RuntimeError, NotImplementedError, EOFError):
        raise LauncherError("This .zip is damaged or locked with a password.")
    pack = None
    if "modpack.json" in files:
        try:
            pack = json.loads(files.pop("modpack.json").decode("utf-8"))
        except ValueError:
            pack = {}
        if not isinstance(pack, dict):
            pack = {}
    if any(n.startswith("mods/") for n in files):
        files = {n[5:]: c for n, c in files.items() if n.startswith("mods/")}
    return files, pack


class _Server(ThreadingHTTPServer):
    daemon_threads = True
    # On Windows, address reuse would let two programs share one port.
    allow_reuse_address = os.name != "nt"

    def handle_error(self, request, client_address):
        pass  # a page that closes in the middle of a download is normal


class _Handler(SimpleHTTPRequestHandler):
    extensions_map = dict(SimpleHTTPRequestHandler.extensions_map, **{
        ".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".json": "application/json"})

    def __init__(self, *args, save_file=None, **kwargs):
        self.save_file = save_file
        super().__init__(*args, **kwargs)

    def _save_allowed(self):
        # only this game page: right host name, plus a header other websites cannot send
        port = self.server.server_address[1]
        hosts = ("localhost:%d" % port, "127.0.0.1:%d" % port)
        return self.headers.get("Host") in hosts and self.headers.get("X-IdleOn-Offline") == "1"

    def _reply(self, code, body=b""):
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == ALIVE_PATH:  # the game window closes itself when this stops or changes
            return self._reply(200, json.dumps(self.server.token).encode())
        if self.path == FRESH_PATH:
            pack = self.server.launcher.data["modpacks"].get(self.server.launcher.current, {})
            edited = pack.pop("edited", False)
            if edited:
                self.server.launcher.save()
            return self._reply(200, b"1" if edited else b"0")
        if self.path == STATE_PATH:
            if not self._save_allowed():
                return self._reply(403)
            return self._reply(200, json.dumps(self.server.launcher.menu_state()).encode())
        if self.path != SAVE_PATH:
            self.server.launcher.page_seen = True
            return super().do_GET()
        if not self._save_allowed():
            return self._reply(403)
        if not os.path.isfile(self.save_file):
            return self._reply(200, b"{}")
        with open(self.save_file, "rb") as f:
            self._reply(200, f.read())

    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        if self.path not in (SAVE_PATH, ACTION_PATH) or not self._save_allowed() or not 0 < length <= 50_000_000:
            return self._reply(403)
        body = self.rfile.read(length)
        try:
            data = json.loads(body)
        except ValueError:
            return self._reply(400)
        if self.path == ACTION_PATH:
            try:
                answer = self.server.launcher.menu_action(data)
            except (LauncherError, OSError, KeyError, TypeError, ValueError) as error:
                answer = {"error": str(error) if isinstance(error, (LauncherError, OSError)) else "That did not work."}
            return self._reply(200, json.dumps(answer).encode())
        with _SAVE_LOCK:
            tmp = self.save_file + ".tmp"
            with open(tmp, "wb") as f:
                f.write(body)
            if os.path.isfile(self.save_file):
                os.replace(self.save_file, self.save_file + ".bak")
            os.replace(tmp, self.save_file)
        self._reply(200, b"{}")

    def end_headers(self):
        self.send_header("Content-Security-Policy", CSP)
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, *args):
        pass
