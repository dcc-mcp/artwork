# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow==13.0.0","pypdf>=6"]
# ///
"""Package distinct audiences without publishing anything or fetching a branch."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

from PIL import Image
from pypdf import PdfReader

ROOT = Path(__file__).resolve().parents[1]
STUDIO = ROOT / 'studio'
OUT = ROOT / 'output' / 'kits'
SYSTEM = json.loads((STUDIO/'system.json').read_text(encoding='utf8'))

def verify():
    for slug,kind,count in [('pm','png',16),('crew','gif',8)]:
        base=STUDIO/'wechat'/slug
        files=sorted((base/kind).glob('*.'+kind))
        assert len(files)==count
        for f in files:
            with Image.open(f) as im:
                assert im.size==(240,240) and f.stat().st_size<=500000
                assert im.n_frames==(10 if kind=='gif' else 1)
                if kind=='gif':
                    assert im.info.get('loop')==0
                frames=set()
                for idx in range(im.n_frames):
                    im.seek(idx)
                    frame=im.convert('RGBA')
                    assert frame.getpixel((0,0))[3]==0, f
                    assert frame.getchannel('A').getextrema()==(0,255)
                    if kind=='gif':
                        assert im.info['duration']==120
                    frames.add(hashlib.sha256(frame.tobytes()).digest())
                assert len(frames)>=(5 if kind=='gif' else 1), f
        for name in ('icon','cover','banner'):
            with Image.open(base/(name+'.png')) as image:
                pixel=image.convert('RGBA').getpixel((0,0))
                assert pixel[3]==(255 if name=='banner' else 0)
    for f in sorted((STUDIO/'merch/plush').glob('*.pdf')):
        box=PdfReader(f).pages[0].mediabox
        assert all(abs(float(size)*25.4/72-exact)<.01 for size,exact in zip((box.width,box.height),(420,297)))
    print('24 stickers, six album images and A3 pattern page boxes verified')

def bill():
    records=json.loads((STUDIO/'merch/print/inspection.json').read_text(encoding='utf8'))
    with (STUDIO/'merch/BOM.csv').open('w',encoding='utf-8-sig',newline='') as out:
        rows=csv.writer(out,lineterminator='\n')
        rows.writerow(['款号','角色','首件','工艺','尺寸参考 mm','材料建议','单价','开版费','起订量','交期','样号','实测','签样结论'])
        for p in SYSTEM['profiles'].values():
            sku=p['sku']
            info=next(r for r in records if r['file'].startswith('F'+sku+'-'))
            dims=' × '.join(str(v) for v in info['xyz_mm'])
            body=int(sku)<=2
            for prefix,craft,dim,material in [
                ('M','整背磁贴','直径 58','柔性磁片 0.8 + 印刷哑膜'),
                ('K','透明挂件','50 × 58 × 3','透明亚克力 + 25 圈'),
                ('P','绣花公仔' if body else '双片印花抱枕',
                 '140 × 122 × 78 净样' if sku=='01' else '直径 138 × 72 净样' if body else '直径 138 净样',
                 '聚酯短毛绒 + 聚酯填充'),
                ('F','连体摆件' if int(sku)<=3 else '浮雕章',dims,'素色树脂')]:
                rows.writerow([prefix+sku,p['pet'],1,craft,dim,material]+['']*7)

def pack(name,paths):
    items={}
    for rel in paths:
        src=ROOT/rel
        if not src.exists():
            raise FileNotFoundError(src)
        for f in (sorted(src.rglob('*')) if src.is_dir() else [src]):
            if f.is_file() and '__pycache__' not in f.parts:
                items[f.relative_to(ROOT).as_posix()]=f.read_bytes()
    checks=''.join(hashlib.sha256(b).hexdigest()+' *'+k+'\n' for k,b in items.items())
    archive=OUT/(name+'.zip')
    with ZipFile(archive,'w') as z:
        for key,data in {**items,'SHA256SUMS':checks.encode()}.items():
            z.writestr(ZipInfo(key),data,compress_type=ZIP_DEFLATED)
    with ZipFile(archive) as z:
        assert z.testzip() is None
    print(name,len(items),archive.stat().st_size)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--bill',action='store_true')
    options=parser.parse_args()
    verify()
    if options.bill:
        bill()
    OUT.mkdir(exist_ok=True,parents=True)
    pack('01-WeChat',['studio/wechat','studio/proofs/wechat.png','studio/proofs/crew-stickers.png'])
    pack('02-Factory-P1',['studio/merch'])
    pack('03-Buddy-Ink',['studio/font','tools/font','studio/system.json',
         'studio/wechat/pm/meanings.csv','studio/wechat/crew/meanings.csv'])
    pack('04-Product',['studio/brand','studio/pets','studio/ui','studio/system.json',
         'studio/art/workflows','studio/proofs','NOTICES.md'])
    pack('05-Animation',['studio/production','tools/models','studio/font/BuddyInkDisplay.ttf','studio/system.json',
         'studio/art/cover.webp','studio/art/gear.webp','studio/art/turn.webp','studio/art/level.webp',
         'studio/art/rig.webp','studio/art/fx.webp','studio/art/introC.webp','studio/art/cel.webp','NOTICES.md'])
    pack('06-Cast',['studio/art','studio/pets','studio/system.json','NOTICES.md'])
