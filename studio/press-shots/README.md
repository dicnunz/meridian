# Waterworks photographs

[Browse the set](../../docs/Screenshots.md) · [4K JPEG gallery](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Screenshots-4K.zip) · [Original PNGs](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/production/Meridian-Press-Negatives-4K.zip) · [1080p viewer](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Gallery.html)

The [final selection](final.txt) pairs each source file with its name, location and image description. The [plans](plan) give the lens and composition. The [camera records](receipts) contain positions, simulation settings, file hashes and the camera state.

## Build the gallery from existing photos

Use a clean checkout of `main` and run `npm ci`. The gallery tools use Sharp, the `zip` and `unzip` utilities and the Liberation fonts. The original packaging ran on Linux with Node.js 24 and Sharp 0.35.5.

From the repository root, extract the [PNG archive](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/production/Meridian-Press-Negatives-4K.zip) as shown. Adjust the path to the ZIP if needed.

```sh
npm install --no-save --package-lock=false sharp@0.35.5
mkdir -p qa/works/tmp/press-shots
unzip Meridian-Press-Negatives-4K.zip -d qa/works/tmp/press-shots
node studio/press-shots/publish-local.cjs preview
node studio/press-shots/publish-local.cjs verify
```

The packaging script checks the source SHA-256 values and resolution, creates both galleries and a contact sheet, then verifies the files in the ZIP. The destination is `qa/works/tmp/press-shots/delivery`.

## Test a gallery

The browser tests expect Chromium at `/usr/bin/chromium`. They check desktop, phone and tablet layouts, touch navigation, zoom, captions, saving a photo, keyboard controls and the fallback without JavaScript.

```sh
dir=qa/works/tmp/press-shots/delivery
node studio/press-shots/test-gallery.cjs "$dir/Meridian-Gallery.html"
node studio/press-shots/test-gallery.cjs "$dir/Meridian Screenshots/index.html"
```

## Record new photos

Use a separate checkout and build the game first. The recording scripts expect Linux with cgroup v2, a WebGL 2 browser and substantial free memory. The memory guard was written for a 16 GiB environment. From the repository root, start `node studio/press-shots/shoot.mjs` and enter a plan name such as `PressA`. Submit one plan at a time, then enter `exit`. New captures write camera records under `studio/press-shots/receipts`. Reusing a batch name can replace its records. Motion in the simulation, driver differences and rendering libraries can affect the results.

[Studio index](../README.md)
