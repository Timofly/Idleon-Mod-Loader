"""The launcher's start window: its little web server and everything its buttons do. The page is loader/home.html."""
import json, os, re, subprocess, sys, threading, time, urllib.parse, uuid, zlib
from http.server import BaseHTTPRequestHandler
import core

# the game's own scenery that looks good behind the characters, by its number in the game (28 is the character screen)
SCENERY = (28, 27, 5, 10, 6, 14, 9, 15, 13, 23, 16, 17, 18, 19, 7, 8, 21, 22, 24, 25, 26, 29, 30, 31, 32, 33, 37, 38, 39, 40, 41)
FIRST_CHOICE = (28, 27, 14, 16, 24, 8, 32, 9, 22, 29, 15)
# where a picture lies in lib/default.pak: Lime's list of its packed files is a text in N.js
PACKED = re.compile(rb"i(\d+)R\d+[a-z]*R\d+R\d+R\d+y\d+:assets%2Fdata%2F(\d+)bg\.pngR\d+i(\d+)")
LOOKS = ("injector", "pixel")  # the first one is what a new launcher starts with
TYPES = {".woff2": "font/woff2", ".png": "image/png", ".js": "text/javascript; charset=utf-8"}
CSP = ("default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; "
       "font-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'")


class Home:
    """open_game(url) opens the game's window and returns its process; window has show(), hide() and close()."""

    def __init__(self, launcher, open_game, exe="", window=None):
        self.launcher, self.open_game, self.exe, self.window = launcher, open_game, exe, window
        self.phase = "idle"      # idle, starting, playing
        self.playing = None      # the modpack
        self.error = None        # {"title", "text"}: why the last start failed
        self.game = None         # the game window's process, when the injector doesn't own it
        self.waiting = {}        # packages that were dropped, until the player says yes
        self.characters = {}     # modpack: (save file as it was, its characters)
        self.began = None
        self.auto = False        # started without the start window: closing the game closes everything
        self.done = False
        self.restart = False     # an update was installed: close this window and start again
        self.updated = launcher.data.pop("updated", None)
        if self.updated:
            launcher.save()
        self.busy, self.ending = threading.Lock(), threading.Lock()
        self.scenery = {}        # number: (where, length) in the game's archive
        self.archive = None      # (file, where the archive starts in it)
        launcher.first_pack()

    # ----- the game's own backgrounds, read from the copy on this computer -----
    def find_scenery(self):
        """Takes a moment, so it runs in the background."""
        launcher = self.launcher
        places = [os.path.join(launcher.instances_dir, n, "distBuild") for n in launcher.data["modpacks"]]
        if not launcher.data["source"]:
            launcher.find_source()
        for place in [launcher.data["source"]] + places:
            try:
                if place.lower().endswith(".asar"):
                    with open(place, "rb") as f:
                        files = dict(core._asar_files(f))
                        start, size = files["static/game/N.js"]
                        f.seek(start)
                        code = f.read(size)
                    archive = place, files["static/game/lib/default.pak"][0]
                else:
                    game = os.path.join(place, "static", "game")
                    with open(os.path.join(game, "N.js"), "rb") as f:
                        code = f.read()
                    archive = os.path.join(game, "lib", "default.pak"), 0
                found = {int(m[2]): (int(m[1]), int(m[3])) for m in PACKED.finditer(code)}
                self.archive, self.scenery = archive, {n: found[n] for n in SCENERY if n in found}
                if self.scenery and self.background(next(iter(self.scenery))):
                    return
            except (OSError, KeyError, core.LauncherError):
                pass
            self.scenery = {}

    def background(self, number):
        if number not in self.scenery:
            return None
        start, size = self.scenery[number]
        try:
            with open(self.archive[0], "rb") as f:
                f.seek(self.archive[1] + start)
                data = f.read(size)
            data = zlib.decompress(data, 31) if data[:2] == b"\x1f\x8b" else data
        except (OSError, zlib.error):
            return None
        return data if data.startswith(b"\x89PNG") else None

    def chosen_background(self, name):
        number = self.launcher.data["modpacks"][name].get("background")
        if number in self.scenery:
            return number
        choice = [n for n in FIRST_CHOICE if n in self.scenery]
        if not choice:
            return None
        return choice[list(self.launcher.data["modpacks"]).index(name) % len(choice)]

    # ----- what the page shows -----
    def state(self):
        launcher = self.launcher
        with launcher.lock:
            packs = []
            for name, pack in launcher.data["modpacks"].items():
                picture = self.picture(name)
                people = [dict(c, photo=photo_time(launcher.portrait_path(name, c["name"]))) for c in self.read_characters(name)]
                packs.append({"name": name, "mods": pack["mods"], "characters": people,
                              "played": pack.get("played"), "time": pack.get("time", 0),
                              "background": self.chosen_background(name), "picture": int(os.path.getmtime(picture)) if picture else None,
                              "problems": launcher.problems.get(name, []), "update": launcher.updates.get(name), "old": pack.get("old")})
            last = launcher.data.get("last")
            return {"backgrounds": list(self.scenery), "phase": self.phase, "playing": self.playing, "error": self.error, "modpacks": packs,
                    "last": last if last in launcher.data["modpacks"] else None, "mods": launcher.mods(),
                    "auto": bool(launcher.data.get("auto")), "look": self.look(), "source": launcher.data["source"],
                    "version": core.VERSION, "release": launcher.release(), "releases": launcher.data.get("releases", True),
                    "updated": self.updated if self.updated == core.VERSION else None, "restart": self.restart}

    def read_characters(self, name):
        path = self.launcher.save_path(name)
        try:
            mark = core._mark(path)
            if self.characters.get(name, (None,))[0] == mark:
                return self.characters[name][1]
            with open(path, encoding="utf-8") as f:
                save = json.load(f)
            found = []
            for i, who in enumerate(save.get("names", [])):
                levels = save.get("data", {}).get("Lv0_%d" % i)
                if isinstance(levels, str):
                    levels = json.loads(levels)
                level = levels[0] if isinstance(levels, list) and levels else 0
                found.append({"name": str(who), "level": int(level) if isinstance(level, (int, float)) else 0})
        except (OSError, ValueError, AttributeError, TypeError):
            return []
        self.characters[name] = (mark, found)
        return found

    def picture(self, name):
        path = os.path.join(self.launcher.root, "pictures", name + ".png")
        return path if os.path.isfile(path) else None

    def look(self):
        look = self.launcher.data.get("look")
        return look if look in LOOKS else LOOKS[0]

    # ----- buttons -----
    def action(self, data):
        what, name, launcher = data["do"], data.get("name"), self.launcher
        if what == "play":
            self.play(name)
        elif what == "stop":
            self.end()
        elif what == "come-back":
            self.called, self.shown = True, True
            if self.window:
                self.window.show()
            return {"back": True}
        elif what == "forget-error":
            self.error = None
            launcher.problems.pop(name, None)
        elif what in ("create", "mods"):
            return launcher.menu_action(data)
        elif what == "delete":
            self.not_playing(name)
            launcher.delete_modpack(name)
            launcher.problems.pop(name, None)
            if self.picture(name):
                os.remove(self.picture(name))
            launcher.first_pack()
        elif what == "delete-save":
            self.not_playing(name)
            launcher.delete_save(name)
        elif what in ("update-game", "go-back"):
            self.not_playing(name)
            launcher.instance_path(name)  # checks that the modpack exists
            if not self.busy.acquire(timeout=10):
                raise core.LauncherError("One moment, the mod loader is still busy.")
            try:
                if what == "update-game":
                    return {"version": launcher.update_game(name)}
                launcher.go_back(name, bool(data.get("save")))
            finally:
                self.busy.release()
        elif what == "update-loader":
            if self.phase != "idle":
                raise core.LauncherError("Close the game first.")
            if not self.busy.acquire(timeout=10):
                raise core.LauncherError("One moment, the mod loader is still busy.")
            try:
                version = launcher.install_release()
                self.restart = True
                return {"version": version}
            finally:
                self.busy.release()
        elif what == "skip-loader":
            launcher.skip_release()
        elif what == "look-for-release":
            return {"release": launcher.look_for_release()}
        elif what == "releases":
            launcher.data["releases"] = bool(data["on"])
            launcher.save()
        elif what == "keep-version":
            launcher.keep_version(name)
        elif what == "delete-mod":
            self.not_playing(self.playing)
            launcher.delete_mod(str(data["file"]))
        elif what == "install":
            package = self.waiting.pop(data["token"], None)
            if not package:
                raise core.LauncherError("Drop the file again.")
            return {"name": launcher.install_package(package, name)}
        elif what == "cancel":
            self.waiting.pop(data["token"], None)
        elif what == "export":
            path, left_out = launcher.export_pack(name, bool(data.get("launcher")))
            show_file(path)
            return {"file": path, "size": os.path.getsize(path), "leftOut": left_out}
        elif what == "read-save":
            try:
                with open(launcher.save_path(name), encoding="utf-8") as f:
                    text = f.read()
            except FileNotFoundError:
                text = "{}"
            return {"text": text, "backups": launcher.backups(name)}
        elif what == "write-save":
            self.not_playing(name)
            launcher.write_save(name, str(data["text"]))
        elif what == "read-backup":
            if data["file"] not in launcher.backups(name):
                raise core.LauncherError("That backup is gone.")
            with open(os.path.join(launcher.saves_dir, "backups", data["file"]), encoding="utf-8") as f:
                return {"text": f.read()}
        elif what == "export-save":
            return {"file": launcher.export(str(data["text"]), name)}
        elif what == "auto":
            launcher.data["auto"] = bool(data["on"])
            launcher.save()
        elif what == "look":
            if data["look"] not in LOOKS:
                raise core.LauncherError("Unknown look.")
            launcher.data["look"] = data["look"]
            launcher.save()
        elif what == "find-game":
            if not launcher.find_source():
                raise core.LauncherError(core.NOT_FOUND)
            self.find_scenery()
        elif what == "background":
            launcher.instance_path(name)  # checks that the modpack exists
            if data["number"] not in self.scenery:
                raise core.LauncherError("This background is not in your game.")
            launcher.data["modpacks"][name]["background"] = data["number"]
            launcher.save()
            if self.picture(name):
                os.remove(self.picture(name))
        elif what == "mods-folder":
            open_folder(launcher.mods_dir)
        else:
            raise core.LauncherError("Unknown action.")
        return {}

    def not_playing(self, name):
        if name is not None and name == self.playing:
            raise core.LauncherError("Close the game first.")

    def drop(self, file, data):
        package = self.launcher.read_package(file, data)
        token = uuid.uuid4().hex
        self.waiting = {token: package}
        return {"token": token, "file": file, "pack": str(package["pack"].get("name", "Modpack")) if package["pack"] is not None else None,
                "mods": [{k: v for k, v in m.items() if k != "files"} for m in package["mods"]]}

    def set_picture(self, name, data):
        self.launcher.instance_path(name)  # checks that the modpack exists
        if not data.startswith(b"\x89PNG\r\n\x1a\n") or len(data) > 5_000_000:
            raise core.LauncherError("This picture can't be used.")
        folder = os.path.join(self.launcher.root, "pictures")
        os.makedirs(folder, exist_ok=True)
        with open(os.path.join(folder, name + ".png"), "wb") as f:
            f.write(data)

    # ----- the game -----
    def play(self, name):
        launcher = self.launcher
        launcher.instance_path(name)  # checks that the modpack exists
        if not self.busy.acquire(timeout=10):  # looking for updates takes a second
            return
        self.phase, self.playing, self.error, self.called = "starting", name, None, False

        def work():
            try:
                self.close_game()
                url = launcher.start(name)
                if launcher.uses_injector(name):
                    launcher.start_injector(name, url, self.exe)
                else:
                    self.game = self.open_game(url)
                self.phase, self.began = "playing", time.time()
            except Exception as error:
                launcher.stop()
                self.fail("“%s” could not start" % name, str(error) or type(error).__name__)
            finally:
                self.busy.release()
        threading.Thread(target=work, daemon=True).start()

    def fail(self, title, text):
        self.phase, self.playing = "idle", None
        self.error, self.auto = {"title": title, "text": text}, False
        self.show(True)

    def watch(self):
        """Called again and again: hides the start window while the game is open and brings it back afterwards."""
        launcher = self.launcher
        if self.phase != "playing":
            return
        if launcher.next:
            name = launcher.next
            self.count_time()
            return self.play(name)
        name, problem = self.playing, launcher.injector_problem(self.playing)
        if problem:
            self.count_time()
            launcher.stop()
            return self.fail("The Idleon Injector stopped", problem)
        process = launcher.injector or self.game
        if process is not None and process.poll() is not None:
            self.end()
            if self.auto and not launcher.problems.get(name):
                self.done = True
                if self.window:
                    self.window.close()
            else:
                self.show(True)
        elif launcher.page_seen and not self.called:
            self.show(False)

    def end(self):
        with self.ending:  # the button and the watch can notice the end at the same time
            if self.phase != "playing":
                return
            self.count_time()
            self.close_game()
            self.phase, self.playing = "idle", None

    def count_time(self):
        pack = self.launcher.data["modpacks"].get(self.playing)
        if self.began and pack is not None:
            pack["played"], pack["time"] = int(time.time()), pack.get("time", 0) + int(time.time() - self.began)
            self.launcher.save()
        self.began = None

    def close_game(self):
        self.launcher.ask_window_to_close()
        if self.game is not None and self.game.poll() is None:
            self.game.terminate()
            self.game.wait()
        self.game = None
        self.launcher.wait_for_injector()
        self.launcher.stop()

    shown = True
    called = False  # the player asked for the start window while the game is open: it stays

    def show(self, on):
        if self.window and on != self.shown:
            (self.window.show if on else self.window.hide)()
        self.shown = on

    def run(self):
        """In the background, as long as the window is open."""
        self.find_scenery()
        looked = 0
        threading.Thread(target=self.watch_releases, daemon=True).start()
        while not self.done:
            try:
                self.watch()
                if self.restart:
                    time.sleep(1)  # the page still gets its answer
                    self.done = True
                    self.window.close()
                    return
                if self.phase == "idle" and time.monotonic() - looked > 30:  # Steam may update IdleOn while this window is open
                    looked = time.monotonic()
                    if self.busy.acquire(blocking=False):
                        try:
                            self.launcher.look_for_updates()
                        finally:
                            self.busy.release()
            except Exception as error:  # the watch must go on, whatever a file or a process does
                self.error = {"title": "Something went wrong", "text": str(error)}
            time.sleep(0.3)

    def watch_releases(self):
        """Ask GitHub at the start and every few hours. Without internet nothing happens."""
        while not self.done:
            if self.launcher.data.get("releases", True):
                try:
                    self.launcher.look_for_release()
                except (core.LauncherError, OSError):
                    pass
            time.sleep(6 * 3600)

    # ----- the page's server -----
    def serve(self):
        self.key = uuid.uuid4().hex
        self.server = core._Server(("127.0.0.1", 0), type("Page", (_Page,), {"home": self}))
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.url = "http://127.0.0.1:%d/" % self.server.server_address[1]
        return self.url

    def quit(self):
        self.done = True
        if self.phase == "playing":
            self.count_time()
        self.close_game()


def photo_time(path):
    return int(os.path.getmtime(path)) if os.path.isfile(path) else None


def show_file(path):
    if os.name == "nt":
        subprocess.Popen('explorer /select,"%s"' % os.path.normpath(path))
    elif sys.platform == "darwin":
        subprocess.Popen(["open", "-R", path])


def open_folder(path):
    if os.name == "nt":
        os.startfile(path)
    elif sys.platform == "darwin":
        subprocess.Popen(["open", path])


class _Page(BaseHTTPRequestHandler):
    home = None

    def reply(self, code, body=b"", kind="application/json", keep="no-store"):
        self.send_response(code)
        for key, value in (("Content-Type", kind), ("Content-Length", str(len(body))), ("Cache-Control", keep),
                           ("Content-Security-Policy", CSP), ("X-Content-Type-Options", "nosniff")):
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def file(self, path):
        if not path or not os.path.isfile(path):
            return self.reply(404)
        with open(path, "rb") as f:
            self.reply(200, f.read(), TYPES[os.path.splitext(path)[1]])

    def local(self):
        return self.headers.get("Host") == "127.0.0.1:%d" % self.server.server_address[1]

    def do_GET(self):
        home, path = self.home, urllib.parse.unquote(self.path.split("?")[0])
        root = home.launcher.root
        if not self.local():
            return self.reply(403)
        if path == "/":
            with open(os.path.join(root, "loader", "home.html"), encoding="utf-8") as f:
                return self.reply(200, f.read().replace("{{KEY}}", home.key).replace("{{LOOK}}", home.look()).encode("utf-8"), "text/html; charset=utf-8")
        if path == "/state":
            if self.headers.get("X-Key") != home.key:
                return self.reply(403)
            return self.reply(200, json.dumps(home.state()).encode())
        kind, _, name = path[1:].partition("/")
        if re.search(r'[\\/:]', name):
            return self.reply(404)
        if kind == "font" and name in ("pixelify.woff2", "figtree.woff2", "geist.woff2"):
            return self.file(os.path.join(root, "loader", "fonts", name))
        if path == "/editor.js":
            return self.file(os.path.join(root, "loader", "ingame.js"))
        if kind == "portrait":
            modpack, _, who = name.partition("|")
            if modpack in home.launcher.data["modpacks"]:
                return self.file(home.launcher.portrait_path(modpack, who))
        if kind == "background" and name.isdigit():
            data = home.background(int(name))
            return self.reply(200, data, "image/png", "max-age=3600") if data else self.reply(404)
        if kind == "picture" and name in home.launcher.data["modpacks"]:
            return self.file(home.picture(name))
        self.reply(404)

    def do_POST(self):
        home, length = self.home, int(self.headers.get("Content-Length") or 0)
        if not self.local() or self.headers.get("X-Key") != home.key or not 0 < length <= core.MAX_PACKAGE:
            self.close_connection = True
            return self.reply(403)
        body = self.rfile.read(length)
        name = urllib.parse.unquote(self.headers.get("X-Name", ""))
        try:
            if self.path == "/drop":
                answer = home.drop(name, body)
            elif self.path == "/picture":
                answer = home.set_picture(name, body) or {}
            else:
                answer = home.action(json.loads(body))
        except (core.LauncherError, OSError) as error:
            answer = {"error": str(error)}
        except (KeyError, TypeError, ValueError):
            answer = {"error": "That did not work."}
        self.reply(200, json.dumps(answer).encode())

    def log_message(self, *args):
        pass
