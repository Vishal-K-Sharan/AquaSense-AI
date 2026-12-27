"""Build and run the complete QA suite. Run from the AquaSense root.
Requires npm dependencies and Python Playwright plus its Chromium browser.
CHROME is optional if using Playwright's bundled Chromium."""
from pathlib import Path
import os, sys, subprocess, socket, time, urllib.request

ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
npm="npm.cmd" if os.name=="nt" else "npm"
env={**os.environ,"THINGSPEAK_CHANNEL_ID":"","THINGSPEAK_READ_KEY":"","OPENWEATHER_KEY":"","WEATHER_CITY":"Kolar,IN","PORT":"3000"}
def run(args):
    print("\nRUN", " ".join(args),flush=True)
    subprocess.run(args,check=True,env=env)
    print("PASS", " ".join(args),flush=True)
for port in (3000,3101,3102):
    with socket.socket() as s:
        s.settimeout(.2)
        if s.connect_ex(("127.0.0.1",port))==0:
            raise RuntimeError(f"Port {port} is occupied. Stop the existing service before QA.")
run(["node","--version"])
run([npm,"run","build"])
run([npm,"test"])
server=subprocess.Popen(["node","server.js"],env=env)
try:
    for _ in range(80):
        try:
            with urllib.request.urlopen("http://127.0.0.1:3000/",timeout=.3) as res:
                if res.status==200:break
        except (OSError,urllib.error.URLError):
            if server.poll() is not None:raise RuntimeError("Server stopped at startup")
            time.sleep(.1)
    else:raise RuntimeError("Production server startup timed out")
    for script in ("browser.py","integration.py","controls.py","faults.py","layout.py"):
        run([sys.executable,"-u","tests/"+script])
finally:
    server.terminate()
    server.wait()
print("\nALL QA SUITES PASSED",flush=True)
