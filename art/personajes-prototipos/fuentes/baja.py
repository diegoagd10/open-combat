import time; t0=time.time(); LADO=int(os.environ.get('LADO','4096')); MED=LADO//2
D='/home/dagd/projects/open-combat-3d/personajes/salida/'
sdfs={n:sdf for n,cj,h,sdf,*_ in o.p}; cajas={n:cj for n,cj,*_ in o.p}; cols={n:(col,rug,met,luz) for n,cj,h,sdf,col,tri,rug,met,luz in o.p}
def activa(x,sel=()):
    bpy.ops.object.select_all(action='DESELECT')
    for y in sel: y.select_set(True)
    x.select_set(True); bpy.context.view_layer.objects.active=x
def reduce(x,n):
    c=sum(len(p.vertices)-2 for p in x.data.polygons)
    if c<=n: return
    activa(x); M=x.modifiers.new('d','DECIMATE'); M.ratio=n/c; bpy.ops.object.modifier_apply(modifier='d')
def coords(me): a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); return a.reshape(-1,3)
def esconde(x,n):
    p=coords(x.data); f=np.full(len(p),9.)
    for k_,sd in sdfs.items():
        if k_==n: continue
        lo,hi=[np.array(v) for v in cajas[k_]]; i=np.flatnonzero(((p>lo)&(p<hi)).all(1))
        if len(i): f[i]=np.minimum(f[i],np.broadcast_to(sd(Puntos(p[i])),(len(i),)))
    import bmesh; b=bmesh.new(); b.from_mesh(x.data); mala=[c for c in b.faces if all(f[v.index]<-.0035 for v in c.verts)]; bmesh.ops.delete(b,geom=mala,context='FACES'); b.to_mesh(x.data); b.free()
bajos=[]
for x in altos:
    n=x.name[:-3]; l=x.copy(); l.data=x.data.copy(); l.name=n; l.data.name=n; sc.collection.objects.link(l); reduce(l,x['tri']*4); esconde(l,n)
    if not len(l.data.polygons): print('OCULTA',n); bpy.data.objects.remove(l); continue
    reduce(l,x['tri']); l.data.polygons.foreach_set('use_smooth',[True]*len(l.data.polygons)); bajos.append((l,x))
print('TRIS',sum(len(p.vertices)-2 for l,_ in bajos for p in l.data.polygons),round(time.time()-t0),flush=True)
for l,_ in bajos:
    activa(l); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.0); bpy.ops.object.mode_set(mode='OBJECT')
activa(bajos[0][0],[l for l,_ in bajos]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
GR={'cabeza':1.7,'ojos':2.2,'cejas':1.7,'bigote':1.5,'barba':1.5,'mascara':1.5,'lentes':1.5,'bandana':1.3,'gorra':1.2,'pelo':1.2}
for l,_ in bajos:
    if l.name in GR: u=l.data.uv_layers[0].data; a=np.empty(len(u)*2); u.foreach_get('uv',a); u.foreach_set('uv',a*GR[l.name])
activa(bajos[0][0],[l for l,_ in bajos]); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0022,rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
sc.render.engine='CYCLES'; sc.cycles.samples=1; sc.cycles.device='CPU'; sc.render.threads_mode='FIXED'; sc.render.threads=6; B=sc.render.bake; B.use_clear=False; B.margin=0; B.margin_type="EXTEND"; B.use_selected_to_active=True; B.cage_extrusion=.004; B.max_ray_distance=.012
mb=bpy.data.materials.new('b'); mb.use_nodes=True; nb=mb.node_tree.nodes.new('ShaderNodeTexImage'); mb.node_tree.nodes.active=nb
def img(n,l,v): i=bpy.data.images.new(n,l,l,alpha=False,float_buffer=True); i.colorspace_settings.name='Non-Color'; i.pixels.foreach_set(np.tile(np.array([v,v,v,1],F),l*l)); return i
def lee(i): a=np.empty(len(i.pixels),F); i.pixels.foreach_get(a); return a.reshape(i.size[1],i.size[0],4)[...,:3]
def emis(tipo):
    M=bpy.data.materials.new(tipo); M.use_nodes=True; nt=M.node_tree; nt.nodes.clear(); e=nt.nodes.new('ShaderNodeEmission'); u=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0],u.inputs[0])
    if tipo=='pos': g=nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'],e.inputs[0])
    else: a=nt.nodes.new('ShaderNodeAttribute'); a.attribute_name='Cav'; nt.links.new(a.outputs['Color'],e.inputs[0])
    return M
mp,mc=emis('pos'),emis('cav'); A=np.zeros((LADO,LADO,3),F); hecho=np.zeros((LADO,LADO),bool); O=np.zeros((MED,MED,3),F); E_=np.zeros((MED,MED,3),F)
ip,ic=img('p',LADO,-9),img('c',LADO,-9); inn=img('n',LADO,-9)
def hornea(l,x,i,mat,t): 
    l.data.materials.clear(); l.data.materials.append(mb); x.data.materials.clear(); x.data.materials.append(mat); nb.image=i; activa(l,[x]); bpy.ops.object.bake(type=t)
RM=np.zeros((LADO,LADO,3),F); EM=np.zeros((LADO,LADO,3),F)
for l,x in bajos: l.hide_render=x.hide_render=True
for l,x in bajos:
    l.hide_render=x.hide_render=False; t1=time.time()
    x.data.color_attributes.remove(x.data.color_attributes['Col']); c=np.repeat(cavs[l.name][:,None],4,1).astype(F); c[:,3]=1; a=x.data.color_attributes.new('Cav','FLOAT_COLOR','POINT'); a.data.foreach_set('color',c.ravel())
    hornea(l,x,ip,mp,'EMIT'); hornea(l,x,ic,mc,'EMIT'); hornea(l,x,inn,mc,'NORMAL')
    P=lee(ip); K=(P[...,0]>-5)&~hecho; hecho|=K; col,rug,met,luz=cols[l.name]; pts=P[K]
    r=np.concatenate([col(Puntos(pts[i:i+400000])) for i in range(0,len(pts),400000)]) if len(pts) else np.zeros((0,3))
    cv=lee(ic)[K][:,0]
    if not luz: r=np.clip(r*(1+.45*np.clip(cv,0,1)+.75*np.clip(cv,-1,0))[:,None],0,1)
    A[K]=r; RM[K]=(1,rug,met)
    if luz: EM[K]=r*luz
    l.hide_render=True; bpy.data.objects.remove(x); print('PIEZA',l.name,round(time.time()-t1,1),flush=True)
print('HORNO',round(time.time()-t0),float(hecho.mean()),flush=True)
N=lee(inn).copy(); N[N[...,0]<-5]=(.5,.5,1)
for l,_ in bajos: l.hide_render=False
part=[l.name for l,_ in bajos]
for j,(l,_) in enumerate(bajos): a=l.data.attributes.new('parte','INT','POINT'); a.data.foreach_set('value',[j]*len(l.data.vertices))
activa(bajos[0][0],[l for l,_ in bajos]); bpy.ops.object.join(); L=bpy.context.object; L.name='Cuerpo'; L['partes']=part
ia=img('ao',MED,-9); nb.image=ia; L.data.materials.clear(); L.data.materials.append(mb); B.use_selected_to_active=False; sc.cycles.samples=24
w=bpy.data.worlds.new('w'); sc.world=w; w.light_settings.distance=.08; activa(L); bpy.ops.object.bake(type='AO')
ao=lee(ia)[...,0].copy(); ma=ao>-5; 
def dilata(a,k,n):
    a=a.copy(); k=k.copy()
    for i in range(n):
        for ax,s in((0,1),(0,-1),(1,1),(1,-1)):
            v=np.roll(a,s,ax); kv=np.roll(k,s,ax); q=kv&~k; a[q]=v[q]; k|=kv
    return a
ao=dilata(ao[...,None],ma,6)[...,0]; ao=np.repeat(np.repeat(ao,2,0),2,1)
A=dilata(A,hecho,8); RM=dilata(RM,hecho,8); EM=dilata(EM,hecho,8); N=dilata(N,hecho,8)
A=A*(1-.42*(1-np.clip(ao,0,1)))[...,None]; RM[...,0]=np.clip(ao,0,1)
def guarda(n,a,esp,l):
    if l!=LADO: a=a.reshape(l,LADO//l,l,LADO//l,3).mean((1,3))
    i=bpy.data.images.new(quien+'_'+n,l,l,alpha=False); i.colorspace_settings.name=esp; i.pixels.foreach_set(np.concatenate([a,np.ones((l,l,1),F)],-1).astype(F).ravel()); i.file_format='PNG'; i.pack(); return i
M=bpy.data.materials.new(quien); M.use_nodes=True; nt=M.node_tree; b=nt.nodes['Principled BSDF']
def tex(i): t=nt.nodes.new('ShaderNodeTexImage'); t.image=i; return t.outputs[0]
nt.links.new(tex(guarda('color',A,'sRGB',LADO)),b.inputs['Base Color']); s_=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex(guarda('orm',RM,'Non-Color',MED)),s_.inputs[0]); nt.links.new(s_.outputs[1],b.inputs['Roughness']); nt.links.new(s_.outputs[2],b.inputs['Metallic'])
nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex(guarda('normal',N,'Non-Color',MED)),nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
if EM.max()>0: nt.links.new(tex(guarda('emision',EM/max(EM.max(),1),'sRGB',MED)),b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=max(EM.max(),1)
L.data.materials.clear(); L.data.materials.append(M); L.data.name=quien
bpy.data.libraries.write(D+quien+'_malla.blend',{L},fake_user=True); print('LISTO',quien,len(L.data.vertices),sum(len(p.vertices)-2 for p in L.data.polygons),round(time.time()-t0),flush=True)
