"""Freeform peltate leaf and the shallow puddle diorama."""
from forms import *
from courier import head_top
from math import exp


def leaf(a,r):
    # From the petiole to the rim. Each main vein terminates at a lobe.
    s,c=sin(a),cos(a)
    wave=sin(11*a+.82)+.34*cos(5*a+.7)+.15*sin(17*a+.21)
    f=r*(1+r**2*(.021*wave+.018*cos(3*a)))
    x=.347-.248*r+2.139*f*s
    y=.069-1.844*f*c
    z=4.922-1.398*r**1.04-.715*r*s+.645*r*c
    z+=r**1.45*(.036*wave+.077*sin(a*3-.6))
    z+=r**4*(.072*wave+.053*cos(a*2))
    z+=.121*r**3*max(0,c)**2
    z+=.095*exp(-((s+.98)**2+(c-.165)**2)*18)*r**4
    if r<.94:
        top=head_top(x,y)
        if top>0:
            z=max(z,top+.088)
    return V((x,y,z))


def drop(name,parent,at,h,r,mat='Dew',lean=0):
    # Apex at mount, round bottom; each droplet is an actual closed solid.
    return profile(name,parent,at,[(v*h,k*r,k*r,0) for v,k in
           [(-1,.05),(-.966,.51),(-.90,.81),(-.81,.982),(-.72,1.01),
            (-.58,.948),(-.438,.72),(-.21,.364),(-.05,.172),(.026,.10)]],mat,(0,lean,0),n=48,sub=2)


def leaf_hat(root):
    pivot=V((.347,.069,4.55))
    hat=control('CTRL.Lotus',root,pivot,O,'07  Lotus',.52)
    def place(a,r):
        return leaf(a,r)-pivot
    rows=[]
    for off,seq in [(0,range(32)),(-.083,reversed(range(32)))]:
        for i in seq:
            r=.004+.996*i/31
            rows.append([place(a,r)+V((0,0,off)) for a in times(176)])
    rings('Undulating leaf',hat,rows,'Linden',sub=1)
    # A small shaped saddle seats inside the leaf rather than piercing its top.
    support=[]
    for t,r in [(0,.094),(.035,.104),(.28,.117),(.68,.115),(.96,.114),(1,.113)]:
        row=[]
        for a in times(72):
            p=place(a,r)
            h=head_top(p.x+pivot.x,p.y+pivot.y)-pivot.z-.079
            p.z=h*(1-t)+(p.z-.049)*t
            row.append(p)
        support.append(row)
    rings('Hat stay',hat,support,'Tendril',sub=1)
    rim=[place(a,1)+V((0,0,-.041)) for a in times(352)]
    tube('Rolled lamina',hat,rim,.046,'Lime',True,n=12)
    for j in range(11):
        a=(j*TAU+.75)/11
        def vein(t,offset=0):
            return place(a-.054*sin(t*pi)+offset,t)+V((0,0,.004))
        tube('Midrib %02d'%j,hat,[vein(.019+.969*i/40) for i in range(41)],
             lambda t:.009+.021*(1-t)**1.29,'Midrib',n=9)
        for sign,k in [(-1,.35),(1,.48),(-1,.625),(1,.722)]:
            path=[vein(k+(.982-k)*u/19,sign*(.176 if k<.6 else .092)*(u/19)**1.28) for u in range(20)]
            tube('Leaf veins',hat,path,lambda t:.0045+.007*(1-t),'Midrib',n=7)
            for fork in (5,11):
                twig=[vein(k+(.982-k)*u/19,sign*((.176 if k<.6 else .092)*(u/19)**1.28+.052*(u-fork)/(19-fork))) for u in range(fork,20)]
                tube('Fine vein',hat,twig,lambda t:.0058-.0022*t,'Midrib',n=6)
    spiral=chain(
        bez([(0,0,-.087),(-.083,0,.28),(.052,.012,.539),(.314,.008,.508)]),
        bez([(.314,.008,.508),(.576,.001,.482),(.593,-.04,.132),(.34,-.065,.179)]))
    spiral=[p+V((0,0,.349)) for p in spiral]
    tube('Fiddlehead',hat,spiral,lambda t:.140-.045*t,'Tendril',n=24,sub=1)
    oval('Fiddlehead tip',hat,spiral[-1],(.096,.096,.096),'Tendril')
    for a,r,sz in [(-.445,.888,.152),(.301,.828,.125),(-.758,.935,.038),
                   (-.693,.909,.021),(1.332,.795,.055),(2.308,.704,.112),
                   (3.12,.654,.119),(3.92,.74,.102),(-1.37,.58,.072)]:
        p=place(a,r)
        u=place(a+.001,r)-place(a-.001,r)
        v=place(a,r+.001)-place(a,r-.001)
        normal=v.cross(u).normalized()
        oval('Leaf dew',hat,p+normal*(sz*.627),(sz,sz,sz*.93),'Dew',n=40,m=24)
    tip=place(-1.441,1)
    drop('Last raindrop',hat,tip+V((-.025,-.004,-.044)),.735,.218,lean=.107)
    # The ribbon folds over a dark forked tail. The gold tile is on the outer fold.
    at=place(.818,.793)
    tab=control('CTRL.Bookmark',hat,at+V((.035,-.099,.185)),(-.526,.478,.131),'08  Folded tag',.22)
    section=chain(bez([(-.314,.018,-.323),(-.314,.026,.15),(-.314,.023,.37),(-.314,-.167,.37)]),
                  bez([(-.314,-.167,.37),(-.314,-.323,.37),(-.314,-.32,.25),(-.314,-.32,-.333)]))
    rows=[]
    for idx,point in enumerate(section):
        d=(section[min(idx+1,len(section)-1)]-section[max(idx-1,0)]).normalized()
        across=V((1,0,0))
        normal=across.cross(d)
        rows.append([point+across*u+normal*v for u,v in [(0,-.05),(.625,-.05),(.625,.05),(0,.05)]])
    rings('Lagoon fold',tab,rows,'Bookmark',bevel=.044)
    for i in [-1,1]:
        x=i*.053
        box('Swallowtail',tab,(x+.32,-.137,-.333+i*.09),(.197,.113,.96),'Ink blue',.052,
            (0,-1.115-i*.121,0))
    box('Ribbon keeper',tab,(0,-.128,-.162),(.396,.349,.14),'Ink blue',.054)
    diamond('Amber tab stud',tab,(-.039,-.387,-.076),.229).rotation_euler.y-=.459
    return hat


def puddle(scene):
    pond=control('CTRL.Puddle',scene,group='09  Ripple stand')
    def edge(a,t,z):
        w=1+.041*sin(a*5+.44)+.047*sin(a*3-.7)+.025*cos(a*7+.5)
        return V((-.354+2.525*sin(a)*w*t,.013-1.583*cos(a)*w*t,z))
    rows=[[edge(a,r,z) for a in times(160)] for r,z in [(.81,-.261),(.964,-.261),
          (.993,-.225),(1.001,-.156),(1.,-.092),(.989,-.036),(.962,-.005),(.893,0),(.62,0)]]
    rings('Blue glass pool',pond,rows,'Pond',sub=2)
    tube('Lens edge',pond,[edge(a,.967,-.023) for a in times(240)],.016,'Tide',True)
    for x,y,spread in [(.35,-.17,.97),(-1.00,-.527,1)]:
        for j,r in enumerate([.461,.582,.727]):
            path=[(x+spread*r*sin(a)*(1+.035*sin(4*a)),y-r*.893*cos(a),.003+.006*sin(3*a)) for a in times(80)]
            tube('Capillary ring',pond,path,.022-j*.004,'Tide',True)
    # A clear sculpted splash touches the lifted sole and braces it from below.
    support=control('CTRL.Splash',pond,(-.886,-.348,-.018))
    rows=[]
    for j in range(16):
        t=j/15
        points=[]
        for a in times(48):
            radius=.111+.182*(1-t)**3+.067*t*t+.028*sin(5*a+.35)
            points.append((radius*sin(a),-radius*cos(a),t*(.256+.088*cos(4*a)+.042*sin(a))))
        rows.append(points)
    rings('Load bearing crest',support,rows,'Tide',sub=1)
    for h,x,y,r,lean in [(.349,1.45,.41,.112,-.56),(.191,1.677,-.29,.067,.36),(.337,-1.50,-.778,.095,.71),
                         (.47,-1.612,-.20,.094,.855),(.16,.998,-.75,.084,-.25),(.086,-.51,.855,.067,.32)]:
        x-=.12
        profile('Splash tip',pond,(x,y,-.009),[(h*v,r*k,r*k,0) for v,k in [(0,1.21),(.14,.762),(.51,.45),
                (.727,.801),(.89,.79),(.994,.47),(1,.046)]],'Tide',(0,-lean,0),n=24,sub=1)
    for x,y,r in [(-2.02,-.705,.085),(-.026,-.814,.084),(-.312,-1.14,.052),(1.438,.21,.093),
                  (-1.859,.525,.077),(1.614,-.642,.041)]:
        oval('Rain pearl',pond,(x,y,.015),(r,r,.754*r),'Dew')
    plant=control('CTRL.Seedling',pond,(-2.241,-.247,-.02),group='10  Seedling')
    for i,(az,lean,h,w) in enumerate([(-1.29,.81,.664,.136),(.245,.25,.656,.157),(1.472,.869,.533,.145)]):
        sprig=control('Blade %d'%i,plant,rot=(lean,0,az))
        rows=[]
        for j in range(23):
            t=.004+.992*j/22
            k=sin(t*pi)**.61*(.61+.67*t)
            rows.append([(w*sin(a)*k,.06*k*cos(a)-.08*t*t+.061*(sin(a)*k)**2,h*t) for a in times(26)])
        rings('Arrow leaf',sprig,rows,'Pea' if i==1 else 'Sprout',sub=1)
        tube('Petiole',sprig,[(0,-.08*t*t-.06*sin(t*pi)**.61*(.61+.67*t),h*t) for t in [j/20 for j in range(20)]],
             lambda t: .005+.014*(1-t),'Linden')
    oval('Sprout foot',plant,(0,0,.034),(.13,.086,.065),'Pea')
