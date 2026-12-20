"""Check all static pages and dynamic guide destinations without a preview server."""
import collections,hashlib,json,re,subprocess,sys
from pathlib import Path
from urllib.parse import urljoin,urlsplit,parse_qs
from lxml import html
from PIL import Image
base=Path(__file__).parent/'dist'
home=''
documents={}
references=set()
targets=collections.Counter()
links=0
def check_link(root,value,allow_external=False):
    global links
    if not value or value.startswith(('data:','blob:')):return
    dest=urlsplit(urljoin(root,value))
    if allow_external and dest.netloc!=urlsplit(home).netloc:return
    assert dest.netloc==urlsplit(home).netloc, value
    path=dest.path
    p=base/path.lstrip('/')
    if p.is_dir():p=p/'index.html'
    assert p.is_file(),(root,value)
    assert p.resolve().is_relative_to(base.resolve())
    links+=1
    if path=='/' and dest.query:
        info=parse_qs(dest.query)
        if 'site' in info: assert int(info['site'][0]) in range(41)
        if 'start' in info: assert info['start'][0] in ('farm','city','flight','tour')
    if value.startswith('#') and dest.fragment:
        assert dest.fragment in documents[path],(root,value)
    targets[path]+=1
    references.add(p)
for file in sorted(base.rglob('index.html')):
    text=file.read_text()
    page=html.document_fromstring(text)
    route='/' if file.parent==base else '/'+file.parent.name+'/'
    url=home+route
    root=urljoin(url,page.find('.//base').get('href')) if page.find('.//base') is not None else url
    documents[route]=set(page.xpath('//@id'))
    for tag in page.xpath('//*[@src or @href or @poster]'):
        for attr in ('src','href','poster'):
            check_link(root,tag.get(attr))
    for path in re.findall(r'url\(["\x27]?(/[^)\x27"]+)',text):check_link(root,path)
    for tag in page.xpath('//meta[@property="og:image" or @name="twitter:image"]'):check_link(root,tag.get('content'))
    for tag in page.xpath('//script[not(@src)]'):
        if tag.get('type','').endswith('json'):json.loads(tag.text)
        else:subprocess.run(['node','--check'],input=(tag.text or ''),text=True,check=True)
    if route=='/':
        assert len(page.xpath('//*[@id="loading"]//div[@class="arrivalScenes"]/img'))==4
        for sec in ['releaseBar','releaseChoices','arrivalPanel','loadingStrip']:
            assert len(page.xpath(f'//*[@id="loading"]//div[@class="{sec}"]'))==1
        for name in ['arrivalSound','download-again','arrivalList','loadmsg','network-line','loading']:
            assert len(page.xpath(f'//*[@id="{name}"]'))==1
        assert len(page.xpath('//*[@class="releaseChoices"]/a'))==2
        assert len(page.xpath('//*[@class="releaseNav"]/a'))==3
    elif route=='/guide/':
        entries=json.loads(page.get_element_by_id('entries').text)
        for _,_,_,u,_ in entries:check_link(root,u)
        assert len(page.xpath('//section[starts-with(@id,"p")]'))==28
        assert 'Meridian.html' not in text and 'Meridian-360.html' not in text
        assert any(u=='/?site=34&visit=fluke' for _,_,_,u,_ in entries)
        assert len(set(u for _,_,_,u,_ in entries if u.startswith('/360/?look=')))==20
    elif route=='/360/':
        photos=json.loads(page.get_element_by_id('photographs').text)
        assert 'img.src = bits' in text and "game.href = '/?' + url" in text
        for obj in photos['views']:
            check_link(root,obj['preview'])
            for file in obj['faces']:
                check_link(root,file)
                with Image.open(base/file.lstrip('/')) as im:assert im.size==(1024,1024),im.size
        assert len({v['slug'] for v in photos['views']})==20
    print(route,page.xpath('//title/text()')[0],len(documents[route]),'named elements')
imgs=0
for path in base.rglob('*'):
    if not path.is_file():continue
    assert path.stat().st_size<25000000,path
    if path.suffix in ['.webp','.jpg','.png']:
        imgs+=1
        if path.parent.name in ('guide','360','glass'):
            assert path in references,path
            assert hashlib.sha256(path.read_bytes()).hexdigest()[:22] in path.name
        with Image.open(path) as im:im.load()
    if path.suffix=='.js':subprocess.run(['node','--check',str(path)],check=True)
print('Checked',links,'links and resources,',len(entries),'guide entries,',imgs,'photographs and all script syntax.')
