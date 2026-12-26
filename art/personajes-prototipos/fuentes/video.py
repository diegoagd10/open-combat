import sys; sys.path.insert(0,'/home/dagd/projects/open-combat-3d/personajes'); import escena as e; from escena import *; import time
A=sys.argv[sys.argv.index('--')+1:]; q,f=A[:2]; salto=int(A[2]) if len(A)>2 else 1
e.abre(q,f); e.armas(['jaguar','garza']); s=e.s; T=e.T
S=f'/home/dagd/projects/open-combat-3d/personajes/cuadros/{q}-{f}/'; os.makedirs(S,exist_ok=True)
st,cam,root=studio(res=(960,1080) if salto==1 else(320,360),center=V((0,0,.5)),floor=0,grid=.25); s.eevee.taa_render_samples=16; s.render.film_transparent=False; s.render.image_settings.compression=15
nt=O_=bpy.data.materials['floor'].node_tree; g=next(n for n in nt.nodes if n.type=='NEW_GEOMETRY'); sp=next(n for n in nt.nodes if n.type=='SEPXYZ'); ad=nt.nodes.new('ShaderNodeVectorMath'); nt.links.new(g.outputs['Position'],ad.inputs[0]); nt.links.new(ad.outputs[0],sp.inputs[0])
sm=lambda t:(lambda t:t*t*(3-2*t))(min(1,max(0,t)))
def orbita(at,ang,dist,alto): a=math.radians(ang); return at+V((math.cos(a),math.sin(a),0))*dist+V((0,0,alto)),a
def guarda(w,c):
    for k,g in e.G.items():
        if k==w and not c.endswith(k.capitalize()):
            for o in g['n']: o.hide_render=False
            cuelga(g['r'],f'Guardar{k.capitalize()}Patron',g['eng'].inverted()); cuelga(g['ch'],g['chp'].name,g['chb'])
TL=[]
def seg(c,a,b,cam_,colg=None,ciclos=1):
    n=(b-a)*ciclos; 
    for i in range(n): TL.append((c,a+i%(b-a),i//(b-a),i/max(n-1,1),cam_,colg))
seg('Reposo',0,120,'vuelta','jaguar',2); seg('Reposo',0,75,'cara','jaguar')
seg('Apuntar',0,30,'tiro'); seg('Disparar',0,54,'tiro'); seg('Apuntar',46,72,'tiro')
seg('Trotar',0,20,'lado','jaguar',4); seg('Esprintar',0,27,'frente','garza',3)
seg('ApuntarJaguar',0,30,'tiro2'); seg('DispararJaguar',0,30,'tiro2'); seg('RecargarJaguar',0,90,'recarga'); seg('ApuntarGarza',0,72,'mira')
HX={}
def cadera(c,f):
    e.pose(c,f); return (T.matrix_world@T.pose.bones['mixamorig:Hips'].head).copy()
for c in('Trotar','Esprintar'): HX[c]=cadera(c,e.fin(c))-cadera(c,0)
t0=time.time(); j=0
for i,(c,fr,k,u,cm,w) in enumerate(TL):
    if i%salto or (salto>1 and 'CARA' in os.environ and cm not in('cara','vuelta','lado','frente')): continue
    h=cadera(c,fr); guarda(w,c); d=HX.get(c,V((0,0,0))); ad.inputs[1].default_value=(d.x*k,d.y*k,0); at=V((h.x,h.y,.50)); x=V((h.x,h.y,0))
    if cm=='vuelta': p,a=orbita(at,u*360,2.55,.16); l=78
    elif cm=='cara': b=T.pose.bones['mixamorig:Head'].head; at=V((b.x+.01,b.y,b.z+.035)); p,a=orbita(at,-38+76*sm(u),.92,-.10); l=62
    elif cm=='tiro': p,a=orbita(at,-52,2.35,.18); l=62
    elif cm=='lado': p,a=orbita(at,-62+20*u,2.55,.14); l=76
    elif cm=='frente': p,a=orbita(at,28+16*u,2.55,.14); l=76
    elif cm=='tiro2': p,a=orbita(at,38,2.35,.18); l=62
    elif cm=='recarga': at=V((h.x+.05,h.y,.66)); p,a=orbita(at,12,1.5,.14); l=62
    else: p,a=orbita(at,-60,2.4,.16); l=62
    cam.data.lens=l; look(cam,p,at); root.location=V((at.x,at.y,.5)); root.rotation_euler=(0,0,a); s.render.filepath=S+f'{j:04d}.png'; j+=1; bpy.ops.render.render(write_still=True)
print('CUADROS',j,round(time.time()-t0,1))
if salto>1: import subprocess; subprocess.run(['ffmpeg','-v','error','-y','-i',S+'%04d.png','-vf','tile=10x5','-frames:v','1','-update','1',S+'../hoja_'+q+'-'+f+'.jpg'])
