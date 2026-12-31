"""IdleOn Mod Loader - window."""
import json, os, queue, subprocess, sys, threading, time, urllib.parse, urllib.request, webbrowser
try:
    import tkinter as tk
    from tkinter import filedialog, messagebox, simpledialog, ttk
except ImportError:  # some Pythons on a Mac come without it: only the old window needs it
    tk = None
import core

# as an .exe the data folders (mods, saves, ...) are next to the .exe
FROZEN = getattr(sys, "frozen", False)
ROOT = os.path.dirname(os.path.abspath(sys.executable if FROZEN else __file__))
RUNNING = os.path.join(ROOT, "running.json")  # how a second start finds the first one


def game_window(url, debug_port=None):
    """The game in its own window (runs as a second process of this program)."""
    import webview
    if debug_port:
        webview.settings["REMOTE_DEBUGGING_PORT"] = debug_port  # how the injector reaches the game
    # fullscreen is remembered, because switching modpacks opens a new window
    marker = os.path.join(ROOT, "fullscreen.on")

    class Api:
        def toggle_fullscreen(self):  # F11, see loader/ingame.js
            window.toggle_fullscreen()
            if os.path.exists(marker):
                os.remove(marker)
            else:
                open(marker, "w").close()

    window = webview.create_window("IdleOn (offline, modded)", url, width=1280, height=800, js_api=Api(),
                                   fullscreen=os.path.exists(marker), background_color="#000000")
    watch = threading.Thread(target=close_with_launcher, args=(window, url), daemon=True)
    webview.start(watch.start, private_mode=False,
                  storage_path=os.path.join(ROOT, "webview-data"), debug="--debug" in sys.argv)
    os._exit(0)  # the window is closed: nothing may keep this program open, or the next start finds it still running


def close_with_launcher(window, url):
    """Close the game window when the launcher stops the game or is closed."""
    address = urllib.parse.urljoin(url, core.ALIVE_PATH)
    first, missed = None, 0
    while missed < 3:
        try:
            with urllib.request.urlopen(address, timeout=3) as r:
                token = r.read()
            missed = 0
            first = first or token
            if token != first:
                break
        except OSError:
            missed += 1
        time.sleep(1)
    window.destroy()


def has_webview():
    try:
        import webview  # noqa: F401
        return True
    except ImportError:
        return False


class App:
    def __init__(self, window):
        self.window = window
        self.launcher = core.Launcher(ROOT)
        self.results = queue.Queue()
        self.busy = False
        self.game = None
        self.running = None  # the modpack being played with the injector
        self.mod_vars = {}
        window.title("IdleOn Mod Loader")
        window.geometry("720x500")
        window.minsize(640, 460)
        window.protocol("WM_DELETE_WINDOW", self.close)

        top = ttk.Frame(window, padding=8)
        top.pack(fill="x")
        ttk.Button(top, text="Game folder...", command=self.choose_source).pack(side="left")
        self.source_label = ttk.Label(top)
        self.source_label.pack(side="left", padx=8)

        bottom = ttk.Frame(window, padding=8)
        bottom.pack(side="bottom", fill="x")
        self.play_button = ttk.Button(bottom, text="PLAY", command=self.play)
        self.play_button.pack(side="right")
        ttk.Button(bottom, text="Stop", command=self.stop).pack(side="right", padx=8)
        self.status = ttk.Label(bottom, text="Ready")
        self.status.pack(side="left")

        left = ttk.LabelFrame(window, text="Modpacks", padding=8)
        left.pack(side="left", fill="y", padx=(8, 4))
        self.packs = tk.Listbox(left, width=24, exportselection=False)
        self.packs.pack(fill="y", expand=True)
        self.packs.bind("<<ListboxSelect>>", lambda e: self.show_mods())
        for text, command in (("New modpack", self.new_pack), ("Delete modpack", self.delete_pack),
                              ("Re-copy game", self.reset_pack),
                              ("Delete save", self.delete_save)):
            ttk.Button(left, text=text, command=command).pack(fill="x", pady=(4, 0))

        right = ttk.LabelFrame(window, text="Mods in this modpack", padding=8)
        right.pack(side="left", fill="both", expand=True, padx=(4, 8))
        buttons = ttk.Frame(right)
        buttons.pack(side="bottom", fill="x")
        ttk.Button(buttons, text="Add mod file...", command=self.add_mod).pack(side="left")
        ttk.Button(buttons, text="Open mods folder", command=self.open_mods).pack(side="left", padx=8)
        ttk.Button(buttons, text="Refresh", command=self.show_mods).pack(side="left")
        self.mod_list = ttk.Frame(right)
        self.mod_list.pack(fill="both", expand=True)

        if not self.launcher.data["modpacks"]:
            self.launcher.create_modpack("My first pack")
        self.show_source()
        self.show_packs(self.launcher.data.get("last"))
        self.window.after(500, self.check_switch)

    def check_switch(self):
        """The menu in the game asked for another modpack."""
        name = self.launcher.next
        if name and not self.busy:
            self.launcher.next = None
            self.show_packs(name)
            self.play()
        self.window.after(500, self.check_switch)

    def selected(self):
        choice = self.packs.curselection()
        return self.packs.get(choice[0]) if choice else None

    def show_source(self):
        self.source_label.config(text=self.launcher.data["source"] or "Not chosen yet")

    def show_packs(self, select=None):
        self.packs.delete(0, "end")
        names = list(self.launcher.data["modpacks"])
        for name in names:
            self.packs.insert("end", name)
        if names:
            self.packs.selection_set(names.index(select) if select in names else 0)
        self.show_mods()

    def show_mods(self):
        for child in self.mod_list.winfo_children():
            child.destroy()
        name = self.selected()
        if not name:
            return
        enabled = self.launcher.data["modpacks"][name]["mods"]
        self.mod_vars = {}
        for mod in self.launcher.mods():
            var = tk.BooleanVar(value=mod["file"] in enabled)
            self.mod_vars[mod["file"]] = var
            ttk.Checkbutton(self.mod_list, text=mod["name"], variable=var,
                            command=lambda n=name: self.save_mods(n)).pack(anchor="w")
            ttk.Label(self.mod_list, text=mod["description"], foreground="gray",
                      wraplength=350).pack(anchor="w", padx=24, pady=(0, 6))

    def save_mods(self, name):
        self.launcher.data["modpacks"][name]["mods"] = [f for f, v in self.mod_vars.items() if v.get()]
        self.launcher.save()
        self.status.config(text="Saved. Press PLAY to apply.")

    def guard(self, action):
        if self.busy:
            return
        try:
            action()
        except (core.LauncherError, OSError) as error:
            messagebox.showerror("IdleOn Mod Loader", str(error))

    def choose_source(self):
        def action():
            path = filedialog.askdirectory(title="Choose your distBuild folder")
            if path:
                core.check_source(path)
                self.launcher.data["source"] = os.path.normpath(path)
                self.launcher.save()
                self.show_source()
        self.guard(action)

    def new_pack(self):
        def action():
            name = simpledialog.askstring("New modpack", "Name:", parent=self.window)
            if name:
                self.show_packs(self.launcher.create_modpack(name))
        self.guard(action)

    def delete_pack(self):
        def action():
            name = self.selected()
            if name and messagebox.askyesno("Delete", "Delete '%s', its game copy AND its saved characters?" % name):
                self.launcher.delete_modpack(name)
                self.show_packs()
        self.guard(action)

    def reset_pack(self):
        def action():
            name = self.selected()
            if name and messagebox.askyesno("Update the game", "Give '%s' the newest IdleOn on this computer? "
                                            "Its characters stay." % name):
                self.launcher.update_game(name)
                self.status.config(text="Updated.")
        self.guard(action)

    def delete_save(self):
        def action():
            name = self.selected()
            if name and messagebox.askyesno("Delete save", "Delete the offline characters of '%s'?" % name):
                self.launcher.delete_save(name)
                self.status.config(text="Save deleted. Reload the game page.")
        self.guard(action)

    def add_mod(self):
        def action():
            path = filedialog.askopenfilename(filetypes=[("Mod files", "*.js")])
            if path and messagebox.askyesno("Add mod", "Mods run code inside the game. "
                                            "Only add mods you trust. Continue?"):
                self.launcher.add_mod(path)
                self.show_mods()
        self.guard(action)

    def open_mods(self):
        if os.name == "nt":
            os.startfile(self.launcher.mods_dir)
        else:
            subprocess.Popen(["xdg-open", self.launcher.mods_dir])

    def play(self):
        name = self.selected()
        if self.busy or not name:
            return
        self.busy = True
        self.play_button.state(["disabled"])
        self.status.config(text="Preparing... (the first copy can take a while)")

        self.close_game()

        def work():  # runs in the background so the window stays responsive
            try:
                self.launcher.stop()
                url = self.launcher.start(name)
                injected = self.launcher.uses_injector(name)
                if injected:
                    # the injector opens the game itself: in this program's window, or in Chrome/Edge without the .exe
                    self.launcher.start_injector(name, url, sys.executable if FROZEN else "")
                self.results.put((name, None if injected else url, None))
            except Exception as error:
                self.results.put((name, None, error))
        threading.Thread(target=work, daemon=True).start()
        self.window.after(100, self.check_result)

    def check_result(self):
        if self.results.empty():
            self.window.after(100, self.check_result)
            return
        name, url, error = self.results.get()
        self.busy = False
        self.play_button.state(["!disabled"])
        if error:
            self.status.config(text="Could not start.")
            messagebox.showerror("IdleOn Mod Loader", str(error))
        else:
            self.status.config(text="Running '%s' - keep this window open." % name)
            if url:
                self.open_game(url)
            else:
                self.running = name
                self.watch_injector(name)

    def watch_injector(self, name):
        if self.running != name or self.busy:
            return
        problem = self.launcher.injector_problem(name)
        if problem:
            self.running = None
            self.status.config(text="The injector stopped.")
            messagebox.showerror("Idleon Injector", problem)
        elif self.launcher.injector and self.launcher.injector.poll() == 0:
            self.running = None
            self.status.config(text="Game closed.")
        else:
            self.window.after(1000, self.watch_injector, name)

    def open_game(self, url):
        self.close_game()
        if not has_webview():
            webbrowser.open(url)
            return
        program = [sys.executable] if FROZEN else [sys.executable, os.path.abspath(__file__)]
        self.game = subprocess.Popen(program + ["--game", url])

    def close_game(self):
        self.running = None
        if self.game and self.game.poll() is None:
            self.game.terminate()
        self.game = None

    def stop(self):
        def action():
            self.close_game()
            self.launcher.stop()
            self.status.config(text="Stopped")
        self.guard(action)

    def close(self):
        if self.busy:
            messagebox.showinfo("Please wait", "Still copying the game.")
            return
        self.close_game()
        self.launcher.stop()
        self.window.destroy()


def game_program():
    return [sys.executable] if FROZEN else [sys.executable, os.path.abspath(__file__)]


def home_window():
    """The normal start: the start window with the modpacks. The page is loader/home.html, its logic home.py."""
    import webview
    if already_open():
        return
    home = load_home().Home(core.Launcher(ROOT), lambda url: subprocess.Popen(game_program() + ["--game", url]),
                            sys.executable if FROZEN else "")
    window = webview.create_window("IdleOn Mod Loader", home.serve(), width=1120, height=760, min_size=(860, 600),
                                   background_color="#1b2236")

    class Window:
        show, hide, close = window.show, window.hide, window.destroy

    home.window = Window
    with open(RUNNING, "w", encoding="utf-8") as f:
        json.dump({"url": home.url, "key": home.key}, f)
    data = home.launcher.data
    news = home.launcher.look_for_updates().get(data.get("last")) if data.get("auto") else None
    release = home.launcher.release()  # found at an earlier start
    if data.get("auto") and data.get("last") in data["modpacks"] and (not news or news["kept"]) and (not release or release["skipped"]):  # "Start the game right away"
        home.auto = True
        home.play(data["last"])
    try:
        # its own temporary browser profile: the game's window uses webview-data at the same time
        webview.start(home.run, private_mode=True, debug="--debug" in sys.argv)
    finally:
        home.quit()
        if os.path.isfile(RUNNING):
            os.remove(RUNNING)
    if home.restart:  # PyInstaller: a fresh start, not a part of this one
        subprocess.Popen(game_program(), cwd=ROOT, env=dict(os.environ, PYINSTALLER_RESET_ENVIRONMENT="1"))


def already_open():
    """Started a second time: the first one comes back to the front, and this one ends."""
    try:
        with open(RUNNING, encoding="utf-8") as f:
            other = json.load(f)
        request = urllib.request.Request(other["url"] + "action", json.dumps({"do": "come-back"}).encode(), {"X-Key": other["key"]})
        with urllib.request.urlopen(request, timeout=4) as r:
            return json.loads(r.read()).get("back") is True
    except (OSError, ValueError, KeyError, TypeError):
        return False  # nobody there


def load_home():
    """home.py lies next to the .exe, like the other parts, so it can be updated without building again."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("home", os.path.join(ROOT, "home.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main():
    debug_port = [a.split("=", 1)[1] for a in sys.argv if a.startswith("--remote-debugging-port=")]
    if debug_port:  # started by the injector, as its "browser": the address comes last
        game_window(sys.argv[-1], int(debug_port[0]))
    elif len(sys.argv) > 2 and sys.argv[1] == "--game":
        game_window(sys.argv[2])
    else:
        if "--classic" not in sys.argv and has_webview():
            try:
                home_window()
                os._exit(0)
            except Exception:  # no way to show the new window: the old one still works
                import traceback
                with open(os.path.join(ROOT, "launcher-error.txt"), "w", encoding="utf-8") as f:
                    traceback.print_exc(file=f)
        if tk is None:
            sys.exit("The window could not be opened. More about it is in launcher-error.txt, next to this program.")
        window = tk.Tk()
        App(window)
        window.mainloop()


if __name__ == "__main__":
    main()
