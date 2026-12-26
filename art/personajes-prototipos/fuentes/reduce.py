import bpy,sys,numpy as np,math
from mathutils import Matrix
q=sys.argv[sys.argv.index('--')+1]; D='/home/dagd/projects/open-combat-3d/personajes/'
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=D+f'tripo/{q}_plano.glb')
m=[o for o in bpy.data.objects if o.type=='MESH']; print('N',len(m)); L=m[0]; bpy.context.view_layer.objects.active=L; L.select_set(True)
L.data.transform(L.matrix_world); L.parent=None; L.matrix_world=Matrix()
def P(): a=np.empty(len(L.data.vertices)*3,np.float32); L.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
p=P(); k=.9985/(p[:,2].max()-p[:,2].min()); L.data.transform(Matrix.Scale(k,4)@Matrix.Translation((0,-(p[:,1].max()+p[:,1].min())/2,-p[:,2].min())))
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.object.mode_set(mode='OBJECT'); print('V',len(L.data.vertices),len(L.data.polygons),flush=True)
for a in list(L.data.attributes):
    if a.name.startswith('custom_normal'): L.data.attributes.remove(a)
for r in(.12,): M=L.modifiers.new('d','DECIMATE'); M.ratio=r; bpy.ops.object.modifier_apply(modifier='d'); print('R',len(L.data.polygons),flush=True)
L.name='Cuerpo'; L.data.name=q+'_tripo'; bpy.data.libraries.write(D+f'salida/{q}_medio.blend',{L},fake_user=True)
p=P(); a=abs(p[:,1]); np.set_printoptions(precision=3,suppress=True,linewidth=200)
print('CAJA',p.min(0),p.max(0))
for y in np.arange(.12,.54,.03):
    for s in(1,-1):
        b=p[abs(p[:,1]*s-y)<.006]; b=b[b[:,2]>.6]
        if len(b): print('BRAZO',s,round(float(y),3),'x',(b[:,0].min()+b[:,0].max())/2,np.ptp(b[:,0]),'z',(b[:,2].min()+b[:,2].max())/2,np.ptp(b[:,2]))
for z in(.02,.08,.12,.2,.31,.4,.48,.52,.55):
    b=p[(abs(p[:,2]-z)<.004)&(p[:,1]>.0)&(a<.2)]; print('PIERNA',z,'x',b[:,0].min(),b[:,0].max(),'y',b[:,1].min(),b[:,1].max())
for z in np.arange(.58,1.0,.02):
    b=p[(abs(p[:,2]-z)<.004)&(a<.16)]; print('TRONCO',round(float(z),2),'x',b[:,0].min(),b[:,0].max(),'y',b[:,1].min(),b[:,1].max())
