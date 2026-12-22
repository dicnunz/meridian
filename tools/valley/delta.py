"""Compare browser passes at identical camera, world state and viewport."""
import sys,json,pathlib,numpy as np
from PIL import Image
def reference(folder):
    p=pathlib.Path(folder)
    if not (p/'report.json').exists():
        rows={}
        for frame in sorted(p.glob('*-cost.json')):
            name=frame.name.removesuffix('-cost.json')
            state=json.load(open(p/(name+'.json')))
            assert not any(state[k] for k in ['lost','error','errorsInShader'])
            pose=state['eye']+state['cam']+state['sun']
            im=np.asarray(Image.open(p/(name+'.jpg')).convert('RGB'),dtype=float)
            draws=[v for t in json.load(open(frame)) for v in t['rows'].values()]
            calls=sum(a[0] for a in draws)
            triangles=sum(a[1] for a in draws)
            rows[name]=(im,triangles,calls,pose,state['timings'][-1][-1])
        assert rows
        return rows
    data=json.load(open(p/'report.json'))
    assert not data['errors']
    rows={}
    for item in data['stats']:
        name=item['title']
        if not name.endswith('-1'):continue
        details=item['details']
        assert not (details['lost'] or details['error'] or details['errorsInShader'])
        pose=details['eye']+details['cam']+details['sun']
        im=np.asarray(Image.open(p/(name+'.jpg')).convert('RGB'),dtype=float)
        rows[name]=(im,item['totals']['tris'],item['totals']['calls'],pose,details['timings'][-1][-1])
    return rows
if __name__=='__main__':
    base,other=map(reference,sys.argv[1:3])
    for label,(a,t,c,pose,ms) in base.items():
        if label not in other:continue
        b,t1,c1,cam,ms1=other[label]
        assert a.shape==b.shape and np.allclose(pose,cam)
        change=abs(a-b).mean(axis=2)
        mean=change.mean()
        worst=np.percentile(change,99)
        large=np.mean(change>25)
        print(f'{label:<21} {t/1e6:.2f} → {t1/1e6:.2f}M {t1/t-1:+.1%}  {c:3d}→{c1:3d} draws  ms {ms:5.0f} → {ms1:4.0f}  |Δ| {mean:.2f} P99 {worst:.2f} >25 {large:.3%}')
