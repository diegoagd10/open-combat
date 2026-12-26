import sys,os; sys.path[:0]=['/home/dagd/projects/open-combat-3d/personajes','/home/dagd/projects/open-combat-3d']
from disenos import *; import disenos; from lib import studio,look; from mathutils import Vector
W='/home/dagd/projects/open-combat/.claude/worktrees/personajes/art/modelos/'; S='/tmp/claude-1000/s/079538161582/scratchpad/r/'
quien,modo=sys.argv[sys.argv.index('--')+1:][:2]; solo=sys.argv[sys.argv.index('--')+3:]
bpy.ops.wm.open_mainfile(filepath=W+'patron.blend'); H={b.name:tuple(b.head_local) for b in bpy.data.objects['ElPatron'].data.bones}
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene
o=getattr(disenos,quien)(H)
def cavidad(v,q):
    e=np.unique(np.sort(np.concatenate([q[:,[0,1]],q[:,[1,2]],q[:,[2,3]],q[:,[3,0]]]),1),axis=0); e=e[e[:,0]!=e[:,1]]; n=len(v)
    a,b,c=v[q[:,0]],v[q[:,1]],v[q[:,2]]; fn=np.cross(b-a,v[q[:,2]]-a)+np.cross(c-a,v[q[:,3]]-a); N=np.zeros_like(v)
    for i in range(4): np.add.at(N,q[:,i],fn)
    N/=np.linalg.norm(N,axis=1)[:,None]+1e-12; g=np.bincount(np.r_[e[:,0],e[:,1]],minlength=n)[:,None]; p=v.copy(); r=0
    for i in range(12):
        s=np.stack([np.bincount(np.r_[e[:,0],e[:,1]],np.r_[p[e[:,1],k],p[e[:,0],k]],minlength=n) for k in range(3)],1); p=s/np.maximum(g,1)
        if i in(2,11): r=r+((v-p)*N).sum(1)*(1200 if i==2 else 420)
    return np.clip(r,-1,1)
lin_=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def objeto(n,v,q,sufijo=''):
    me=bpy.data.meshes.new(n+sufijo); caras=[f[:3] if f[3]==f[0] else f for f in q.tolist()]; me.from_pydata(v.tolist(),[],caras); me.polygons.foreach_set('use_smooth',[True]*len(me.polygons)); x=bpy.data.objects.new(n+sufijo,me); sc.collection.objects.link(x); return x
def material(n,rug,met,luz):
    M=bpy.data.materials.new(n); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']; a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Col'; nt.links.new(a.outputs['Color'],b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=met
    if luz: nt.links.new(a.outputs['Color'],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=luz
    return M
altos=[]; cavs={}
for n,cj,h,sdf,col,tri,rug,met,luz in o.p:
    if solo and n not in solo: continue
    m=Malla(*cj,h*(1.6 if modo=='rapido' else 1)); v,q=m.saca(sdf(m)); 
    if not len(v): print('VACIO',n); continue
    cav=cavidad(v,q); cavs[n]=cav; c=col(Puntos(v)); c=np.clip(c*(1+.45*np.clip(cav,0,1)+.75*np.clip(cav,-1,0))[:,None],0,1) if not luz else c
    x=objeto(n,v,q,'_hi'); a=x.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.c_[lin_(c),np.ones(len(c))].astype(F).ravel()); x.data.materials.append(material(n,rug,met,luz)); x['tri']=tri; altos.append(x); print('PARTE',n,len(v),flush=True)
if modo in('rapido','ver'):
    s,cam,root=studio(res=(760,900),center=Vector((0,0,.5)),floor=0,grid=.25); T=[((3.1,0,.55),(0,0,.5)),((2.2,2.2,.6),(0,0,.5)),((0,3.1,.55),(0,0,.5)),((-3.1,0,.6),(0,0,.5)),((.75,0,.95),(0.02,0,.92)),((.55,.5,.96),(0.02,0,.92))]; cam.data.lens=85
    for i,(p,at) in enumerate(T): look(cam,p,at); root.rotation_euler=(0,0,math.atan2(p[1],p[0])); s.render.filepath=S+f'{quien}{i}.png'; bpy.ops.render.render(write_still=True)
    sys.exit()
exec(open('/home/dagd/projects/open-combat-3d/personajes/baja.py').read())
