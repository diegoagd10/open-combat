import sys; sys.path.insert(0,'/home/dagd/projects/open-combat-3d/personajes'); import escena as e; from escena import *
q,f=sys.argv[sys.argv.index('--')+1:][:2]; e.abre(q,f); e.armas(['jaguar','garza']); s=e.s
P=[('ApuntarJaguar',30,-40),('ApuntarJaguar',30,60),('Apuntar',30,60),('Morir',30,40),] if len(sys.argv[sys.argv.index('--')+1:])>2 else [('Reposo',0,30),('Apuntar',30,-35),('Trotar',5,60),('Esprintar',8,20),('ApuntarJaguar',30,-40),('ApuntarGarza',30,50),('Recargar',40,20),('Agacharse',45,40),('Victoria',60,20),('Esprintar',20,-150),('Reposo',0,180),('Morir',30,40)]
S='/tmp/claude-1000/s/079538161582/scratchpad/v/'; os.makedirs(S,exist_ok=True); st,cam,root=studio(res=(480,600),center=V((0,0,.5)),floor=0,grid=.25); cam.data.lens=70; s.eevee.taa_render_samples=8
for i,(c,fr,a) in enumerate(P):
    e.pose(c,fr); h=e.T.pose.bones['mixamorig:Hips'].head; a=math.radians(a); at=V((h.x,h.y,max(.42,h.z-.06))); p=at+V((math.cos(a),math.sin(a),.12))*2.6
    if len(P)==4: at=e.T.pose.bones['mixamorig:LeftHandMiddle1'].head.copy(); p=at+V((math.cos(a),math.sin(a),.35))*.55
    look(cam,p,at); root.location=at; root.rotation_euler=(0,0,a); s.render.filepath=S+f'{q}{f}{i:02d}.png'; bpy.ops.render.render(write_still=True)
import subprocess; subprocess.run(['ffmpeg','-v','error','-y','-i',S+f'{q}{f}%02d.png','-vf','tile=6x2' if len(P)>4 else 'tile=4x1','-frames:v','1','-update','1',S+f'{q}-{f}{"-m" if len(P)==4 else ""}.jpg'])
