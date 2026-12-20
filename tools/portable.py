"""Test an extracted offline game directory on a temporary loopback port."""
from contextlib import closing
from hashlib import sha256
from http.client import HTTPConnection
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit


def check(folder, mode):
    args = [sys.executable, str(folder / "play.py"), "--no-browser", "--port", "0"]
    if mode:
        args.append(mode)
    names = ["Meridian.html", "Meridian-360.html", "Meridian-Field-Guide.html"]
    index = {None: 0, "--panoramas": 1, "--guide": 2}[mode]
    filename = names[index]
    process = subprocess.Popen(args, stdout=subprocess.PIPE, text=True)
    try:
        uri = urlsplit(process.stdout.readline().split()[-1])
        assert uri.hostname == "127.0.0.1" and uri.port
        payload = (folder / filename).read_bytes()
        for path in ("/", "/index.html", "/" + filename, "/?still"):
            method = "GET" if path == "/" else "HEAD"
            with closing(HTTPConnection(uri.hostname, uri.port, timeout=45)) as http:
                http.request(method, path)
                reply = http.getresponse()
                assert reply.status == 200
                assert int(reply.headers["Content-Length"]) == len(payload)
                assert reply.headers["Content-Type"].startswith("text/html")
                assert "default-src 'none'" in reply.headers["Content-Security-Policy"]
                content = reply.read()
                assert content == (payload if method == "GET" else b"")
        hidden = ["/play.py", "/START-HERE.txt", "/Meridian-Travel.mp4", "/Meridian-Travel.srt", "/Credits/CREDITS.md", "/Meridian-Field-Guide.pdf",
                  "/unrelated", "/Meridian.html.zip", "/%2e%2e/", "/Meridian%2ehtml", "/dist/index.html"]
        for other in names[:index]:
            with closing(HTTPConnection(uri.hostname, uri.port, timeout=45)) as http:
                http.request("GET", "/" + other + "?site=40&look=watch")
                reply = http.getresponse()
                assert reply.status == 200
                assert reply.read() == (folder / other).read_bytes()
        hidden.extend("/" + other for other in names[index + 1:])
        for path in hidden:
            with closing(HTTPConnection(uri.hostname, uri.port, timeout=15)) as http:
                http.request("GET", path)
                assert http.getresponse().status == 404
        print(f"Loopback only. {filename} matches. Unrelated files kept private.")
        print(sha256(payload).hexdigest())
    finally:
        process.terminate()
        process.wait(timeout=15)


if __name__ == "__main__":
    for mode in (None, "--panoramas", "--guide"):
        check(Path(sys.argv[1]).resolve(), mode)

