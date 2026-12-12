"""Run on the merged copy. No changes to reviewed files."""
import argparse, hashlib, json, subprocess, csv
from pathlib import Path
from tempfile import TemporaryDirectory
from PIL import Image
from model import PRINT,REVIEW as R,sha,build
def load(path):
    return json.loads(path.read_text(encoding='utf8'))
def verify_turn(folder):
    a=load(folder/'audit.json')
    m=folder/'orbit.mp4'
    assert a['mp4_sha256']==sha(m)
    for entry in ('geometry.json','native.json'):
        assert load(folder/entry)['sha256']==a['stl_sha256']
    prob=json.loads(subprocess.check_output(['ffprobe','-v','error','-count_frames','-show_entries','stream=width,height,nb_read_frames,duration,codec_name,avg_frame_rate','-of','json',m]))['streams'][0]
    assert prob==a['video'] and prob['nb_read_frames']=='96' and prob['avg_frame_rate']=='24/1'
    raw=subprocess.check_output(['ffmpeg','-v','error','-xerror','-i',m,'-vf',r'select=not(mod(n\,8))','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'])
    size=prob['width']*prob['height']*3
    assert len(raw)==12*size
    for i,row in enumerate(a['angles']):
        png=folder/f'{30*i:03}.png'
        assert sha(png)==row['sha256'] and row['frame']==i*8 and row['degree']==i*30
        assert Image.open(png).convert('RGB').tobytes()==raw[size*i:size*(i+1)]
    print('Decoded',folder.relative_to(R),12,flush=True)
def check(rebuild):
    verify_turn(R/'legacy')
    with TemporaryDirectory() as tmp:
        for active in (False,True):
            form='active' if active else 'standard'
            stl=PRINT/('variants/F03-Active.stl' if active else 'F03-chick.stl')
            for stage in ['trial','second','final']:
                folder=R/stage/form
                verify_turn(folder)
                a=load(folder/'audit.json')
                if rebuild:
                    dst=Path(tmp)/stage/stl.name
                    build(dst,active,stage=='trial',stage=='final')
                    assert sha(dst)==a['stl_sha256'],str(dst)
                if stage!='final':continue
                assert sha(stl)==a['stl_sha256']
                assert sha(stl.with_suffix('.paint.json'))==a['paint_sha256']
                g=load(folder/'geometry.json');n=load(folder/'native.json')
                assert g['closed'] and g['consistent'] and g['positive_volume'] and g['euler']==2 and g['shells']==1
                assert g['dimensions_mm']==[54.,46.39,57.2] and g['layer_count']==1144 and not g['islands']
                assert n['facets']==g['facets'] and all(n[k]==0 for k in ('bad_vertices','open_or_nonmanifold_edges','degenerate_faces','inconsistent_edges','nonadjacent_bvh_overlaps'))
                for a0,key in [(0,'arc_R'),(0,'arc_L'),(3,'arc_R'),(9,'arc_L')]:
                    assert a['angles'][a0]['visible_samples'][key]>5000
    assert len(load(PRINT/'inspection.json'))==10
    assert len(list(csv.DictReader((PRINT.parent/'BOM.csv').open(encoding='utf-8-sig'))))==40
    assert load(PRINT/'variants/inspection.json')['sku_count_delta']==0
    for rel,h in load(R/'provenance.json')['locked'].items():
        assert sha(PRINT.parents[2]/rel)==h,rel
    print('PASS: 7 MP4 / 84 decoded frames / 2 masters / 40 SKUs; rebuild =',rebuild)
if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--rebuild',action='store_true')
    check(parser.parse_args().rebuild)
