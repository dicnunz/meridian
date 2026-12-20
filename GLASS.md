# The Glass Quarter

The root serves the game. The web loader reconstructs the original data in memory. The download page assembles and checks a standalone file. Both entry points read the same assets.

| Path | Purpose |
| --- | --- |
| / | Play Meridian |
| /?site=34&visit=fluke | The first crossing at Victory Arch |
| /download/ | Save the complete game offline |
| /guide/ | Open the illustrated field guide |
| /360/ | Look around 20 locations with directional audio |
| /film/ | Watch The Hours Between |
| /first/ | Play the first edition |
| /tour/ | Watch An Acre of Sky |

The static site in dist is ready to publish. The original split.py, loader.js and verify.mjs describe the first edition. Running split.py replaces the root. Use the Glass Quarter scripts to reproduce this release.

To rebuild from the corresponding edition and two web movie prints, supply GAME with Meridian.html, Meridian-Pocket.html, Meridian-Field-Guide.html, the credits, both licences, the English caption file and qa/noon/cues.json. FILM contains Meridian-720p.mp4, Meridian-Mobile.mp4 and thumbs/scene-01.jpg through scene-25.jpg.

    python3 glass.py "$GAME/Meridian.html"
    python3 gallery.py "$GAME"
    python3 film.py "$GAME" "$FILM"

Run the publication tests with current Node and Python 3, lxml and Pillow. An optional path to the offline game can be passed to verify-glass.mjs for an independent byte comparison.

    node verify-glass.mjs
    node verify-entry.mjs
    node test-tour.mjs
    node test-tour.mjs film
    python3 audit.py
