#!/usr/bin/env python3
"""Launch the offline game. Requires Python 3.9+ with its standard library."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfileobj
import webbrowser


def locate_game(panoramas):
    here = Path(__file__).resolve().parent
    if panoramas:
        viewer = here / "Meridian-360.html"
        if viewer.is_file():
            return viewer
        raise SystemExit("Extract Meridian-360.html first or run node lookouts/assemble.js.")
    for candidate in (here / "Meridian.html", here / "dist" / "index.html"):
        if candidate.is_file():
            return candidate
    raise SystemExit("Extract the offline package first or build the game with npm run build.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765, help="Keep the same port to find your local saves.")
    parser.add_argument("--no-browser", action="store_true", help="Print the address without opening it.")
    parser.add_argument("--panoramas", action="store_true", help="Open the 360 degree gallery instead of the game.")
    args = parser.parse_args()
    game = locate_game(args.panoramas)
    filename = "Meridian-360.html" if args.panoramas else "Meridian.html"

    class Player(BaseHTTPRequestHandler):
        # Limit responses to the one portable game file. Never serve the user's folder.
        def do_HEAD(self):
            self.serve_game(head=True)

        def do_GET(self):
            self.serve_game(head=False)

        def serve_game(self, head):
            page = self.path.partition("?")[0]
            if page not in ("/", "/" + filename, "/index.html"):
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(game.stat().st_size))
            self.send_header("Cache-Control", "no-cache")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header(
                "Content-Security-Policy",
                "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; "
                "img-src data: blob:; media-src data: blob:; connect-src data: blob:; "
                "font-src data:; worker-src blob:",
            )
            self.end_headers()
            if not head:
                try:
                    with game.open("rb") as stream:
                        copyfileobj(stream, self.wfile, length=262144)
                except (ConnectionResetError, BrokenPipeError):
                    pass

        def log_message(self, *args):
            pass

    try:
        player = ThreadingHTTPServer(("127.0.0.1", args.port), Player)
    except OSError as exc:
        raise SystemExit(f"Port {args.port} is unavailable. Try --port 8766.\n{exc}") from exc
    with player:
        url = f"http://127.0.0.1:{player.server_port}/"
        print(f"Meridian    {url}", flush=True)
        print("Keep this window open while you play. Press Ctrl+C here to stop.", flush=True)
        if not args.no_browser:
            webbrowser.open(url)
        try:
            player.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

