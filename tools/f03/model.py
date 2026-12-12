"""F03 sculpture. Z-up, -Y front, mm. All production surfaces are solid."""
from pathlib import Path
import json, hashlib
import numpy as np
from scipy.interpolate import CubicSpline
import manifold3d as md
import trimesh

M=md.Manifold
ROOT=Path(__file__).resolve().parents[2]
PRINT=ROOT/'studio/merch/print'
REVIEW=ROOT/'studio/merch/review/f03'
def save(file,data):
    file.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8',newline='\n')
def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()
def ball(x,y,z,a,b,c,n=64):
    return M.sphere(1,n).scale((a,b,c)).translate((x,y,z))
def loft(rings,ends,flip=False):
    """Loft closed rings. Each adjacent pair shares the exact same indexed seam."""
    count,width,_=rings.shape
    v=np.concatenate((rings.reshape(-1,3),np.array(ends)),axis=0)
    i=np.arange(count*width).reshape(count,width)
    j=np.roll(i,-1,axis=1)
    faces=np.concatenate([np.stack(t,axis=-1).reshape(-1,3) for t in [
        (i[:-1],j[:-1],j[1:]),(i[:-1],j[1:],i[1:]),
        (j[0],i[0],0*i[0]+v.shape[0]-2),(i[-1],j[-1],0*i[0]+v.shape[0]-1)]])
    if flip:faces=faces[:,::-1]
    m=M(md.Mesh(np.ascontiguousarray(v,'f'),np.ascontiguousarray(faces,'uint32')))
    assert m.status()==md.Error.NoError and m.volume()>0
    return m
def torso(active,trial=False,refine=True):
    # Both skins meet the same cheek ring with identical derivatives at z=32.
    levels=np.array([3,4.8,7,11,15,18,22,26,29,32,34,37,40,43,45,47,47.8,48])
    radii=np.array([0,8,12.9,16.5,18.15,18.6,18.03,16.35,14.65,13.28,13.12,12.85,12.07,10.37,8.2,4.98,2.28,0])
    depths=np.array([0,6.8,11.3,14.55,16.3,16.75,16.28,14.8,13.4,12.2,12,11.82,11.05,9.47,7.6,4.45,2.05,0])
    s=np.r_[0,np.cumsum(np.hypot(np.diff(radii),np.diff(levels)))]
    spline=CubicSpline(s,np.c_[radii,depths,levels],bc_type=((1,[1,.88,0]),(1,[-1,-.88,0])))
    rx,ry,z=spline(np.linspace(0,s[-1],205)[1:-1]).T
    taper=np.clip((32-z)/10,0,1)
    blend=taper*taper*(3-2*taper)
    if not trial:
        rx*=1.06
        ry*=1.065
    if active:
        shoulder=np.clip((32-z)/14,0,1)
        join=shoulder*shoulder*(3-2*shoulder) if refine else blend
        rx*=1-.15*join
        ry*=1-.085*join
    cy=-.9+.92*blend
    a=np.arange(192)*2*np.pi/192
    return loft(np.stack([rx[:,None]*np.cos(a),cy[:,None]+ry[:,None]*np.sin(a),
      np.broadcast_to(z[:,None],(len(z),len(a)))],axis=-1),[(0,0,3),(0,-.9,48)])
def sweep(knots,depth,n=56):
    """Planar spline tube in XZ with hemispherical ends. Knots are x,z,r."""
    path=CubicSpline(np.arange(len(knots)),knots,axis=0)
    t=np.linspace(0,len(knots)-1,n)
    x,z,r=path(t).T
    a,b,_=path(t,1).T
    norm=np.hypot(a,b)
    a/=norm;b/=norm
    points=[]
    u=np.arange(36)*2*np.pi/36
    for k in range(n):
        alphas=[0.]
        if k==0: alphas=list(np.linspace(-np.pi/2,0,10)[1:])
        if k==n-1:alphas=list(np.linspace(0,np.pi/2,10)[:-1])
        for alpha in alphas:
            tangent=r[k]*np.sin(alpha)
            rad=r[k]*np.cos(alpha)
            points.append(np.stack((x[k]+a[k]*tangent+b[k]*rad*np.cos(u),depth+rad*np.sin(u),
                              z[k]+b[k]*tangent-a[k]*rad*np.cos(u)),axis=1))
    return loft(np.array(points),[(x[0]-a[0]*r[0],depth,z[0]-b[0]*r[0]),
          (x[-1]+a[-1]*r[-1],depth,z[-1]+b[-1]*r[-1])])
def cup_settings(trial):
    return dict(yaw_deg=32 if trial else 41, radius=4.28 if trial else 4.05,half_width=.88 if trial else .66,
                height=.52 if trial else .39,half_gap_deg=44 if trial else 53)
def cup_basis(side,trial):
    a=np.deg2rad(cup_settings(trial)['yaw_deg'])
    anchor=[side*11.20,-4.86,37.35] if trial else [side*12.3,-4.32,38.30]
    return np.array(anchor),np.array([side*np.cos(a),-np.sin(a),0]),np.array([-side*np.sin(a),-np.cos(a),0])
def rib_distance(h,z,trial):
    d=cup_settings(trial)
    r=d['radius'];a=np.deg2rad(d['half_gap_deg'])
    return np.where(np.abs(np.arctan2(z,h))>=a,np.abs(np.hypot(h,z)-r),
        np.hypot(h-r*np.cos(a),np.abs(z)-r*np.sin(a)))
def ear(side,trial,refine=True):
    # Forward axis is the orthogonal projection of the bill vector onto this cup.
    # Sample a raised cosine directly on the shell, avoiding a second glued-on part.
    center,out,forward=cup_basis(side,trial)
    c=cup_settings(trial)
    a=np.arange(232)*2*np.pi/232
    rings=[]
    for t in np.linspace(0,np.pi,153)[1:-1]:
        r=(5.88 if trial else 5.55)*np.sin(t)
        h=r*np.cos(a); z=r*np.sin(a)
        dist=rib_distance(h,z,trial)
        lift=c['height']*np.cos(np.pi/2*np.minimum(1,dist/c['half_width']))**2 if t>np.pi/2 else 0
        length=(1.64-2.60*np.cos(t) if trial else .42-3.58*np.cos(t))+lift
        if refine and t>np.pi/2:
            # A low crown and rolled edge keep the same narrow bead legible at grazing angles.
            length=.42+3.58*np.sqrt(max(0,1-np.sin(t)**6))+lift
        rings.append(center+forward*h[:,None]+np.outer(z,[0,0,1])+np.outer(np.broadcast_to(length,h.shape),out))
    return loft(np.array(rings),[center-.96*out,center+4.24*out] if trial else [center-3.16*out,center+4*out],flip=side==1)
def parts(active=False,trial=False,refine=True):
    refine=refine and not trial
    shapes={}
    def add(name,color,m):
        assert m.status()==md.Error.NoError and m.volume()>0,name
        shapes[name]=(color,m.as_original())
    add('base','465785',M.cylinder(5,27,27,quality=144).scale((1,.82,1)))
    add('body','FFD258',torso(active,trial,refine))
    add('band','4A426A',sweep([[-12.5,37.9,1.44],[-11.75,42,1.42],[-8.6,45.8,1.4],[0,48,1.45],
        [8.6,45.8,1.4],[11.75,42,1.42],[12.5,37.9,1.44]],-2.4,90))
    add('curl_back','E9AD55',ball(.05,-2.96,51.38,3.18,1.76,3.86) if refine else ball(.05,-2.45,51.62,3.63,2.37,4.30))
    add('curl','FFBD32',sweep([[-1.12,47.9,1.52],[1.2,49.6,1.85],[2.98,52.3,2.13],
        [1.66,54.83,2.04],[-1.26,55.28,1.82],[-3.42,53.54,1.56],[-3.26,51.48,1.29],[-1.92,51.36,1.05]],-3.16 if refine else -3.46))
    # The final high point is calibrated after the union.
    add('tail_root','F6B840',ball(0,14.3,16.6,7.0,5.55,5.33) if trial else ball(0,13.2,16.8,7,7.46,5.33))
    add('tail_center','FFCB46',ball(0,19.42,20,3.85,4.83,5.66))
    for s in (-1,1):
        suffix='_R' if s<0 else '_L'
        def pair(name,col,m):add(name+suffix,col,m)
        pair('tail','FFD258',ball(0,0,0,3.54,4.18,4.72).rotate((-28,s*16,0)).translate((s*4.3,17.9,18.3)))
        x=15.9 if not active else 13.65
        wing=ball(0,0,0,4.05,4.9,8.35,80).rotate((19,-s*38,0))
        if not trial:
            # Fold each lower wing tip back into the shoulder. Keep identical local shape.
            def tuck(p):
                u,v,w=p
                return (u-s*4.15*max(0,-w/6.82)**3,v,w)
            wing=wing.warp(tuck)
        pair('wing','FFD258',wing.translate((s*x,-7.7,24.7)))
        pair('web','F5853E',ball(s*5.9,-6.1,5.83,4.25,4.48,2.51,48))
        for i in range(3):
            pair('toe'+str(i),'F5853E',ball(s*(6.45+i*2.91),-10.5+.62*i,6.63,2.68,4.4-.25*i,2.85,44))
        center,out,forward=cup_basis(s,trial)
        pair('pad','39344F',ball(0,0,0,3.1,6.1 if trial else 5.93,6.32 if trial else 6.08).rotate((0,0,-s*cup_settings(trial)['yaw_deg'])).translate(center-.52*out))
        pair('cup','50537C',ear(s,trial,refine))
        x=s*5.42
        if not trial:
            pair('eye','FFF6E5',ball(x,-11.46,38.55,2.98,1.44,3.48,80))
            pair('iris','774224',ball(x-s*(.26 if refine else .40),-12.29,38.48,2.10 if refine else 2.04,.98,2.72,72))
            pair('light','FFFEF8',ball(x-s*.62,-13.01,39.5,.66,.40,.68,40))
            continue
        pair('eye','FFF6E5',ball(x,-10.84,38.44,2.93,1.60,3.54,80))
        pair('iris','734124',ball(x-s*.55,-11.89,38.26,1.96,1.04,2.73,64))
        pair('light','FFFEF8',ball(x-s*.84,-12.74,39.28,.67,.44,.68,36))
    def lip(p):
        x,y,z=p
        return (x,y,z+.46*np.exp(-3*x*x)-.19 if trial else z+.54*np.exp(-5*x*x)+.17*x*x-.21)
    add('smile','A2472C',ball(0,-12.44,34.61,3.05,2.22,1.62) if trial else ball(0,-13.21,34.77,2.88,3.47,1.84))
    bottom=ball(0,-12.93,33.83,2.59,2.99,1.16) if trial else ball(0,-13.13,33.78,2.58,3.45,1.18)
    if refine:
        bottom=bottom.warp(lambda p:(p[0],p[1],p[2]+.91*(p[0]/2.58)**2-.16))
    add('lower_bill','F5853E',bottom)
    add('upper_bill','FF953D',M.sphere(1,88).warp(lip).scale((4.05,4.6,1.24)).translate((0,-13.12,35.56) if trial else (0,-13.8,35.92)))
    return shapes
def build(output,active=False,trial=False,refine=True):
    shapes=parts(active,trial,refine)
    union=M.batch_boolean([m for c,m in shapes.values()],md.OpType.Add)
    solid=union.simplify(.003)
    print('solid',solid.status(),solid.genus(),len(solid.decompose()),solid.bounding_box(),flush=True)
    assert solid.status()==md.Error.NoError and solid.genus()==0 and len(solid.decompose())==1
    raw=solid.to_mesh()
    points=np.array(raw.vert_properties[:,:3],float); faces=raw.tri_verts
    top=points[:,2]>49
    points[top,2]=49+(points[top,2]-49)*8.2/(points[:,2].max()-49)
    mesh=trimesh.Trimesh(points,faces,process=False)
    output=Path(output);output.parent.mkdir(parents=True,exist_ok=True)
    mesh.export(output)
    names=list(shapes);colors=[c for c,m in shapes.values()]
    lookup={m.original_id():i for i,(c,m) in enumerate(shapes.values())}
    ids=np.empty(len(faces),int)
    for a,b,oid in zip(raw.run_index,raw.run_index[1:],raw.run_original_id):
        if b>a:ids[a//3:b//3]=lookup[oid]
    mid=points[faces].mean(axis=1)
    def tint(name,col,mask):
        ids[mask]=len(names);names.append(name);colors.append(col)
    x,y,z=mid.T
    for s,suf in [(-1,'_R'),(1,'_L')]:
        p,n,f=cup_basis(s,trial)
        dist=rib_distance((mid-p)@f,z-p[2],trial)
        tint('arc'+suf,'78A7B2',(ids==names.index('cup'+suf))&(dist<cup_settings(trial)['half_width']*.92)&((mid-p)@n>1.65))
    if trial:tint('belly','FFE8AF',(ids==names.index('body'))&(y<0)&((x/(11.6 if active else 13.65))**2+((z-15.4)/11.55)**2<1))
    if trial:tint('blush','F4A274',(ids==names.index('body'))&(y<0)&(((abs(x)-8.5)/1.94)**2+((z-34.15)/1.32)**2<1))
    at=np.r_[0,np.flatnonzero(np.diff(ids))+1,len(ids)]
    save(output.with_suffix('.paint.json'),dict(skin='trial' if trial else ('active' if active else 'standard'),stl=sha(output),names=names,rgb=colors,runs=[[int(a),int(b),int(ids[a])] for a,b in zip(at,at[1:])]))
    t=trimesh.load_mesh(output)
    assert t.is_watertight and t.is_volume and t.is_winding_consistent and t.euler_number==2 and t.body_count==1
    assert np.all(t.area_faces>0) and t.bounds[0,2]==0
    return dict(file=output.name,xyz_mm=t.extents.round(3).tolist(),triangles=len(t.faces),volume_cm3=round(t.volume/1000,2),
                watertight=True,shells=1,euler=2,base_z_mm=0)

if __name__=='__main__':
    import sys
    print(build(sys.argv[1],'--active' in sys.argv,'--trial' in sys.argv,'--second' not in sys.argv))
