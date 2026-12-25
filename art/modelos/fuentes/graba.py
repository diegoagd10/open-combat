exec(open('fuentes/ver.py').read().split('for c in sel:')[0])
lee_=lambda c:pickle.load(open(D+f'{F}_{c}.pkl','rb'))
s.eevee.taa_render_samples=16; AP30=[({b:m for b,m in lee_('GolpeEspalda')[0][0].items()},lee_('GolpeEspalda')[0][1])]
def une(a,b,n):
    r=[]
    for j in range(1,n+1): u=ph(j,0,n); r.append(({k:mz(Matrix(a[0][k]),Matrix(b[0][k]),u) for k in a[0]},{k:mz(Matrix(a[1][k]),Matrix(b[1][k]),u) for k in a[1]}))
    return r
R=lee_('Reposo'); g=[]
for c in('GolpeEspalda','GolpeIzquierda','GolpeDerecha'): g+=AP30*18+lee_(c)
V_={'reposo':R[:-1],'golpes':g+AP30*14,'aparecer':[None]*6+lee_('Aparecer')+R[1:20],'caida':AP30*8+lee_('CaerAdelante')+[lee_('CaerAdelante')[-1]]*12,'victoria':R[:10]+lee_('Victoria')+[lee_('Victoria')[-1]]*10,'derrota':R[:10]+lee_('Derrota')+[lee_('Derrota')[-1]]*10}
KEY=dict(caida='CaerAdelante',aparecer='Aparecer',victoria='Victoria',derrota='Derrota')
if F=='luz': VI['Victoria']=((1,-.45,.1),(-.8,-.8,.16),(0,0,.71),4.5)
col=(.15,.95,.8) if F=='luz' else (1,.62,.18); mat=bpy.data.materials.new('Destello'); mat.use_nodes=True; nt=mat.node_tree; nt.nodes.clear(); em=nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value=(*col,1); tr=nt.nodes.new('ShaderNodeBsdfTransparent'); mx=nt.nodes.new('ShaderNodeMixShader'); ou=nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(tr.outputs[0],mx.inputs[1]); nt.links.new(em.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],ou.inputs[0]); mat.surface_render_method='BLENDED'
bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.02,major_segments=96,location=(0,0,-.015)); aro=bpy.context.object; aro.data.materials.append(mat)
bpy.ops.mesh.primitive_torus_add(major_radius=1,minor_radius=.012,major_segments=96); col_=bpy.context.object; m2=mat.copy(); col_.data.materials.append(m2)
ld=bpy.data.lights.new('Destello','POINT'); ld.color=col; ld.shadow_soft_size=.3; lo=bpy.data.objects.new('Destello',ld); s.collection.objects.link(lo); lo.location=(.35,0,.6)
MIOS=[T,body]+[o for o in O if o.type=='MESH' and (o.name in CO or o.parent==T or (o.parent and o.parent.parent==T))]; HR0={o:o.hide_render for o in MIOS}
for v,L in V_.items():
    if sel and v not in sel: continue
    k_=VI.get(KEY.get(v,''),((.8,-1,.15),(-.8,1,.2),(0,0,.5),2.9))
    for k in(0,1):
        d=V(k_[k]).normalized(); p=V(k_[2]); look(cam,p+d*k_[3],p); root.rotation_euler=(0,0,math.atan2(d.y,d.x)); out=D+f'v/{F}-{v}/{k}'; os.makedirs(out,exist_ok=True); [os.remove(out+'/'+x) for x in os.listdir(out)]
        for j,x in enumerate(L):
            for o in MIOS: o.hide_render=HR0[o] or x is None
            f=j-3 if v=='aparecer' else -1; on=0<=f<20; aro.hide_render=col_.hide_render=not on; ld.energy=0
            if on: q=f/19; e=(1-q)**2; r=.12+.5*(1-(1-q)**2); aro.scale=(r,r,r); y=min(1,f/13); col_.scale=(.44-.12*y,)*3; col_.location=(.02,0,.02+.85*y*(2-y)); mx.inputs[0].default_value=e; em.inputs[1].default_value=6; m2.node_tree.nodes[mx.name].inputs[0].default_value=(1-y)**.7; m2.node_tree.nodes[em.name].inputs[1].default_value=7; ld.energy=60*e
            if x is not None:
                for n,m in x[0].items(): T.pose.bones[n].matrix_basis=Matrix(m)
                for n,m in x[1].items(): O[n].matrix_world=Matrix(m)
            s.render.filepath=f'{out}/{j:04d}.png'; bpy.ops.render.render(write_still=True)
    print('VIDEO',F,v,len(L),flush=True)
