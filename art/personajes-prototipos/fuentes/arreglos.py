import bmesh
fu=bpy.data.objects['PortaarmasPatron']; Mf=np.array(fu.matrix_world); pf=P(fu.data)@Mf[:3,:3].T+Mf[:3,3]; pb=P(L.data)
an=lambda p:np.arctan2(p[:,1],p[:,0]); ra=lambda p:np.hypot(p[:,0],p[:,1]); T_=np.linspace(-np.pi,np.pi,73)
anillo=np.abs(pf[:,2]-np.median(pf[:,2]))<.03; kb=(pb[:,2]>pf[:,2].min()-.004)&(pb[:,2]<pf[:,2].max()+.004)&(np.abs(pb[:,1])<.19)
rb=np.array([max([0.]+ra(pb[kb])[np.abs((an(pb[kb])-t+np.pi)%(2*np.pi)-np.pi)<.07].tolist()) for t in T_]); rf=np.array([min([9.]+ra(pf[anillo])[np.abs((an(pf[anillo])-t+np.pi)%(2*np.pi)-np.pi)<.07].tolist()) for t in T_])
em=np.where(rf<8,np.maximum(rb+.002-rf,-.012),0)
for _ in range(2): em=np.convolve(np.r_[em[-2],em,em[1]],[.25,.5,.25],'valid'); em[0]=em[-1]=(em[0]+em[-1])/2
print('CINTO z',pf[:,2].min().round(3),pf[:,2].max().round(3),'empuje',(em*1000).round(0))
u=np.interp(an(pf),T_,em); atras=np.clip((-pf[:,0]-.085)/.03,0,1)*(np.abs(pf[:,1])<.05); r=ra(pf)[:,None]; d=np.c_[pf[:,:2]/r,np.zeros(len(pf))]*u[:,None]*(1-atras*(u>0)*.0)[:,None]
fu.data.vertices.foreach_set('co',((pf+d-Mf[:3,3])@np.linalg.inv(Mf[:3,:3]).T).ravel()); fu.data.update()
