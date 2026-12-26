exec(open('taller/granadas/base.py').read().split('for o in TR: o.animation_data.action=None')[0]+"\nfor o in TR: o.animation_data.action=None\n")
from lib import studio,look
A=sys.argv[sys.argv.index('--')+2:]; modo=A[0]; sel=A[1:]
for n in VAC: O[n].scale=(1e-4,)*3
for o in O:
    if o.type=='MESH' and o.name.startswith('Icosphere'): o.hide_render=True
VI=dict(MorirExplosion=((.4,-1,.25),(.9,1,.3),(-.1,0,.36),4.2),CaerAdelante=((.5,-1,.35),(.9,1,.35),(.2,-.05,.36),4.6),Aparecer=((.75,-1,.2),(-.7,1,.2),(0,0,.5),2.9),Victoria=((1,-.45,.12),(-.8,-.8,.2),(0,0,.62),3.7),Derrota=((1,-.45,.12),(.5,1,.2),(0,0,.5),2.9))
res=(640,720) if modo=='full' else (320,360); st,cam,root=studio(res=res,fps=30,center=V((0,0,.5)),floor=-.021,grid=.25); cam.data.lens=60; cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=20.25
if modo!='full': s.eevee.taa_render_samples=8
for c in sel:
    L=pickle.load(open(D+f'{F}_{c}.pkl','rb')); v=VI.get(c,((.8,-1,.15),(-.8,1,.2),(0,0,.5),2.9)); fr=range(len(L)-(1 if c=='Reposo' else 0)) if modo=='full' else ([int(x) for x in modo.split(',')] if ',' in modo else [int(x) for x in np.linspace(0,len(L)-1,int(modo))])
    for k in(0,1):
        d=V(v[k]).normalized(); p=V(v[2]); look(cam,p+d*v[3],p); root.rotation_euler=(0,0,math.atan2(d.y,d.x)); out=D+f'v/{F}_{c}/{k}'; os.makedirs(out,exist_ok=True); [os.remove(out+'/'+x) for x in os.listdir(out)]
        for j,i in enumerate(fr):
            for n,m in L[i][0].items(): T.pose.bones[n].matrix_basis=Matrix(m)
            for n,m in L[i][1].items(): O[n].matrix_world=Matrix(m)
            s.render.filepath=f'{out}/{j:04d}.png'; bpy.ops.render.render(write_still=True)
