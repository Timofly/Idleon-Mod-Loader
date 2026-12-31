"""Start of IdleOnModLoader.exe. It loads launcher.py and core.py from the folder of the .exe,
so an update of those files works without building the .exe again."""
import importlib.util, os, sys


def _for_pyinstaller():  # never called: makes the build include everything these two need
    import core, launcher  # noqa: F401


folder = os.path.dirname(os.path.abspath(sys.executable if getattr(sys, "frozen", False) else __file__))
for name in ("core", "launcher"):
    spec = importlib.util.spec_from_file_location(name, os.path.join(folder, name + ".py"))
    module = importlib.util.module_from_spec(spec)
    sys.modules[name] = module
    spec.loader.exec_module(module)
sys.modules["launcher"].main()
