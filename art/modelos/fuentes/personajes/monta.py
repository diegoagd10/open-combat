import bpy,sys,math,numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
quien,fuente=sys.argv[sys.argv.index('--')+1:][:2]; D='/home/dagd/projects/open-combat-3d/personajes/salida/'; W='/home/dagd/projects/open-combat/.claude/worktrees/personajes/art/modelos/'
bpy.ops.wm.open_mainfile(filepath=W+'patron.blend'); sc=bpy.context.scene; rig=bpy.data.objects['ElPatron']; viejo=bpy.data.objects['ElPatronCuerpo']; bones=[b.name for b in rig.data.bones]; ib={n:i for i,n in enumerate(bones)}; J={n.split(':')[1]:np.array(rig.data.bones[n].head_local) for n in bones}
with bpy.data.libraries.load(D+f'{quien}_{"malla" if fuente=="blender" else "tripo"}.blend') as (a,b): b.objects=[n for n in a.objects if n.startswith('Cuerpo')]
L=b.objects[0]; sc.collection.objects.link(L); L.name=quien.capitalize()+'Cuerpo'
ATRAS=dict(capitan=-.033,cuervo=-.022,compa=-.042,comandante=-.046)[quien] if fuente=='tripo' else 0.
if ATRAS:
    bpy.context.view_layer.objects.active=rig; rig.hide_set(False); rig.hide_viewport=False; bpy.ops.object.mode_set(mode='EDIT'); eb=rig.data.edit_bones; cu_=eb['mixamorig:Neck']; mov=[cu_]+list(cu_.children_recursive); des=np.linalg.inv(np.array(rig.matrix_world)[:3,:3])@np.array([ATRAS,0,0])
    for b in mov: b.use_connect=False
    pos=[(b,b.head.copy(),b.tail.copy()) for b in mov]
    for b,h_,t_ in pos: b.head=h_+Vector(des); b.tail=t_+Vector(des)
    bpy.ops.object.mode_set(mode='OBJECT')
def P(me): a=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',a); return a.reshape(-1,3)
Mv=np.array(viejo.matrix_world); pv=P(viejo.data)@Mv[:3,:3].T+Mv[:3,3]; gn={g.index:ib.get(g.name) for g in viejo.vertex_groups}; WV=np.zeros((len(pv),len(bones)))
for v in viejo.data.vertices:
    for g in v.groups:
        if gn[g.group] is not None: WV[v.index,gn[g.group]]+=g.weight
WV/=WV.sum(1,keepdims=True)+1e-9
tri=[]
for f in viejo.data.polygons:
    q=list(f.vertices); tri+=[[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)]
tri=np.array(tri); c=pv[tri].mean(1)
def arbol(k): t=tri[k]; return BVHTree.FromPolygons(pv.tolist(),t.tolist()),t
az=np.abs(c[:,1]); G={'izq':arbol((c[:,1]>0)&(c[:,2]<.56)&(az<.2)),'der':arbol((c[:,1]<0)&(c[:,2]<.56)&(az<.2)),'todo':arbol(np.ones(len(tri),bool))}
p=P(L.data); w=np.zeros((len(p),len(bones)))
def bari(q,a,b,c):
    u,v,s=b-a,c-a,q-a; d=[u@u,u@v,v@v,s@u,s@v]; m=d[0]*d[2]-d[1]**2+1e-15; y=(d[2]*d[3]-d[1]*d[4])/m; z=(d[0]*d[4]-d[1]*d[3])/m; r=np.clip([1-y-z,y,z],0,1); return r/r.sum()
for i,x in enumerate(p):
    k='todo' if x[2]>.47 or abs(x[1])>.2 else('izq' if x[1]>0 else 'der'); A,t=G[k]; l,_,f,_=A.find_nearest(Vector(x)); w[i]=bari(np.array(l),*pv[t[f]])@WV[t[f]]
e=np.empty(len(L.data.edges)*2,int); L.data.edges.foreach_get('vertices',e); e=e.reshape(-1,2)
_,inv=np.unique(np.round(p,5),axis=0,return_inverse=True); inv=inv.ravel(); n=inv.max()+1; cu=np.bincount(inv,minlength=n)[:,None]; un=lambda a:np.stack([np.bincount(inv,a[:,j],minlength=n) for j in range(a.shape[1])],1)/cu
E=inv[e]; E=E[E[:,0]!=E[:,1]]; q=un(p); w=un(w); gr=np.maximum(np.bincount(E.ravel(),minlength=n),1)[:,None]
def suaviza(w,m,it,u=.5):
    for _ in range(it):
        s=np.zeros_like(w); np.add.at(s,E[:,0],w[E[:,1]]); np.add.at(s,E[:,1],w[E[:,0]]); w=w+(s/gr-w)*u*m[:,None]
    return w
ay=np.abs(q[:,1]); sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); mano=ay>.375
w=suaviza(w,np.where(mano,.15,1.),6 if fuente=='blender' else 8)
mo=np.zeros_like(w); mo[:,ib['mixamorig:Head']]=1; cabeza_=ay<.16
h=sm(.862,.892,q[:,2])*cabeza_*(not ATRAS); w=w*(1-h[:,None])+mo*h[:,None]
if ATRAS:
    xc=.025+ATRAS; al=q[:,2]+.3*(q[:,0]-xc); r_=np.hypot((q[:,0]-xc)/1.25,q[:,1]); col=(1-sm(.062,.092,r_))*sm(.822,.846,q[:,2]); col=np.maximum(col,sm(.872,.892,q[:,2])*(ay<.16))
    hc=sm(.838,.890,al); nk=sm(.808,.862,al); z=np.zeros_like(w); z[:,ib['mixamorig:Head']]=hc; z[:,ib['mixamorig:Neck']]=nk*(1-hc); z[:,ib['mixamorig:Spine2']]=(1-nk)*(1-hc); w=w*(1-col[:,None])+z*col[:,None]
    w=suaviza(w,((q[:,2]>.80)&(q[:,2]<.90)&(ay<.14)).astype(float),4)
if (quien,fuente)==('comandante','tripo'):
    m=(q[:,1]>.076)&(q[:,1]<.125)&(q[:,2]>.838)&(q[:,2]<.925)&(q[:,0]>-.045); w[m]=0; w[m,ib['mixamorig:Spine2']]=1; print('ANTENA',m.sum())
if fuente=='blender':
    a=np.empty(len(p),int); L.data.attributes['parte'].data.foreach_get('value',a); nom=list(L['partes']); pa=np.zeros(n,int); pa[inv]=a
    for k,nm in enumerate(nom):
        m=pa==k
        if not m.any(): continue
        if nm in('ojos','cejas','pelo','barba','bigote','gorra','visera','lentes','filtros','aros','bandana'): w[m]=mo[m]
        if nm in('radio','disco','luz','hebilla'): w[m]=w[m].mean(0)
        if nm in('reloj',):
            z=np.zeros(len(bones)); z[ib['mixamorig:LeftForeArm']]=.45; z[ib['mixamorig:LeftHand']]=.55; w[m]=z
if 'dedo' in L.data.attributes:
    dd=np.empty(len(p),int); L.data.attributes['dedo'].data.foreach_get('value',dd); de=np.full(n,-1); de[inv]=dd; F5=('Index','Middle','Ring','Pinky','Thumb')
    for sd,nl in((1,'Left'),(-1,'Right')):
        for i,nm in enumerate(F5):
            m=np.flatnonzero((de==i)&(q[:,1]*sd>.3)); otros=[ib[f'mixamorig:{nl}Hand{f}{j}'] for f in F5 if f!=nm for j in(1,2,3,4)]; prop=[ib[f'mixamorig:{nl}Hand{nm}{j}'] for j in(1,2,3,4)]
            sob=w[np.ix_(m,otros)].sum(1); w[np.ix_(m,otros)]=0; B=np.stack([J[f'{nl}Hand{nm}{j}'] for j in(1,2,3,4)]); ej=(B[3]-B[0]); lg=ej@ej; t=((q[m]-B[0])@ej)/lg; tj=((B-B[0])@ej)/lg; W4=np.zeros((len(m),5)); an_=.07
            W4[:,0]=1-sm(-.12,.06,t)
            for j in range(4): ini=sm(tj[j]-an_,tj[j]+an_,t) if j else sm(-.12,.06,t); fi=sm(tj[j+1]-an_,tj[j+1]+an_,t) if j<3 else 0; W4[:,j+1]=ini-fi
            mix_=sm(-.05,.10,t)[:,None]; z=np.zeros((len(m),len(bones))); z[:,ib[f'mixamorig:{nl}Hand']]=W4[:,0]; z[:,prop]=W4[:,1:]; w[m]=(w[m]/np.maximum(w[m].sum(1,keepdims=True),1e-6))*(1-mix_)+z*mix_
w[w<.012]=0; o4=np.argsort(-w,1)[:,4:]; np.put_along_axis(w,o4,0,1); w/=w.sum(1,keepdims=True); w=w[inv]
L.vertex_groups.clear(); gs=[L.vertex_groups.new(name=b) for b in bones]
for j in np.flatnonzero(w.any(0)):
    for i in np.flatnonzero(w[:,j]): gs[j].add([int(i)],float(w[i,j]),'REPLACE')
L.parent=rig; L.matrix_parent_inverse=rig.matrix_world.inverted(); M=L.modifiers.new('Armature','ARMATURE'); M.object=rig; bpy.data.objects.remove(viejo)
exec(open(D+'../arreglos.py').read())
bpy.ops.outliner.orphans_purge(do_recursive=True); bpy.ops.wm.save_as_mainfile(filepath=D+f'{quien}-{fuente}.blend',compress=True); print('MONTADO',quien,fuente,len(p))
