"""Test an extracted offline game directory on a temporary loopback port."""
from contextlib import closing
from hashlib import sha256
from http.client import HTTPConnection
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit


def check(folder, panoramas):
    args = [sys.executable, str(folder / "play.py"), "--no-browser", "--port", "0"]
    if panoramas:
        args.append("--panoramas")
    filename = "Meridian-360.html" if panoramas else "Meridian.html"
    other = "Meridian.html" if panoramas else "Meridian-360.html"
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
        for path in ("/" + other, "/play.py", "/START-HERE.txt", "/Credits/CREDITS.md", "/Meridian-Field-Guide.pdf"):
            with closing(HTTPConnection(uri.hostname, uri.port, timeout=15)) as http:
                http.request("GET", path)
                assert http.getresponse().status == 404
        print(f"Loopback only. {filename} matches. Companion files kept private.")
        print(sha256(payload).hexdigest())
    finally:
        process.terminate()
        process.wait(timeout=15)


if __name__ == "__main__":
    for panoramas in (False, True):
        check(Path(sys.argv[1]).resolve(), panoramas)

