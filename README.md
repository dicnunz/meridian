# Meridian · Download archive

[**Waterworks for desktop**](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Waterworks-offline.zip) · [Last Boat Home](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) · [4K gallery](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Screenshots-4K.zip) · [Browse every file](https://github.com/dicnunz/meridian/blob/main/docs/Downloads.md)

This branch holds 140 files totaling 6.14 GB across three editions. Choose a download below or browse the [full index](https://github.com/dicnunz/meridian/blob/main/docs/Downloads.md). The [game source](https://github.com/dicnunz/meridian) and [production tools](https://github.com/dicnunz/meridian/tree/main/studio) live on `main`.

| Edition | Game | Film | Files |
| --- | --- | --- | --- |
| Waterworks | [Offline ZIP](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Waterworks-offline.zip) | [Last Boat Home](https://github.com/dicnunz/meridian/raw/refs/heads/media/waterworks/Meridian-Last-Boat-Home.mp4) | [All files](waterworks) |
| The Glass Quarter | [Offline ZIP](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-offline.zip) | [The Hours Between](https://github.com/dicnunz/meridian/raw/refs/heads/media/glass-quarter/Meridian-The-Hours-Between.mp4) | [All files](glass-quarter) |
| Haven Ridge | [Offline ZIP](https://github.com/dicnunz/meridian/raw/refs/heads/media/haven-ridge/Meridian-offline.zip) | [An Acre of Sky](https://github.com/dicnunz/meridian/raw/refs/heads/media/haven-ridge/Meridian-tour.mp4) | [All files](haven-ridge) |

## Git downloads

The direct links work without a Git client. In a clone, large files use [Git LFS](https://git-lfs.com/). A GitHub source ZIP can contain small text pointers in place of LFS content. Use the direct links above for individual files.

To fetch the trailer using Git, first install Git LFS. The clone below skips the other LFS downloads. It still includes the ordinary Git files.

```sh
git lfs install
GIT_LFS_SKIP_SMUDGE=1 git clone --depth 1 --single-branch --branch media https://github.com/dicnunz/meridian.git meridian-media
cd meridian-media
git lfs pull --include="waterworks/Meridian-Last-Boat-Home.mp4"
```

For the complete archive, run `git lfs pull` in that checkout. After downloading all the files, run `sha256sum -c SHA256SUMS` or `shasum -a 256 -c SHA256SUMS` on macOS. Each edition has its own checksum file as well.

[Machine-readable catalog](manifest.json) · [Checksums](SHA256SUMS) · [All releases](https://github.com/dicnunz/meridian/releases)
