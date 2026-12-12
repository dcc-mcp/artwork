"""Local-space modelling primitives. One sculpt unit is 25 mm at the master."""
import bpy
import bmesh
from math import sin, cos, pi, sqrt, radians, atan2
from mathutils import Vector, Euler, Matrix

TAU = 2*pi
V = Vector
O = (0,0,0)
MM = .025
materials = {}
collections = {}


def rgb(hexcode):
    values = (int(hexcode[i:i+2],16)/255 for i in (0,2,4))
    return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in values) + (1,)


def paint(name, color, rough=.43, coat=.16, metal=0, transmission=0, grain=0, sss=0, ior=1.46):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = rgb(color)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    p = nodes.get('Principled BSDF')
    for key,value in {
        'Base Color':rgb(color), 'Roughness':rough, 'Metallic':metal, 'IOR':ior,
        'Coat Weight':coat, 'Coat Roughness':max(.055,rough*.61),
        'Transmission Weight':transmission, 'Subsurface Weight':sss, 'Subsurface Scale':.0017,
    }.items():
        p.inputs[key].default_value = value
    if grain:
        coords = nodes.new('ShaderNodeTexCoord')
        coords.location = (-850,45)
        noise = nodes.new('ShaderNodeTexNoise')
        noise.location = (-635,45)
        noise.inputs['Scale'].default_value = 151
        noise.inputs['Detail'].default_value = 2.5
        bump = nodes.new('ShaderNodeBump')
        bump.location = (-325,90)
        bump.inputs['Strength'].default_value = grain
        bump.inputs['Distance'].default_value = .00024
        for a,b in [(coords.outputs['Generated'],noise.inputs['Vector']),
                    (noise.outputs['Fac'],bump.inputs['Height']), (bump.outputs['Normal'],p.inputs['Normal'])]:
            mat.node_tree.links.new(a,b)
    materials[name] = mat
    return mat


def link(obj,parent,pos,rot=O,group=None):
    if group:
        if group not in collections:
            col = collections[group] = bpy.data.collections.new(group)
            bpy.context.scene.collection.children.link(col)
        col = collections[group]
    else:
        col = parent.users_collection[0]
    col.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    if isinstance(rot,Matrix):
        obj.rotation_euler = rot.to_euler()
    else:
        obj.rotation_euler = rot
    return obj


def control(name,parent=None,pos=O,rot=O,group=None,size=.16):
    ob = link(bpy.data.objects.new(name,None),parent,pos,rot,group)
    ob.empty_display_type = 'PLAIN_AXES'
    ob.empty_display_size = size
    return ob


def mesh(name,parent,verts,faces,mat,pos=O,rot=O,bevel=0,smooth=True,sub=0):
    data = bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if bm.calc_volume(signed=True)<0:
        bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    data.update()
    obj = link(bpy.data.objects.new(name,data),parent,pos,rot)
    data.materials.append(materials[mat])
    data.polygons.foreach_set('use_smooth',[smooth] * len(data.polygons))
    if bevel:
        mod = obj.modifiers.new('Soft mould edge','BEVEL')
        mod.width = bevel
        mod.segments = 5
        mod.limit_method = 'ANGLE'
        mod.angle_limit = .44
        mod.harden_normals = True
        n = obj.modifiers.new('Face weighting','WEIGHTED_NORMAL')
        n.keep_sharp = True
    if sub:
        mod = obj.modifiers.new('Silhouette polish','SUBSURF')
        mod.levels = mod.render_levels = sub
    return obj


def rings(name,parent,rows,mat,pos=O,rot=O,closed=False,sub=0,bevel=0):
    n = len(rows[0])
    m = len(rows)
    faces = []
    for j in range(m if closed else m-1):
        a,b = j*n,((j+1)%m)*n
        for k in range(n):
            h = (k+1)%n
            faces.append((a+k,a+h,b+h,b+k))
    if not closed:
        faces += [tuple(reversed(range(n))),tuple(range((m-1)*n,m*n))]
    return mesh(name,parent,[v for row in rows for v in row],faces,mat,pos,rot,sub=sub,bevel=bevel)


def times(n):
    return [TAU*i/n for i in range(n)]


def oval(name,parent,pos,rad,mat,rot=O,n=40,m=22):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm,u_segments=n,v_segments=m,radius=1.)
    bm.verts.index_update()
    verts = [(v.co.x*rad[0],v.co.y*rad[1],v.co.z*rad[2]) for v in bm.verts]
    faces = [tuple(v.index for v in face.verts) for face in bm.faces]
    bm.free()
    return mesh(name,parent,verts,faces,mat,pos,rot)


def profile(name,parent,pos,sections,mat,rot=O,n=56,sub=1):
    # Cross-sections are (height, transverse radius, depth radius, depth offset).
    rows = [[(rx*sin(a),center-ry*cos(a),z) for a in times(n)] for z,rx,ry,center in sections]
    return rings(name,parent,rows,mat,pos,rot,sub=sub)


def box(name,parent,pos,size,mat,bevel,rot=O):
    a,b,c = [s*.5 for s in size]
    return slab(name,parent,pos,[(-a,-c),(a,-c),(a,c),(-a,c)],2*b,mat,bevel,rot)


def slab(name,parent,pos,outline,depth,mat,bevel,rot=O):
    return rings(name,parent,[[(x,y,z) for x,z in outline] for y in [-depth*.5,depth*.5]],
                 mat,pos,rot,bevel=bevel)


def bez(points,n=24):
    a,b,c,d = map(V,points)
    return [a*(1-t)**3+b*(3*t*(1-t)**2)+c*(3*t*t*(1-t))+d*t**3 for t in [i/n for i in range(n+1)]]


def chain(*paths):
    points = []
    for part in paths:
        points += list(part)[1 if points else 0:]
    return points


def sweep(points,radius,segments=10,loop=False):
    p = [V(x) for x in points]
    prev = None
    rows = []
    for i,point in enumerate(p):
        left = p[i-1] if loop or i else point
        right = p[(i+1)%len(p)] if loop or i+1<len(p) else point
        axis = (right-left).normalized()
        if prev is None:
            prev = V((0,0,1)) if abs(axis.z)<.91 else V((1,0,0))
        u = (prev-axis*axis.dot(prev)).normalized()
        v = axis.cross(u).normalized()
        prev = u
        r = radius(i/(len(p)-1)) if callable(radius) else radius
        rows.append([point+r*(cos(a)*u+sin(a)*v) for a in times(segments)])
    return rows


def tube(name,parent,path,r,mat,loop=False,n=10,sub=0):
    return rings(name,parent,sweep(path,r,n,loop),mat,closed=loop,sub=sub)


def stitches(name,parent,segments,mat='Flax',r=.012):
    # Individual thread loops are collected into one editable mesh per seam.
    verts,faces = [],[]
    n = 7
    for a,b in segments:
        a,b = V(a),V(b)
        axis = (b-a).normalized()
        rows = sweep([a-axis*r*.60,a,b,b+axis*r*.60],lambda t: r*(.64 if t in (0,1) else 1),n)
        k = len(verts)
        verts += [p for row in rows for p in row]
        for j in range(3):
            for i in range(n):
                f = k+n*j+i
                h = k+n*j+(i+1)%n
                faces.append((f,h,h+n,f+n))
        faces += [tuple(range(k,k+n)),tuple(range(k+3*n,k+4*n))]
    return mesh(name,parent,verts,faces,mat)


def loop(name,parent,pos,rx,ry,r,mat,rot=O):
    rows = [[((rx+r*cos(b))*sin(a),-(ry+r*cos(b))*cos(a),r*sin(b)) for b in times(12)]
            for a in times(80)]
    return rings(name,parent,rows,mat,pos,rot,closed=True)


def diamond(name,parent,pos,size):
    mount = control(name,parent,pos,(0,radians(45),0),size=.06)
    box('Setting',mount,O,(size,.055,size),'Honey',.018)
    r = size*.48
    verts = [(-r,-.024,-r),(r,-.024,-r),(r,-.024,r),(-r,-.024,r),(0,-.090,0)]
    mesh('Faceted stamp',mount,verts,[(0,1,2,3),(0,1,4),(1,2,4),(2,3,4),(3,0,4)],
         'Brass',bevel=.009)
    return mount
