"""Make the compact 1080p edition. Keep the original sound, optional
captions and chapters. The input is the completed master from hours.py.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import argparse
from hours import command, colour, probe


def deliver(source, target, *, encoded=None):
    """Pass encoded to reuse a completed video encode after a mux interruption."""
    source = source.resolve()
    assert source != target.resolve()
    target.parent.mkdir(parents=True, exist_ok=True)
    master = probe(source)
    assert len(master['chapters']) == 25
    assert int(master['streams'][0]['nb_frames']) == 3750
    with TemporaryDirectory(dir=target.parent) as temp:
        folder = Path(temp)
        if encoded is None:
            encoded = folder / 'travel.mp4'
            common = [
                'ffmpeg', '-xerror', '-y', '-loglevel', 'error', '-threads', '2',
                '-i', source, '-map', '0:v', '-c:v', 'libx264', '-threads', '2',
                '-b:v', '5830k', '-maxrate', '15M', '-bufsize', '22M',
                '-preset', 'slow', '-profile:v', 'high', '-level:v', '4.1',
                '-pix_fmt', 'yuv420p', '-passlogfile', folder / 'rate'
            ]
            command(*common, '-pass', '1', '-an', '-sn', '-f', 'null', '-')
            command(*common, '-pass', '2', '-an', '-sn', encoded)
        # Mux from the master so the audio and subtitle payloads are copied once.
        part = folder / 'track.mp4'
        optional = folder / 'compact.mp4'
        command('ffmpeg', '-xerror', '-v', 'error', '-y', '-i', encoded, '-i', source,
                '-map', '0:v', '-map', '1:a', '-map', '1:s:0',
                '-map_chapters', '1', '-map_metadata', '1', '-c', 'copy',
                '-disposition:s:0', '0', *colour, part)
        command('node', Path(__file__).with_name('movieTrack.js'), part, optional)
        check = probe(optional)
        assert [c['tags']['title'] for c in check['chapters']] == [c['tags']['title'] for c in master['chapters']]
        assert check['streams'][2]['disposition']['default'] == 0
        assert check['streams'][0]['color_transfer'] == 'iec61966-2-1'
        assert int(check['streams'][0]['nb_frames']) == 3750
        assert float(check['streams'][0]['duration']) == 125
        assert optional.stat().st_size < 100_000_000
        optional.replace(target)
    print(target, target.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('master', type=Path)
    parser.add_argument('target', type=Path)
    parser.add_argument('--encoded', type=Path)
    args = parser.parse_args()
    deliver(args.master, args.target, encoded=args.encoded)
