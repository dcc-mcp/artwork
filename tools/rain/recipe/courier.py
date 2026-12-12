"""Rain mail: face, costume, bag, letter and articulated shoes."""
from forms import *
from math import exp

HEAD = V((.070,.025,3.055))
TILT = .222
HX, HY, HZ = 1.516, 1.224, 1.225


def palette():
    paint('Rice','FFE1CD',.46,.07,grain=.32,sss=.044)
    paint('Almond','FFF1DC',.24,.28,sss=.03)
    paint('Socket','C89A74',.51,.056)
    paint('Chocolate','49241D',.33,.15)
    paint('Roast','301915',.21,.19)
    paint('Caramel','754025',.30,.26)
    paint('Glow','FFF6DD',.19,.28)
    paint('Smile','541F20',.56,0)
    paint('Tongue','FA8271',.44)
    paint('Peach','FFAA8C',.53,.07)
    paint('Flush','E85C40',.44,.13)
    paint('Linden','A8C332',.49,.10,grain=.37,sss=.045)
    paint('Midrib','C6D14E',.48,.14,grain=.19)
    paint('Lime','BCD349',.36,.17,grain=.21)
    paint('Tendril','98B32C',.49,.13,grain=.31)
    paint('Bookmark','13B8C4',.42,.15,grain=.20)
    paint('Ink blue','264B7C',.47,.07,grain=.15)
    paint('Raincoat','C0E7D3',.19,.40,transmission=.61,ior=1.44)
    paint('Mint trim','7EBCAB',.23,.40,transmission=.22)
    paint('Collar','91C3A6',.30,.40,grain=.058)
    paint('Flax','FFF6DB',.52,.055)
    paint('Persimmon','FF8105',.25,.35,grain=.033)
    paint('Marmalade','FF9D21',.35,.30)
    paint('Gum','D76716',.40,.12)
    paint('Honey','E8971D',.28,.22,.44)
    paint('Brass','FFC437',.26,.29,.53)
    paint('Paper','FFD693',.51,.09,grain=.25)
    paint('Vellum','FFE4B1',.48,.14,grain=.21)
    paint('Fold','D69A54',.52,.04)
    paint('Poppy','B52D29',.43,.125,grain=.31)
    paint('Rosewood','812D2B',.48,.12,grain=.09)
    paint('Seal red','CE3B32',.46,.16,grain=.22)
    paint('Thread','EB805D',.47,.09)
    paint('Pond','8EE6E6',.069,.69,transmission=.81,ior=1.45)
    paint('Tide','AAF0F3',.051,.65,transmission=.68,ior=1.46)
    paint('Dew','B4F2FF',.044,.55,transmission=.88,ior=1.49)
    # A tinted resin core catches the diffuse light under the glaze.
    for name,power in [('Pond',.19),('Tide',.22),('Dew',.098)]:
        resin=materials[name].node_tree.nodes.get('Principled BSDF')
        resin.inputs['Emission Color'].default_value=materials[name].diffuse_color
        resin.inputs['Emission Strength'].default_value=power
    paint('Pea','7DA63C',.43,.16,grain=.15)
    paint('Sprout','9FBE38',.41,.13,grain=.16)
    paint('Studio','F4E9DA',.71,.01)


def power(x,p=.94):
    return (-1 if x<0 else 1)*abs(x)**p


def longitude(z):
    return (max(0,1-abs(z)**(2/.94))**(.94/2))*(1-.105*z)


def fy(x,z):
    return -HY*sqrt(max(.0001,longitude(z/HZ)**2-(x/HX)**2))


def head_top(x,y):
    # Binary search the upper surface in world coordinates for the leaf lining.
    def inside(z):
        d = V((x,y,z))-HEAD
        h = sin(TILT)*d.x+cos(TILT)*d.z
        w = cos(TILT)*d.x-sin(TILT)*d.z
        return (w/HX)**2+(d.y/HY)**2 <= longitude(h/HZ)**2
    lo,hi = HEAD.z - .16*x,4.6
    if not inside(lo):
        return 0
    for _ in range(15):
        mid = (lo+hi)*.5
        if inside(mid):
            lo = mid
        else:
            hi = mid
    return lo


def face_patch(name,head,x,z,rx,rz,color,level=.012,thick=.018,angle=0):
    def row(r,d):
        res=[]
        for a in times(48):
            u,v=rx*r*cos(a),rz*r*sin(a)
            xx,zz = x+u*cos(angle)-v*sin(angle), z+u*sin(angle)+v*cos(angle)
            res.append((xx,fy(xx,zz)-d,zz))
        return res
    rows=[row(.41,level-thick),row(.98,level-thick),row(1,level*.7),row(.965,level)]
    rows += [row(f,level+thick*(1-f*f)*.62) for f in (.88,.68,.42,.18,.025)]
    return rings(name,head,rows,color)


def eye(head,side,x,z):
    # A sphere in eye space becomes an oval after the socket's scale.
    turning = -.46 if x<0 else .26
    orb = control('CTRL.Eye.'+side,head,(x,fy(x,z)+(.071 if side=='L' else .098),z),(-.16,0,turning))
    orb.scale=(.448,.354,.458)
    oval('Porcelain sclera.'+side,orb,O,(1,1,1),'Almond',n=64,m=40)
    # A hairline lip traces the intersection of the eyeball and the bun.
    rim=[]
    for a in times(112):
        low,high=0,pi
        for _ in range(17):
            k=(low+high)*.5
            d=V((sin(k)*cos(a),-cos(k),sin(k)*sin(a)))
            p=orb.location+orb.rotation_euler.to_matrix()@(d*orb.scale)
            if p.y<fy(p.x,p.z):
                low=k
            else:
                high=k
        rim.append(d)
    tube('Socket rim.'+side,orb,rim,.018,'Socket',True,n=8)
    gaze=control('CTRL.Look.'+side,orb,size=1.09)
    gaze['usage']='Rotate locally around X and Z. Timeline 1 = coffee, 2 = daydream.'
    inv=orb.rotation_euler.to_matrix().inverted()
    def cap(name,color,offset,rad,radius,slow_rad,slow_offset=None):
        def point_cloud(dream):
            yaw=(-.786 if side=='L' else -.889) if dream else (-.497 if side=='L' else -.696)
            pitch=(.535 if dream else .37)
            view=inv @ Euler((-pitch,0,yaw)).to_matrix()
            dx,dz=slow_offset if dream and slow_offset else offset
            arc=slow_rad if dream else rad
            points=[]
            for rr,depth in [(1.,.988),(1.,radius-.006),(.975,radius),(.82,radius+.003),
                             (.65,radius+.005),(.42,radius+.007),(.20,radius+.008),(.005,radius+.008)]:
                for a in times(48):
                    h=dx+cos(a)*rr*arc
                    v=dz+sin(a)*rr*arc
                    k=sqrt(h*h+v*v)
                    points.append(view @ V((h*sin(k)/k,-cos(k),v*sin(k)/k))*depth)
            return points
        p=point_cloud(False)
        ob=rings(name+'.'+side,gaze,[p[i:i+48] for i in range(0,len(p),48)],color)
        ob.shape_key_add(name='Coffee')
        key=ob.shape_key_add(name='Daydream')
        for vertex,co in zip(key.data,point_cloud(True)):
            vertex.co=co
        for frame,weight in [(1,0),(2,1)]:
            key.value=weight
            key.keyframe_insert('value',frame=frame)
        key.value=0
    cap('Tea rim','Caramel',(0,0),.652,1.012,.265)
    cap('Iris','Chocolate',(0,.025),.607,1.031,.248)
    cap('Pupil','Roast',(0,.112),.493,1.049,.209,(0,.03))
    cap('Pearl','Glow',(-.155,.303),.148,1.076,.037,(-.06,.117))
    cap('Spark','Glow',(.26,-.058),.063,1.074,.008,(.11,-.042))


def make_head(root):
    head=control('CTRL.Mochi',root,HEAD,(0,TILT,0),'01  Mochi')
    rows=[]
    for j in range(1,72):
        z=power(-cos(pi*j/72))
        k=longitude(z)
        rows.append([(HX*k*sin(a),-HY*k*cos(a),HZ*z) for a in times(112)])
    rings('Rice bun',head,rows,'Rice',sub=1)
    eye(head,'R',-.758,.306)
    eye(head,'L',.495,.315)
    for side,x in [('R',-1.015),('L',.808)]:
        face_patch('Peach.'+side,head,x,-.255,.245,.144,'Peach')
        for off in (-.064,.064):
            face_patch('Blush.'+side,head,x+off,-.251,.025,.076,'Flush',.033,.018,-.52)
    face_patch('Surprised O',head,-.164,-.246,.108,.137,'Smile',.016,.025)
    face_patch('Little tongue',head,-.164,-.324,.070,.046,'Tongue',.042,.024)
    return head


def cape_surface(a,t,offset=0):
    flare = .5*t + .5*t**1.51
    fold = sin(11*a+.67*t+.47)+.41*cos(6*a-1.3*t)+.27*sin(4*a+1)
    volume = .075*(.13+.87*t)*fold
    xrad = 1.098 + .833*flare + volume + offset
    yrad = .833 + .626*flare + volume + offset
    z = 2.184 - 1.119*t - (.125+.145*t)*sin(a) + .038*t*sin(6*a+.47)
    return V((.045 + xrad*sin(a), -.002-yrad*cos(a), z))


def cape(root):
    base=control('CTRL.Cape',root,O,O,'02  Rainwear')
    rows=[]
    for delta,seq in [(.024,range(22)),(-.030,reversed(range(22)))]:
        for i in seq:
            rows.append([cape_surface(a,i/21,delta) for a in times(176)])
    rings('Pleated rain shell',base,rows,'Raincoat',closed=True,sub=1)
    tube('Sea glass hem',base,[cape_surface(a,1) for a in times(264)],.039,'Mint trim',True)
    stitches('Hem saddle stitch',base,[(cape_surface(a,.944,.024),cape_surface(a+.039,.944,.024)) for a in times(98)])
    for i in range(-5,6):
        def seam(t):
            return cape_surface((i*TAU-.47-.67*t)/11,t,.03)
        tube('Pressed pleat',base,[seam(j/32) for j in range(33)],lambda t:.020+.016*t,'Mint trim')
    def col(a,t,d=0):
        front=(max(0,cos(a))**4)
        curl=abs(sin(a))
        scallop=front*(-.161*exp(-95*sin(a+.08)**2)+.231*sin(3*curl))
        z=2.276-.127*sin(a)-t*(.259+scallop)+.021*cos(2*a)-.135*front*exp(-32*sin(a+.08)**2)
        extra=.044*sin(pi*t)+d
        return V((.045+sin(a)*(1.18+.119*t+extra),-cos(a)*(.948+.118*t+extra),z))
    rows=[[col(a,t,d) for a in times(164)] for t,d in [(0,-.142),(-.052,-.048),(-.038,0),
          (.04,.036),(.26,.046),(.7,.045),(.974,.039),(1.025,.01),(1.,-.052),(.92,-.103)]]
    rings('Scalloped mantle',base,rows,'Collar',closed=True,sub=1)
    stitches('Collar stitch',base,[(col(a,.78,.051),col(a+.071,.78,.051)) for a in times(58)],r=.014)
    tube('Mantle rolled lip',base,[col(a,1,.012) for a in times(200)],.020,'Mint trim',True)
    badge=control('CTRL.Clasp',base,(-.070,-1.218,2.053),(0,0,-.035))
    oval('Clasp shank',badge,(0,.064,0),(.142,.16,.14),'Honey')
    loop('Rolled gold',badge,(0,-.041,0),.133,.135,.032,'Brass',(pi/2,0,0))
    oval('Sun button',badge,(0,-.055,0),(.127,.07,.127),'Brass')
    for angle,t,s in [(-.44,.635,.105),(-1.015,.66,.09),(-.49,.80,.043)]:
        oval('Rain on vinyl',base,cape_surface(angle,t,.065),(s,s,s),'Dew')
    return base


def satchel(root):
    gear=control('CTRL.Satchel',root,O,O,'03  Satchel')
    bag=control('CTRL.Pouch',gear,(1.26,-1.25,1.276),(radians(-8),-.308,.435))
    box('Leather gusset',bag,O,(.97,.435,.861),'Poppy',.149)
    box('Pocket',bag,(0,-.175,-.052),(.855,.17,.65),'Rosewood',.079)
    box('Pocket panel',bag,(0,-.211,-.03),(.822,.132,.624),'Poppy',.062)
    # Rounded flap with a curved lower lip and overfold.
    profile_rows=[]
    for y,z in [( .15,.288),(.175,.428),(.03,.49),(-.20,.464),(-.334,.384),
                (-.349,.185),(-.342,.034),(-.314,-.042),(-.259,-.050),
                (-.235,.095),(-.245,.343),(-.092,.371),(.10,.34)]:
        profile_rows.append([(-.462,y,z),(-.427,y,z),(-.30,y,z-.055),(.30,y,z-.055),
                             (.427,y,z),(.462,y,z)])
    # Turn the swept profile across the width, closing the two end caps.
    rings('Post flap',bag,list(zip(*profile_rows)),'Seal red',sub=2)
    seam=chain(bez([(-.388,-.269,-.055),(-.39,-.269,-.246),(-.385,-.269,-.291),(-.248,-.269,-.295)],7),
               bez([(-.248,-.269,-.295),(-.14,-.278,-.295),(.14,-.278,-.295),(.248,-.269,-.295)],11),
               bez([(.248,-.269,-.295),(.385,-.269,-.291),(.39,-.269,-.246),(.388,-.269,-.055)],7))
    stitches('Pocket stitch',bag,[(seam[i],seam[i+1]) for i in range(0,len(seam)-1,2)],'Thread',.008)
    diamond('Mail badge',bag,(.005,-.363,.047),.253).rotation_euler.y+=.183
    for x in [-.393,.393]:
        oval('Pocket rivet',bag,(x,-.264,-.099),(.023,.017,.023),'Honey',n=16,m=10)
    for side in [-1,1]:
        box('Keeper',bag,(.467*side,.009,.096),(.09,.198,.263),'Rosewood',.042)
    def tape(name,path,front):
        rows=[]
        for i,p in enumerate(path):
            d=(path[min(len(path)-1,i+1)]-path[max(0,i-1)]).normalized()
            out=V((p.x,-1 if front else p.y,0)).normalized()
            if front:
                out=V((.25,-1,0)).normalized()
            side=d.cross(out).normalized()
            out=side.cross(d).normalized()
            rows.append([p+side*u+out*v for u,v in [(-.057,-.034),(.057,-.034),(.075,-.026),(.082,0),
                            (.075,.026),(.057,.034),(-.057,.034),(-.075,.026),(-.082,0),(-.075,-.026)]])
        rings(name,gear,rows,'Poppy',sub=1)
        for index in (3,8):
            tube('Bound edge',gear,[row[index] for row in rows],.009,'Rosewood',n=7)
    tape('Front sling',chain(
        bez([(-.070,-1.044,2.033),(.115,-1.29,1.945),(.393,-1.437,1.542),(.77,-1.485,1.402)]),
        bez([(.77,-1.485,1.402),(.849,-1.484,1.366),(.828,-1.466,1.307),(.843,-1.426,1.252)],9)),True)
    # The leather follows the outer pleat envelope. Both ends seat in the
    # collar or a keeper, avoiding straight-line chords through the cape.
    back=[]
    for i in range(81):
        u=i/80
        a=-2.382-u*2.548
        t=.094+.646*sin(2.066*u)
        b=cape_surface(a,t,.115)
        ripple=.075*(.13+.87*t)*(sin(11*a+.67*t+.47)+.41*cos(6*a-1.3*t)+.27*sin(4*a+1))
        b+=V((sin(a),-cos(a),0))*(.052*t-ripple*.68)
        back.append(b)
    back+=bez([back[-1],(1.852,-.647,1.245),(1.727,-.959,1.426),(1.615,-1.068,1.496)],18)[1:]
    tape('Back sling',back,False)
    lining=[V((.044+1.205*sin(a),-1.017*cos(a),2.081-.11*sin(a)))
            for a in [-.093-2.34*j/48 for j in range(49)]]
    for i in range(7):
        lining[i].y+=.112*(1-i/7)
        lining[i].z-=.077*(1-i/7)
    lining[0]=V((-.071,-1.044,2.033))
    lining[-1]=back[0]
    tape('Hidden shoulder return',lining,False)
    return gear


def letter(root):
    mail=control('CTRL.Letter',root,(-1.863,-1.011,3.098),(-.082,-.466,-.133),'04  Letter')
    box('Cotton envelope',mail,O,(1.182,.131,.848),'Paper',.058)
    for sign in (-1,1):
        tube('Paper seam',mail,[(sign*.55,-.063,-.37),(sign*.056,-.065,.078)],.010,'Fold')
    slab('Folded flap',mail,(0,-.081,0),[(-.57,.367),(-.514,.411),(.518,.411),(.578,.357),
            (.077,-.062),(0,-.097),(-.082,-.060)],.067,'Vellum',.029)
    diamond('Letter seal',mail,(0,-.133,.006),.265)


def footwear(root):
    for lifted in [False,True]:
        group='06  Skipping boot' if lifted else '05  Planted boot'
        pos=(-1.032,-.64,.444) if lifted else (.351,-.095,0.)
        rot=(-.568,.358,-.298) if lifted else (0,0,-.012)
        boot=control('CTRL.Boot.R' if lifted else 'CTRL.Boot.L',root,pos,rot,group)
        oval('Puff sock',boot,(0,.066,.636),(.366,.33,.358),'Rice')
        profile('Wellington',boot,O,[(.06,.31,.455,0),(.085,.371,.51,0),
           (.18,.399,.554,-.031),(.302,.378,.499,-.024),(.343,.33,.32,.062),
           (.465,.324,.316,.079),(.55,.364,.337,.069),(.58,.338,.321,.071)],'Persimmon',n=56,sub=2)
        loop('Boot rim',boot,(0,.068,.53),.337,.322,.038,'Marmalade')
        profile('Welt',boot,O,[(.007,.348,.49,-.009),(.018,.396,.539,-.018),
               (.12,.405,.549,-.016),(.153,.36,.512,-.011)],'Marmalade',n=56)
        profile('Grippy sole',boot,O,[(.0,.302,.455,-.02),(.0,.346,.481,-.02),
               (.041,.375,.499,-.02),(.070,.355,.45,-.02)],'Gum',n=48)
        if lifted:
            for i in range(-2,3):
                y=i*.15-.014
                w=.285-.022*i*i
                tube('Chevron tread',boot,[(-w,y,-.003),(0,y-.098,-.003),(w,y,-.003)],.020,'Marmalade',n=8)
        else:
            box('Sole seat',boot,(0,0,.01),(.374,.502,.023),'Gum',.008)


def character(root):
    make_head(root)
    ball=control('CTRL.Belly',root,(0,0,1.50),(0,.075,0),'01  Mochi')
    oval('Tummy',ball,O,(1.187,.98,.95),'Rice',n=64,m=40)
    for side,pos,end in [('R',(-1.418,-1.115,2.635),(-.926,-.609,2.12)),
                         ('L',(1.347,-.945,2.141),(.921,-.53,2.021))]:
        arm=control('CTRL.Mitten.'+side,root,pos,O,'01  Mochi')
        delta=V(end)-V(pos)
        oval('Little sleeve',arm,delta*.50,(.218,.192,delta.length*.64),'Collar',delta.to_track_quat('Z','Y').to_matrix())
        oval('Mochi hand',arm,O,(.318,.302,.324),'Rice',n=48,m=32)
    cape(root)
    letter(root)
    satchel(root)
    footwear(root)
