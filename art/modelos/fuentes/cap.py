import sys; sys.path.insert(0,'taller/mocap')
import numpy as np, math
from bvh import load
from mathutils import Matrix,Vector as V,Quaternion
MP='taller/mocap/'
CMU=dict(Hips='Hips',Spine='LowerBack',Spine1='Spine',Spine2='Spine1',Neck='Neck',Head='Head')
ACC=dict(Hips='Hips',Spine='ToSpine',Spine1='Spine',Spine2='Spine1',Neck='Neck',Head='Head')
for m in(CMU,ACC):
    for a in('Left','Right'):
        for b in('Shoulder','Arm','ForeArm','UpLeg','Leg','Foot','ToeBase'): m[a+b]=a+b
NX=dict(Arm='ForeArm',ForeArm='Hand',UpLeg='Leg',Leg='Foot')
def rz(a): c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
class Fuente:
    def __init__(k,T,f,ref,cara,acc=False):
        k.T=T; ix,G,P,dt,_=load(MP+f); k.fps=1/dt; k.M=ACC if acc else CMU; k.n=len(P)
        if ref[0]: rx,RG,RP,_,_=load(MP+ref[0])
        else: rx,RG,RP=ix,G,P
        r=ref[1]; yaw=lambda P_,i,x: math.atan2(-(P_[i,x['LeftUpLeg']]-P_[i,x['RightUpLeg']])[0],(P_[i,x['LeftUpLeg']]-P_[i,x['RightUpLeg']])[1])
        Yr=rz(-yaw(RP,r,rx)); Yc=rz(-yaw(P,cara,ix)); k.D={}; k.al={}
        for b,j in k.M.items():
            D=np.einsum('ij,njk->nik',Yc,G[:,ix[j]])@(RG[r,rx[j]].T@Yr.T); k.D[b]=D
            R=T.data.bones['mixamorig:'+b].matrix_local.to_3x3(); s_=b.replace('Left','').replace('Right','')
            if s_ in NX:
                h=b[:len(b)-len(s_)]+NX[s_]; t=T.data.bones['mixamorig:'+h].head_local-T.data.bones['mixamorig:'+b].head_local; q=Yr@(RP[r,rx[k.M[h]] if h in k.M else rx[h]]-RP[r,rx[j]]); R=t.rotation_difference(V(q.tolist())).to_matrix()@R
            k.al[b]=R
        L=lambda P_,i,x:np.linalg.norm(P_[i,x['LeftLeg']]-P_[i,x['LeftUpLeg']])+np.linalg.norm(P_[i,x['LeftFoot']]-P_[i,x['LeftLeg']])
        db=T.data.bones; lt=(db['mixamorig:LeftLeg'].head_local-db['mixamorig:LeftUpLeg'].head_local).length+(db['mixamorig:LeftFoot'].head_local-db['mixamorig:LeftLeg'].head_local).length
        k.sc=lt/L(P,0,ix); k.H=(P[:,ix['Hips']]@Yc.T)*k.sc; k.z=P[:,:,2].min(1)*k.sc
    def pon(k,f,x0=0,brazos=True,org=(0,0)):
        import bpy
        f=min(max(f,0),k.n-1.001); i=int(f); u=f-i; h=k.H[i]*(1-u)+k.H[i+1]*u; T=k.T
        for b in T.pose.bones: b.matrix_basis=Matrix() if 'Hand' not in b.name else b.matrix_basis
        bpy.context.view_layer.update()
        for b in k.M:
            if not brazos and('Arm' in b): continue
            q=Matrix(k.D[b][i].tolist()).to_quaternion().slerp(Matrix(k.D[b][i+1].tolist()).to_quaternion(),u); pb=T.pose.bones['mixamorig:'+b]; m=(q.to_matrix()@k.al[b]).to_4x4()
            m.translation=V((h[0]-k.H[int(x0)][0]+org[0],h[1]-k.H[int(x0)][1]+org[1],h[2])) if b=='Hips' else pb.matrix.translation; pb.matrix=m; bpy.context.view_layer.update()
