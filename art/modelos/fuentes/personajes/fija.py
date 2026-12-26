import bpy,sys,math,numpy as np
sys.path[:0]=['/home/dagd/projects/open-combat-3d']; from mathutils import Vector
q=sys.argv[sys.argv.index('--')+1]; D='/home/dagd/projects/open-combat-3d/personajes/salida/'; W='/home/dagd/projects/open-combat/.claude/worktrees/personajes/art/modelos/'; S='/tmp/claude-1000/s/079538161582/scratchpad/v/'
CORTE=dict(cuervo=.374,compa=.378,capitan=.392,comandante=.388)[q]; TRI=24500
bpy.ops.wm.open_mainfile(filepath=W+'patron.blend'); J={b.name.split(':')[1]:np.array(b.head_local) for b in bpy.data.objects['ElPatron'].data.bones}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
with bpy.data.libraries.load(D+q+'_medio.blend') as (a,b): b.objects=['Cuerpo']
L=b.objects[0]; sc.collection.objects.link(L); bpy.context.view_layer.objects.active=L; L.select_set(True)
p=np.empty(len(L.data.vertices)*3); L.data.vertices.foreach_get('co',p); p=p.reshape(-1,3); a=abs(p[:,1]); sm=lambda a_,b_,v:(lambda t:t*t*(3-2*t))(np.clip((v-a_)/(b_-a_),0,1))
def centro(t,r,m,ej):
    c=[]
    for v in t:
        k=m&(abs(r-v)<.008); x=p[k][:,ej]; x=abs(x) if ej==1 else x; c.append((np.percentile(x,3)+np.percentile(x,97))/2 if k.sum()>8 else np.nan)
    c=np.array(c); ok=~np.isnan(c); c=np.interp(t,np.array(t)[ok],c[ok]); 
    for _ in range(3): c=np.convolve(np.r_[c[0],c,c[-1]],[.25,.5,.25],'valid')
    return c
n=p.copy(); punta=a[p[:,2]>.7].max(); by=np.arange(.15,punta-.004,.012); m=p[:,2]>.68
hy=[J['LeftArm'][1],J['LeftForeArm'][1],J['LeftHand'][1],J['LeftHandMiddle1'][1],.5262]; tz=[J['LeftArm'][2]-.004,.787,.787,J['LeftHandMiddle1'][2],J['LeftHandMiddle3'][2]]; tx=[.010,.013,J['LeftHand'][0],J['LeftHandMiddle1'][0],J['LeftHandMiddle3'][0]]
esc=(.5262-.12)/(punta-.12); y2=np.where(a>.12,.12+(a-.12)*esc,a); 
for s in(1,-1):
    k=(p[:,1]*s>0)&m; cz,cx=centro(by,a,k,2),centro(by,a,k,0); f=sm(.105,.17,a)*k; u=np.interp(a,by,.12+(by-.12)*esc)
    n[:,2]+=f*(np.interp(y2,hy,tz)-np.interp(a,by,cz)); n[:,0]+=f*(np.interp(y2,hy,tx)-np.interp(a,by,cx)); print('BRAZO',s,'z',cz.round(3),'x',cx.round(3))
n[:,1]=np.sign(p[:,1])*y2
if q=='compa':
    r=1+.10*sm(.300,.338,abs(n[:,1]))-.22*sm(.350,.374,abs(n[:,1])); cz=n[m&(abs(abs(n[:,1])-.37)<.01)]; c_=(cz.min(0)+cz.max(0))/2; n[:,0]=c_[0]+(n[:,0]-c_[0])*r; n[:,2]=np.where(m,c_[2]+(n[:,2]-c_[2])*r,n[:,2])
bz=np.arange(.03,.47,.02); TZ=[0,.076,.14,.20,.31,.40,.47]; TY=[.084,.083,.081,.078,.071,.062,.056]; TX=[.012,.012,.013,.010,.007,-.002,-.006]
for s in(1,-1):
    k=(p[:,1]*s>0)&(a<.2); cy,cx=centro(bz,p[:,2],k,1),centro(bz,p[:,2],k,0); f=(1-sm(.40,.54,p[:,2]))*k; cx=np.where(bz<.13,np.interp(.15,bz,cx),cx)
    n[:,1]+=s*f*(np.interp(p[:,2],TZ,TY)-np.interp(p[:,2],bz,cy))*sm(.0,.02,a); n[:,0]+=f*(np.interp(p[:,2],TZ,TX)-np.interp(p[:,2],bz,cx)); print('PIERNA',s,'y',cy.round(3),'x',cx.round(3))
print('PUNTA',punta,esc); L.data.vertices.foreach_set('co',n.ravel()); L.data.update()
import bmesh
bm=bmesh.new(); bm.from_mesh(L.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,CORTE,0),plane_no=(0,1,0),clear_outer=True); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,-CORTE,0),plane_no=(0,-1,0),clear_outer=True); bm.to_mesh(L.data); bm.free()
gm=L.vertex_groups.new(name='manos'); co_=[v.co for v in L.data.vertices]
for v in L.data.vertices:
    y_=abs(v.co.y); w_=(.6 if v.co.z>.865 and y_<.09 else 0.)
    if w_: gm.add([v.index],w_,'REPLACE')
t=sum(len(f.vertices)-2 for f in L.data.polygons); M=L.modifiers.new('d','DECIMATE'); M.ratio=TRI/t; M.vertex_group='manos'; M.invert_vertex_group=True; M.vertex_group_factor=1.0; bpy.ops.object.modifier_apply(modifier='d'); L.vertex_groups.clear(); L.data.polygons.foreach_set('use_smooth',[True]*len(L.data.polygons))

def medio(im,uvs):
    w_,h_=im.size; a_=np.empty(w_*h_*4,np.float32); im.pixels.foreach_get(a_); a_=a_.reshape(h_,w_,4); return np.median(a_[(uvs[:,1]%1*h_).astype(int)%h_,(uvs[:,0]%1*w_).astype(int)%w_,:3],0)
def muestra(o,cond):
    u=o.data.uv_layers.active.data; return np.array([u[l].uv[:] for f in o.data.polygons if cond(f) for l in f.loop_indices])
with bpy.data.libraries.load(D+q+'_malla.blend') as (a,b): b.objects=[n_ for n_ in a.objects if n_.startswith('Cuerpo')]
Hm=b.objects[0]; sc.collection.objects.link(Hm); nom=list(Hm['partes']); at=np.empty(len(Hm.data.vertices),int); Hm.data.attributes['parte'].data.foreach_get('value',at); ok={i for i,x in enumerate(nom) if x.startswith(('mano_','guante_')) or x in('anillos',)+(('reloj',) if q in('comandante','compa') else ())}; rel=nom.index('reloj') if 'reloj' in nom else -9
bm=bmesh.new(); bm.from_mesh(Hm.data); bm.verts.ensure_lookup_table()
if q=='comandante':
    for v in bm.verts:
        if at[v.index]==rel: v.co.y+=.026
bmesh.ops.delete(bm,geom=[v for v in bm.verts if at[v.index] not in ok],context='VERTS'); bm.to_mesh(Hm.data); bm.free()
if q in('compa','comandante'):
    col=lambda o:next(x for x in o.data.materials[0].node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_node
    def imagen(o):
        x=col(o)
        while x.type!='TEX_IMAGE': x=[k_.links[0].from_node for k_ in x.inputs if k_.links][0]
        return x.image
    piel_=medio(imagen(L),muestra(L,(lambda f:.30<abs(f.center.y)<.34) if q=='compa' else(lambda f:.86<f.center.z<.93 and f.center.x>.02 and .015<abs(f.center.y)<.06))); piel_=np.array([.70,.50,.40]) if q=='comandante' else piel_; mia=medio(imagen(Hm),muestra(Hm,lambda f:.40<abs(f.center.y)<.42)); li=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4); tin=np.clip(li(piel_)/li(mia),.4,1.7); print('PIEL',piel_.round(3),mia.round(3),tin.round(2))
    nt=Hm.data.materials[0].node_tree; bs=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'); mx=nt.nodes.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tin,1); nt.links.new(bs.inputs['Base Color'].links[0].from_socket,mx.inputs[6]); nt.links.new(mx.outputs[2],bs.inputs['Base Color'])
Hm.data.materials[0].name=q+'_manos'; Hm.data.uv_layers[0].name=L.data.uv_layers[0].name; bpy.ops.object.select_all(action='DESELECT'); Hm.select_set(True); L.select_set(True); bpy.context.view_layer.objects.active=L; bpy.ops.object.join()
if q=='cuervo':
    from lib import emissive; emissive(L.data.materials[0],'cyan',.9)
bpy.data.libraries.write(D+q+'_tripo.blend',{L},fake_user=True); print('LISTO',len(L.data.vertices),len(L.data.polygons))
from lib import studio,look; st,cam,root=studio(res=(900,700),center=Vector((0,0,.5)),floor=None)
mt=bpy.data.materials.new('h'); mt.use_nodes=True; b=mt.node_tree.nodes['Principled BSDF']; b.inputs['Emission Color'].default_value=(1,0,0,1); b.inputs['Emission Strength'].default_value=3
for k,v in J.items():
    bpy.ops.mesh.primitive_uv_sphere_add(radius=.0022 if 'Hand' in k else .005,location=(v[0],v[1],v[2]+(.03 if 'Hand' in k else 0))) if 'Hand' in k else bpy.ops.mesh.primitive_uv_sphere_add(radius=.005,location=(v[0]+.17,v[1],v[2])); bpy.context.object.data.materials.append(mt)
cam.data.type='ORTHO'
for i,(c,d,e) in enumerate((((3,0,.5),(0,0,.5),1.35),((.013,.45,3),(.013,.45,.8),.24),((.013,-.45,3),(.013,-.45,.8),.24),((1.2,.6,.95),(0,0,.92),.28))):
    cam.data.ortho_scale=e; look(cam,c,d); st.render.filepath=S+f'fija{i}.png'; bpy.ops.render.render(write_still=True)
import subprocess; subprocess.run(['ffmpeg','-v','error','-y','-i',S+'fija%d.png','-vf','tile=2x2','-frames:v','1','-update','1',S+f'fija_{q}.jpg'])
