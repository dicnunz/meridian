#!/usr/bin/env python3
"""Launch the offline game. Requires Python 3.9+ with its standard library."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import copyfileobj
import webbrowser


def locate_game(panoramas, guide):
    here = Path(__file__).resolve().parent
    if guide:
        book = here / "Meridian-Field-Guide.html"
        if book.is_file() and not book.is_symlink():
            return book
        raise SystemExit("Extract Meridian-Field-Guide.html first.")
    if panoramas:
        viewer = here / "Meridian-360.html"
        if viewer.is_file() and not viewer.is_symlink():
            return viewer
        raise SystemExit("Extract Meridian-360.html first or run node lookouts/assemble.js.")
    for candidate in (here / "dist" / "index.html", here / "Meridian-Waterworks.html", here / "Meridian.html"):
        if candidate.is_file() and not candidate.is_symlink():
            return candidate
    raise SystemExit("Extract the offline package first or build the game with npm run build.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8765, help="Loopback port for the game.")
    parser.add_argument("--no-browser", action="store_true", help="Print the address without opening it.")
    start = parser.add_mutually_exclusive_group()
    start.add_argument("--guide", action="store_true", help="Open the illustrated guide with playable stops.")
    start.add_argument("--panoramas", action="store_true", help="Open the 360 degree gallery instead of the game.")
    args = parser.parse_args()
    game = locate_game(args.panoramas, args.guide)
    filename = game.name if args.guide or args.panoramas else "Meridian.html"

    documents = {"/": game, "/" + filename: game, "/index.html": game}
    if args.panoramas or args.guide:
        # Only exact, adjacent, non-symlinked destinations linked from
        # the guide or photo index. There is no general file serving.
        for name in (["Meridian.html", "Meridian-360.html"] if args.guide else ["Meridian.html"]):
            neighbour = game.with_name(name)
            if not neighbour.is_symlink() and neighbour.is_file():
                documents["/" + name] = neighbour

    class Player(BaseHTTPRequestHandler):
        def do_HEAD(self):
            self.serve_game(head=True)

        def do_GET(self):
            self.serve_game(head=False)

        def serve_game(self, head):
            page = self.path.partition("?")[0]
            document = documents.get(page)
            if document is None:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(document.stat().st_size))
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
                    with document.open("rb") as stream:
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

