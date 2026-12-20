"""Assemble The Hours Between, preserving every encoded picture.

Render film.js with a name under qa/, 30 frames per second and optional
per-shot widths.json. Make the two-minute mix using tools/evening.py.
Then python tools/hours.py qa/opal qa/noon/film.wav FILE.mp4
"""
from pathlib import Path
import argparse
import hashlib
import json
import subprocess


SOUNDS = [
    'A piano rises through the rustling grain.',
    'Birds call. The wind pump creaks.',
    'The mill hums. A bell rings.',
    'A train rushes between the pylons.',
    'Tyres tap across the bridge joints.',
    'Strings swell above the city.',
    'A streetcar rings twice and lets off air.',
    'Footsteps echo under the glass.',
    'The station pianist plays One Bell.',
    'Small wheels click over the points.',
    'Voices mingle with the clink of china.',
    'Water patters into the pool.',
    'A collar jingles. Kite pants and barks.',
    'The orchestra rises over the rooftops.',
    'Fairground music carries on the wind.',
    'A cascade of bells as the lights come on.',
    'An organ plays above a turning mechanism.',
    'A breath, the catch and a burst of applause.',
    'The wheel creaks. The crowd recedes.',
    'Vibraphone, bass, clarinet and drums play.',
    'A high, ringing note over low strings.',
    'Harp notes shimmer above the square.',
    'A low call arcs through the music.',
    'A higher call answers.',
    'The last chord fades into the wind.',
]


def command(*args):
    return subprocess.check_output(list(map(str, args)))


def probe(src):
    return json.loads(command('ffprobe', '-v', 'error', '-of', 'json', '-show_format',
                              '-show_chapters', '-show_streams', src))


def names_and_span():
    module = Path(__file__).resolve().parents[1] / 'src/hours.js'
    code = 'import { scenes, span } from ' + json.dumps(module.as_uri()) + ';'
    code += 'console.log(JSON.stringify([scenes,span]))'
    return json.loads(command('node', '--input-type=module', '-e', code))


def stamp(ms):
    return f'00:{ms//60000:02d}:{ms//1000%60:02d},{ms%1000:03d}'


def languages(folder, names, span):
    title = 'Meridian — The Hours Between'
    tags = [';FFMETADATA1', 'title=' + title, 'album=Meridian',
            'comment=Recorded in The Glass Quarter. Original score and sound design.']
    captions = []
    for i, (name, words) in enumerate(zip(names, SOUNDS, strict=True)):
        t = i * span * 1000
        tags.extend(['[CHAPTER]', 'TIMEBASE=1/1000', f'START={t}',
                     f'END={t+span*1000}', 'title='+name])
        captions.extend([str(i+1), stamp(t+283)+' --> '+stamp(t+4340),
                         name, '['+words+']', ''])
    chapters, english = folder/'hours.ffmeta', folder/'hours.en.srt'
    chapters.write_text('\n'.join(tags)+'\n')
    english.write_text('\n'.join(captions)+'\n')
    return chapters, english


def picture_summary(clip, span):
    picture, = probe(clip)['streams']
    assert picture['codec_name'] == 'h264' and picture['profile'] == 'High'
    assert (picture['width'], picture['height'], picture['pix_fmt']) == (1920,1080,'yuv420p')
    assert (picture['color_space'],picture['color_range']) == ('bt709','tv')
    assert abs(float(picture['duration'])-span)<.00001
    assert picture['avg_frame_rate']=='30/1' and int(picture['nb_frames'])==span*30
    return {'clip': clip.name, 'seconds': span, 'bytes': clip.stat().st_size,
            'sha256': hashlib.sha256(clip.read_bytes()).hexdigest()}


def finish(folder, sound, target):
    names, span = names_and_span()
    assert span == 5 and len(names)==25
    duration = span * len(names)
    chapters, english = languages(folder, names, span)
    clips = [folder/f'{i:02d}.mp4' for i in range(len(names))]
    records = [picture_summary(c, span) for c in clips]
    (folder/'chapters.json').write_text(json.dumps(records,indent=2)+'\n')
    playlist = folder/'hours.ffconcat'
    playlist.write_text('ffconcat version 1.0\n'+''.join(
        f'file {c.name}\nduration {span}\n' for c in clips))
    audio, = probe(sound)['streams']
    assert audio['channels']==2 and int(audio['sample_rate'])==48000
    assert abs(float(audio['duration'])-duration)<.0001
    target.parent.mkdir(parents=True, exist_ok=True)
    part=target.with_suffix('.part.mp4')
    optional=target.with_suffix('.subtitled.mp4')
    command('ffmpeg','-hide_banner','-v','error','-xerror','-y','-f','concat','-i', playlist,
            '-i',sound,'-f','ffmetadata','-i',chapters,'-i',english,'-map','0:v','-map','1:a',
            '-map','3:s','-map_chapters','2','-map_metadata','2','-c:v','copy',
            '-c:a','aac','-ar','48000','-b:a','256k','-c:s','mov_text',
            '-metadata:s:s:0','language=eng','-metadata:s:s:0','handler_name=Locations and sounds',
            '-disposition:s:0','0','-metadata:s:a:0','language=und',
            '-metadata:s:a:0','handler_name=The Hours Between',
            '-metadata:s:v:0','handler_name=Meridian','-movflags','+faststart',part)
    command('node',Path(__file__).with_name('movieTrack.js'),part,optional)
    data = probe(optional)
    picture = data['streams'][0]
    assert [c['tags']['title'] for c in data['chapters']]==names
    assert all(float(c['start_time'])==span*i and float(c['end_time'])==span*(i+1)
               for i,c in enumerate(data['chapters']))
    assert int(picture['nb_frames'])==duration*30
    assert float(picture['duration'])==duration
    assert not data['streams'][2]['disposition']['default']
    assert data['streams'][2]['codec_name']=='mov_text'
    assert data['format']['tags']['title'].endswith('The Hours Between')
    optional.replace(target)
    part.unlink()
    print(target, duration, target.stat().st_size, flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    parser.add_argument('sound',type=Path)
    parser.add_argument('target',type=Path)
    args=parser.parse_args()
    finish(args.directory, args.sound, args.target)
