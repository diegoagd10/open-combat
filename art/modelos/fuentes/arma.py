exec(open('fuentes/base.py').read().split("AP0,OB0=")[0])
NUEVOS=['Reposo','GolpeEspalda','GolpeIzquierda','GolpeDerecha','Aparecer','CaerAdelante','Victoria','Derrota']
def llena(act,slot,path,arr,frames):
    bag=act.layers[0].strips[0].channelbag(slot,ensure=True)
    for k in range(arr.shape[1]):
        fc=bag.fcurves.new(path,index=k); fc.keyframe_points.add(len(frames)); co=np.empty(len(frames)*2,np.float32); co[0::2]=frames; co[1::2]=arr[:,k]; fc.keyframe_points.foreach_set('co',co); fc.keyframe_points.foreach_set('interpolation',[1]*len(frames)); fc.update()
def crea(o,name): a=bpy.data.actions.new(name); sl=a.slots.new('OBJECT',o.name); a.layers.new('L').strips.new(type='KEYFRAME'); return a,sl
def pista(o,name,a,sl): t=o.animation_data.nla_tracks.new(); t.name=name; st=t.strips.new(name,0,a); st.action_slot=sl; t.mute=True
def seguido(q):
    q=np.array(q,np.float32)
    for i in range(1,len(q)):
        if q[i]@q[i-1]<0: q[i]=-q[i]
    return q
for o in TR:
    for t in list(o.animation_data.nla_tracks):
        if t.name in NUEVOS: o.animation_data.nla_tracks.remove(t)
for a in list(bpy.data.actions):
    if a.name.split('_')[0] in NUEVOS: bpy.data.actions.remove(a)
for c in NUEVOS:
    L=pickle.load(open(D+f'{F}_{c}.pkl','rb')); fr=np.arange(len(L)); a,sl=crea(T,c)
    for b in bones:
        m=[Matrix(x[0][b]).decompose() for x in L]; llena(a,sl,f'pose.bones["{b}"].rotation_quaternion',seguido([z[1] for z in m]),fr); lo=np.array([z[0] for z in m],np.float32)
        if b.endswith('Hips') or np.abs(lo).max()>1e-4: llena(a,sl,f'pose.bones["{b}"].location',lo,fr)
        assert np.abs(np.array([z[2] for z in m])-1).max()<2e-3,(c,b)
    pista(T,c,a,sl)
    for n in CO:
        o=O[n]; z=[Matrix(x[1][n]).decompose() for x in L]; a,sl=crea(o,c+'_'+n); llena(a,sl,'location',np.array([q[0] for q in z],np.float32),fr); llena(a,sl,'rotation_quaternion',seguido([q[1] for q in z]),fr); llena(a,sl,'scale',np.array([q[2] for q in z],np.float32),fr); pista(o,c,a,sl)
    for n in VAC: a,sl=crea(O[n],c+'_'+n); llena(a,sl,'scale',np.zeros((1,3),np.float32)+1e-4,np.arange(1)); pista(O[n],c,a,sl)
for o in TR:
    for t in o.animation_data.nla_tracks: t.mute=t.name!='Caminar'
s.render.fps=30; s.frame_start=0; s.frame_end=56; s.frame_set(0); bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=D+f'fin/{F}.blend',compress=True)
for m in bpy.data.materials:
    if not m.node_tree: continue
    for b in [n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED']:
        l=b.inputs['Base Color'].links
        if l and l[0].from_node.type=='MIX' and l[0].from_node.inputs[6].links: m.node_tree.links.new(l[0].from_node.inputs[6].links[0].from_socket,b.inputs['Base Color'])
for o in TR:
    for t in o.animation_data.nla_tracks: t.mute=False
bpy.ops.export_scene.gltf(filepath=D+f'fin/{F}.glb',export_format='GLB',export_extras=True,export_animations=True,export_animation_mode='NLA_TRACKS',export_image_format='JPEG',export_jpeg_quality=88,export_optimize_animation_size=False,export_optimize_animation_keep_anim_object=True,export_force_sampling=True,export_copyright='open-combat, todos los derechos reservados. Generado con IA (Tripo) y editado en Blender.')
print('HECHO',F,len(T.animation_data.nla_tracks),os.path.getsize(D+f'fin/{F}.glb')/1e6)
