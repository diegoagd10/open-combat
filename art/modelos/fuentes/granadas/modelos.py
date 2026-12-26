import bpy,math,random,sys
from mathutils import Vector as V,Matrix
R='art/modelos/'
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene; random.seed(5)
def mat(n,c,e=0,r=.6,m=0):
    x=bpy.data.materials.new(n); x.use_nodes=True; b=x.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*c,1); b.inputs['Roughness'].default_value=r; b.inputs['Metallic'].default_value=m
    if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
    return x
PK=mat('Rosa',(1,.03,.32),.55); CY=mat('Cian',(.0,.75,.9),.55); YE=mat('Amarillo',(1,.55,.02),.45); PU=mat('Morado',(.28,.05,.75),.5); GO=mat('Dorado',(.7,.36,.08),0,.3,1); DK=mat('Metal',(.05,.05,.07),0,.4,.8); NE=mat('NeonRosa',(1,.05,.4),5); NC=mat('NeonCian',(.03,.9,1),5)
CL=mat('Barro',(.32,.10,.045),0,.8); CD=mat('BarroOscuro',(.13,.04,.02),0,.85); EM=mat('Brasa',(1,.25,.03),6); OR=mat('Petalo',(1,.28,.0),.5); OL=mat('PetaloClaro',(1,.5,.03),.8); GR=mat('Tallo',(.05,.25,.06),0,.6); NA=mat('NeonAmbar',(1,.45,.04),6)
def mesh(n,v,f,m,mi=None,smooth=False):
    me=bpy.data.meshes.new(n); me.from_pydata(v,[],f); [me.materials.append(x) for x in m]
    for i,p in enumerate(me.polygons): p.material_index=mi[i] if mi else 0; p.use_smooth=smooth
    o=bpy.data.objects.new(n,me); s.collection.objects.link(o); return o
def torno(n,pr,m,seg=24,mi=None,sm=True):
    v=[];f=[];k=[]
    for r,z in pr: v+=[(r*math.cos(2*math.pi*i/seg),r*math.sin(2*math.pi*i/seg),z) for i in range(seg)]
    for j in range(len(pr)-1):
        for i in range(seg): a,b=j*seg+i,j*seg+(i+1)%seg; f.append((a,b,b+seg,a+seg)); k.append(mi[j] if mi else 0)
    return mesh(n,v,f,m,k,sm)
def junta(n,L):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active=L[0]; bpy.ops.object.join(); o=bpy.context.object; o.name=o.data.name=n; bpy.ops.object.transform_apply(location=True,rotation=True,scale=True); return o
def flecos(pr,rot,cols,seg=18):
    v=[];f=[];k=[]
    for j in range(len(pr)-1):
        (r0,z0),(r1,z1)=pr[j],pr[j+1]; out=.0035
        for i in range(seg):
            a0,a1=2*math.pi*(i+.5*(j%2))/seg,2*math.pi*(i+.5*(j%2)+.93)/seg; b=len(v); R0,R1=r0+.0005,r1+out
            for r,z,a in((R0,z0,a0),(R0,z0,a1),(R1,z1-(z0-z1)*.45,a1),(R1,z1-(z0-z1)*.45,a0)): v.append(rot@V((r*math.cos(a),r*math.sin(a),z)))
            f.append((b,b+1,b+2,b+3)); k.append(cols[j%len(cols)])
    return v,f,k
M4=[PK,CY,YE,PU]; L=[]
esf=[(.046*math.sin(t),.046*math.cos(t)) for t in[math.radians(x) for x in(8,30,52,74,96,118,140,162,176)]]
v,f,k=flecos(esf,Matrix.Identity(3),[0,2,1,3]); L.append(mesh('b',v,f,M4,k)); L.append(torno('n',[(.001,.0455)]+esf+[(.001,-.0455)],[PU]))
D=[V((math.cos(a),math.sin(a),z)).normalized() for a,z in[(0,.0),(2*math.pi/5,.0),(4*math.pi/5,0),(6*math.pi/5,0),(8*math.pi/5,0)]]+[V((0,0,1)),V((0,0,-1))]
for q,d in enumerate(D):
    rot=V((0,0,1)).rotation_difference(d).to_matrix(); co=[(.003,.105),(.0085,.090),(.014,.075),(.0195,.060),(.025,.045),(.030,.034)]
    v,f,k=flecos(co,rot,[q%4,(q+1)%4,(q+2)%4],12); L.append(mesh('c',v,f,M4,k))
    o=torno('i',[(.0005,.106)]+co,[M4[(q+2)%4]],12); o.matrix_world=rot.to_4x4(); L.append(o)
    o=torno('p',[(.0005,.113),(.0045,.109),(.0045,.103),(.0005,.099)],[NE if q%2 else NC],10); o.matrix_world=rot.to_4x4(); L.append(o)
junta('Pinata',L); L=[]
L.append(torno('base',[(.001,-.062),(.036,-.062),(.038,-.056),(.022,-.045),(.017,-.034),(.030,-.022),(.045,-.004),(.050,.012),(.047,.018),(.044,.013),(.03,.004),(.001,.002)],[CL,GO,CD],28,[0,1,0,0,0,0,0,1,1,2,2]))
L.append(torno('tapa',[(.046,.020),(.047,.025),(.041,.040),(.028,.052),(.013,.058),(.009,.064),(.012,.070),(.006,.076),(.001,.077)],[CL,GO],28,[1,0,0,0,0,1,1,1])); L.append(torno('fuego',[(.0435,.016),(.0435,.0225)],[EM],28))
for j,(z,r,n) in enumerate(((.033,.0445,8),(.046,.0355,6))):
    for i in range(n):
        a=2*math.pi*(i+.5*j)/n; bpy.ops.mesh.primitive_uv_sphere_add(radius=.0048,segments=8,ring_count=6,location=(r*math.cos(a),r*math.sin(a),z)); o=bpy.context.object; o.data.materials.append(EM); L.append(o)
for i in range(6):
    a=2*math.pi*i/6; bpy.ops.mesh.primitive_uv_sphere_add(radius=.0062,segments=8,ring_count=6,location=(.0425*math.cos(a),.0425*math.sin(a),-.006)); o=bpy.context.object; o.data.materials.append(GO); L.append(o)
junta('Copal',L); L=[]; v=[];f=[];k=[]
for lay in range(8):
    th=math.radians(8+lay*13.5); n=5+lay*3 if lay<6 else 22
    for i in range(n):
        a=2*math.pi*(i+(lay%2)*.5)/n+random.uniform(-.1,.1); d=V((math.sin(th)*math.cos(a),math.sin(th)*math.sin(a),math.cos(th))); t=V((-math.sin(a),math.cos(a),0)); u=d.cross(t); w=.0125+random.uniform(-.002,.002); h=.024+random.uniform(-.003,.003); c0=d*.036; b=len(v); o=d*.018
        for x,y,z in((-.35,0,0),(.35,0,0),(-1,.55,.55),(0,.5,.35),(1,.55,.55),(-.75,1,1.0),(-.2,.92,.9),(.3,1.04,1.05),(.8,.95,1.0)): v.append(c0+t*x*w-u*(y*h-.006)*(1 if lay>1 else .5)+o*z)
        F=[(0,1,3),(0,3,2),(1,4,3),(2,3,6,5),(3,4,8,7),(3,7,6)]; f+=[tuple(b+x for x in q) for q in F]; k+=[1 if lay<3 or random.random()<.22 else 0]*len(F)
L.append(mesh('pet',v,f,[OR,OL],k)); L.append(torno('nucleo',[(.001,.039),(.02,.034),(.036,.015),(.039,-.005),(.033,-.02)],[OR],16))
L.append(torno('caliz',[(.043,-.014),(.040,-.028),(.028,-.044),(.017,-.052),(.015,-.062),(.001,-.062)],[GR,DK],18,[0,0,0,1,1])); L.append(torno('aro',[(.0405,-.0205),(.044,-.0225),(.044,-.0275),(.0395,-.0295)],[NA],24))
junta('Cempasuchil',L)
for n in('OR','OL','PK','CY','YE','PU'): globals()[n].use_backface_culling=False
for o in s.objects: print(o.name,sum(len(p.vertices)-2 for p in o.data.polygons),[round(x,3) for x in o.dimensions])
bpy.context.preferences.filepaths.save_version=0; bpy.ops.wm.save_as_mainfile(filepath=R+'granadas.blend',compress=True)
bpy.ops.export_scene.gltf(filepath=R+'granadas.glb',export_format='GLB',export_copyright='open-combat, todos los derechos reservados.')
sys.path.insert(0,'taller'); from lib import studio,look
for i,n in enumerate(('Pinata','Copal','Cempasuchil')): bpy.data.objects[n].location=((i-1)*.26,0,0)
st,cam,root=studio(res=(1400,520),size=.35,floor=-.115,grid=.1); look(cam,(0,-1.0,.35),(0,0,-.005)); cam.data.lens=52; s.render.filepath='taller/granadas/granadas.png'; bpy.ops.render.render(write_still=True)
