"""F03 metrology. Measurements on reopened STL; contacts on intersecting design volumes."""
from pathlib import Path
import csv, json, itertools
import numpy as np
from PIL import Image
from layers import open_stl
from model import parts,sha,save,REVIEW,PRINT,cup_basis
def load(p):return json.loads(p.read_text(encoding='utf8'))
def csvwrite(path,rows):
    with path.open('w',newline='',encoding='utf8') as fo:
        wr=csv.DictWriter(fo,fieldnames=rows[0].keys());wr.writeheader();wr.writerows(rows)
def intersections(active):
    solids={k:v for k,(_,v) in parts(active).items()}
    links=[]
    for a,b in itertools.combinations(solids,2):
        left,right=solids[a],solids[b]
        u=np.array(left.bounding_box());v=np.array(right.bounding_box())
        if np.any((v[:3]-u[3:])>3) or np.any((u[:3]-v[3:])>3):continue
        volume=(left^right).volume()
        gap=0 if volume>.00001 else left.min_gap(right,4)
        if volume>.00001 or gap<2:
            links.append(dict(part_a=a,part_b=b,shared_mm3=round(volume,5),surface_gap_mm=round(gap,5)))
    reached={'base'}
    for i in range(len(solids)):
        for r in links:
            ends={r['part_a'],r['part_b']}
            if r['shared_mm3']>0 and reached.intersection(ends):reached|=ends
    assert reached==set(solids)
    return links
def sections(m):
    rows=[]
    for z in [2.5,5.025,6.5,9.5,12,15,17,17.5,18,18.5,19,21,24,26,29,32,34.5,38.3,40,43,47,50,54,56]:
        cut=m.slice(z)
        x0,y0,x1,y1=cut.bounds()
        rows.append(dict(z_mm=z,x_mm=round(x1-x0,5),y_mm=round(y1-y0,5),area_mm2=round(cut.area(),5),regions=len(cut.decompose())))
    return rows
def ears(t):
    rows=[]
    for side in [-1,1]:
        origin,n,f=cup_basis(side,False)
        p=t.vertices-origin
        h=p@f;z=p[:,2];d=p@n
        radius=np.hypot(z,h);angle=np.degrees(np.arctan2(z,h))
        along=d-.42-3.58*np.sqrt(np.maximum(0,1-(radius/5.55)**6))
        box=(radius>3.36)&(radius<4.76)&(d>2.9)&(d<4.6)
        crest=box&(along>.37)&(along<.394)
        arc=np.abs(angle[crest])
        assert 48<np.min(arc)<55 and np.max(arc)>175
        assert np.max(along[box&(abs(angle)<40)])<.01
        for k in range(0,360,15):
            sub=box&(np.abs((angle-k+180)%360-180)<2.5)
            rows.append(dict(ear='R' if side<0 else 'L',theta_deg=k,lift_mm=round(float(np.max(along[sub])),5) if sub.any() else None))
        print('arc',side,np.min(arc),np.max(arc),np.max(along[crest]),'towards -Y',-f[1])
    return rows
def measure(stl,folder,active):
    t,m=open_stl(stl)
    g=load(folder/'geometry.json');native=load(folder/'native.json')
    assert g['sha256']==native['sha256']==sha(stl)
    assert not g['islands'] and g['min_overlap']>.95 and g['euler']==2 and g['shells']==1
    assert native['facets']==g['facets'] and native['nonadjacent_bvh_overlaps']==native['degenerate_faces']==native['open_or_nonmanifold_edges']==native['bad_vertices']==0
    links=intersections(active)
    csvwrite(folder/'assembly.csv',links)
    rows=sections(m);csvwrite(folder/'sections.csv',rows)
    csvwrite(folder/'pressline.csv',ears(t))
    print(stl.name,rows[8])
    return rows
def decode_metrics():
    # Independent silhouette check on the clay half of each decoded frame, at Z≈18 and above.
    result=[]
    for name in ['legacy']+[stage+'/'+shape for stage in ['trial','second','final'] for shape in ['standard','active']]:
        folder=REVIEW/name
        meta=load(folder/'audit.json')
        assert sha(folder/'orbit.mp4')==meta['mp4_sha256']==load(folder/'audit.json')['mp4_sha256']
        assert meta['stl_sha256']==load(folder/'geometry.json')['sha256']
        for view in meta['angles']:
            deg=view['degree']
            file=folder/f'{deg:03}.png'
            assert sha(file)==view['sha256']
            pixels=np.asarray(Image.open(file).convert('RGB'),dtype=int)[:,:960]
            mask=(pixels[:,:,0]>78)&(pixels[:,:,0]-pixels[:,:,2]>3)
            y,x=mask.nonzero()
            assert min(x)>2 and max(x)<957 and min(y)>2 and max(y)<957
            widths=[]
            for line in [341,417,540,631]:
                indices=np.where(mask[line])[0];widths.append(int(np.ptp(indices)+1))
            vs=view['visible_samples']
            result.append(dict(stage=name,degree=deg,frame=view['frame'],clay_height_px=int(np.ptp(y)+1),
                  eye_row_px=widths[0],chin_row_px=widths[1],wing_row_px=widths[2],belly_row_px=widths[3],
                  right_arc_samples=vs.get('arc_R'),left_arc_samples=vs.get('arc_L'),right_wing_samples=vs.get('wing_R'),
                  left_wing_samples=vs.get('wing_L'),tail_samples=vs.get('tail_center'),eye_R=vs.get('eye_R'),eye_L=vs.get('eye_L')))
    csvwrite(REVIEW/'angles.csv',result)
if __name__=='__main__':
    both=[]
    for active,flavor,stl in [(False,'standard',PRINT/'F03-chick.stl'),(True,'active',PRINT/'variants/F03-Active.stl')]:
        both.append(measure(stl,REVIEW/'final'/flavor,active))
    ratio=both[1][8]['x_mm']/both[0][8]['x_mm']
    assert abs(ratio-.85)<.003,ratio
    print('ratio',ratio)
    decode_metrics()
