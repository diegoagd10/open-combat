import bpy,sys,math,pickle,os,numpy as np
from mathutils import Matrix,Vector as V,Quaternion,Euler
sys.path[:0]=['taller/granadas','taller']
from cap import Fuente
D='taller/granadas/'; W='art/modelos/'
F=sys.argv[sys.argv.index('--')+1]; K,N_,AR={'luz':(1.73,'Luz','Luz'),'patron':(1.8,'Patron','ElPatron')}[F]
bpy.ops.wm.open_mainfile(filepath=W+F+'.blend'); s=bpy.context.scene; O=bpy.data.objects; T=O[AR]; body=O[AR+'Cuerpo']
CO=['Colibri','Tambor','Gatillo','Boca','TamborRepuesto1','TamborRepuesto2']; VAC=['Arma','ArmaGuardada','Carga','CargaRepuesto1','CargaRepuesto2']
B=lambda n:T.pose.bones['mixamorig:'+n]; bones=[b.name for b in T.pose.bones]; up=lambda:bpy.context.view_layer.update()
TR={o:{t.name:(t.strips[0].action,t.strips[0].action_slot) for t in o.animation_data.nla_tracks} for o in[T]+[O[n] for n in CO+VAC]}
for o in TR:
    for t in o.animation_data.nla_tracks: t.mute=True
def lee(c,f):
    for o in TR: o.animation_data.action,o.animation_data.action_slot=TR[o][c]
    s.frame_set(f); return {b:T.pose.bones[b].matrix_basis.copy() for b in bones},{n:O[n].matrix_world.copy() for n in CO}
ph=lambda t,a,b:(lambda u:u*u*(3-2*u))(min(1,max(0,(t-a)/(b-a))))
E=lambda r,p,y:Euler((math.radians(r),math.radians(p),math.radians(y)))
def R4(r,p,y): return E(r,p,y).to_matrix().to_4x4()
def mz(A,C,u):
    la,qa,sa=A.decompose(); lc,qc,sc=C.decompose(); return Matrix.LocRotScale(la.lerp(lc,u),qa.slerp(qc,u),sa.lerp(sc,u))
def pon(P,sel=None):
    for n,m in P.items():
        if sel is None or n in sel: T.pose.bones[n].matrix_basis=m
    up()
def toma(): return {n:T.pose.bones[n].matrix_basis.copy() for n in bones}
def mezcla(P,Q,u): return {n:mz(P[n],Q[n],u) for n in P}
def gira(n,p=0,y=0,r=0):
    b=B(n); m=b.matrix.copy(); t=Matrix.Translation(m.translation); b.matrix=t@R4(r,p,y)@t.inverted()@m; up()
def tronco(p=0,y=0,r=0,cu=0,ca=0,cy=0,cr=0):
    for n in('Spine','Spine1','Spine2'): gira(n,p/3,y/3,r/3)
    gira('Neck',cu,cy*.4,cr*.4); gira('Head',ca,cy*.6,cr*.6)
def pecho():
    q=(B('Spine2').matrix@T.data.bones['mixamorig:Spine2'].matrix_local.inverted()).to_quaternion(); return Matrix.LocRotScale(B('Spine2').head,q,V((1,1,1)))
def cadena(a,b,c,H,pole):
    a,fo,h=B(a),B(b),B(c); A=a.head.copy(); E0=fo.head.copy(); W0=h.head.copy(); l1=(E0-A).length; l2=(W0-E0).length; d=H.translation-A; L=min(d.length,(l1+l2)*.998); u=d.normalized(); p=pole-u*pole.dot(u); p.normalize()
    c=max(-1,min(1,(l1*l1+L*L-l2*l2)/(2*l1*L))); e=A+u*l1*c+p*l1*math.sqrt(1-c*c); t=A+u*L
    for b_,x,y in((a,E0-A,e-A),(fo,None,None)):
        if x is None: x=h.head-fo.head; y=t-fo.head
        m=b_.matrix.copy(); r=x.rotation_difference(y).to_matrix().to_4x4()@m.to_3x3().to_4x4(); r.translation=b_.head.copy(); b_.matrix=r; up()
    m=Matrix.LocRotScale(h.head.copy(),H.to_quaternion(),V((1,1,1))); h.matrix=m; up(); return d.length-L
ERR=[0]
POL={'Right':V((-.3,-.62,-.72)),'Left':V((-.1,.5,-.86))}
def brazo(l,H,pole=None):
    e=cadena(l+'Arm',l+'ForeArm',l+'Hand',H,pecho().to_quaternion()@(pole or POL[l])); ERR[0]=max(ERR[0],e*K)
def pierna(l,H,rod): return cadena(l+'UpLeg',l+'Leg',l+'Foot',H,rod)
def rig(M): l,q,_=M.decompose(); return Matrix.LocRotScale(l,q,V((1,1,1)))
AP0,OB0=lee('Apuntar',0); AP,OB=lee('Apuntar',30); pon(AP); GA=rig(OB['Colibri']); GR=GA.inverted()@rig(B('RightHand').matrix); GL=GA.inverted()@rig(B('LeftHand').matrix)
REL={n:OB['Colibri'].inverted()@OB[n] for n in CO[1:4]}; HREL={n:B('Hips').matrix.inverted()@OB[n] for n in CO[4:]}
pon(AP0); G0=rig(OB0['Colibri']); PIE0={l:rig(B(l+'Foot').matrix) for l in('Left','Right')}; ROD0={l:B(l+'Leg').head.copy() for l in PIE0}; CH0=pecho()
MU,_=lee('Morir',87); DED={l:[n for n in bones if n.startswith(f'mixamorig:{l}Hand') and not n.endswith('Hand')] for l in('Left','Right')}
for o in TR: o.animation_data.action=None
def dedos(l,P,u=1):
    for n in DED[l]: T.pose.bones[n].matrix_basis=mz(T.pose.bones[n].matrix_basis,P[n],u)
SG=OB['Colibri'].to_scale()
def bajo():
    me=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',a); return float(a.reshape(-1,3)[:,2].min())
pon(AP0); PISO=bajo()
gv=np.array([list(v.co) for v in O['Colibri'].data.vertices])*SG.x
print('ARMA',gv.min(0).round(3),gv.max(0).round(3),'GR',[round(x,3) for x in GR.translation],'GL',[round(x,3) for x in GL.translation],'G0',[round(x,3) for x in G0.translation],[round(math.degrees(x)) for x in G0.to_euler()],'PISO',round(PISO,3),'PIES',{l:[round(x,3) for x in m.translation] for l,m in PIE0.items()},'CADERA',[round(x,3) for x in B('Hips').head],'PECHO',[round(x,3) for x in B('Spine2').head],'CARA',[round(x,3) for x in B('Head').head])
