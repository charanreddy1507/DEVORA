"""Convenience launcher for DEVORA (FastAPI + React)."""

from pathlib import Path
import socket
import subprocess
import sys

try:
    import uvicorn
except ModuleNotFoundError:
    venv_python = Path(__file__).resolve().parent / "backend" / ".venv" / "Scripts" / "python.exe"
    if venv_python.exists() and Path(sys.executable).resolve() != venv_python.resolve():
        raise SystemExit(subprocess.call([str(venv_python), __file__, *sys.argv[1:]]))
    raise


def is_port_in_use(host: str, port: int) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.5)
        return sock.connect_ex((host, port)) == 0


if __name__ == "__main__":
    project_root = str(Path(__file__).resolve().parent)
    if project_root not in sys.path:
        sys.path.insert(0, project_root)

    host = "127.0.0.1"
    port = 8000
    url = f"http://{host}:{port}"

    if is_port_in_use(host, port):
        print(f"\nPort {port} is already in use!")
        print(f"If the server is already running, visit: {url}")
        print("Otherwise, stop the existing Python server first and run again.\n")
        raise SystemExit(1)

    print("\n============================================")
    print("  DEVORA is starting...")
    print(f"  Visit App: {url}")
    print(f"  API Docs : {url}/docs")
    print("============================================\n", flush=True)
    uvicorn.run("backend.api:app", host=host, port=port, reload=False)
