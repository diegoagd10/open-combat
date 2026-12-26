import bpy,sys,os,math,numpy as np
from mathutils import Vector as V,Matrix
sys.path.insert(0,'/home/dagd/projects/open-combat-3d'); from lib import studio,look
D='/home/dagd/projects/open-combat-3d/personajes/'; WM='/home/dagd/projects/open-combat/.claude/worktrees/personajes/art/modelos/'
CO=['Colibri','Tambor','Gatillo','Boca','TamborRepuesto1','TamborRepuesto2']; VAC=['Arma','ArmaGuardada','Carga','CargaRepuesto1','CargaRepuesto2']
def abre(q,f):
    global s,O,T,TR,G
    bpy.ops.wm.open_mainfile(filepath=D+f'salida/{q}-{f}.blend'); s=bpy.context.scene; O=bpy.data.objects; T=O['ElPatron']; TR={}
    for n in ['ElPatron']+CO+VAC:
        o=O[n]; TR[n]={t.name:(t.strips[0].action,t.strips[0].action_slot,int(t.strips[0].frame_end)) for t in o.animation_data.nla_tracks}
        for t in o.animation_data.nla_tracks: t.mute=True
    G={}
def armas(cuales):
    for w in cuales:
        a=set(O); bpy.ops.import_scene.gltf(filepath=WM+w+'.glb'); n=[o for o in O if o not in a]; d={o.name.split('.')[0]:o for o in n}; an={}
        for o in n:
            if o.animation_data:
                an[o]={t.name:(t.strips[0].action,t.strips[0].action_slot) for t in o.animation_data.nla_tracks}; o.animation_data.action=None
                for t in list(o.animation_data.nla_tracks): o.animation_data.nla_tracks.remove(t)
        r=d[w.capitalize()]; ch=d['Cartucho' if w=='jaguar' else 'Bateria']; G[w]=dict(d=d,an=an,r=r,ch=ch,n=n,eng=d['Enganche'].matrix_basis.copy(),chb=ch.matrix_basis.copy(),chp=ch.parent)
def cuelga(o,p,m=None): o.parent=O[p]; o.matrix_parent_inverse=Matrix(); o.matrix_basis=m or Matrix()
def fin(c): return TR['ElPatron'][c][2]
def pose(c,f):
    for n,t in TR.items(): O[n].animation_data.action,O[n].animation_data.action_slot=t[c][:2]
    mano=next((w for w in('jaguar','garza') if c.endswith(w.capitalize()) and not c.startswith('Cambiar')),None)
    for w,g in G.items():
        vis=w==mano
        for o in g['n']: o.hide_render=not vis
        if vis:
            cuelga(g['r'],'Arma'); k='Disparar' if c.startswith('Disparar') else 'Recargar' if c.startswith('Recargar') else None
            for o,a in g['an'].items():
                if o is g['ch']: continue
                if k in a: o.animation_data.action,o.animation_data.action_slot=a[k]
                else: o.animation_data.action=None
            g['ch'].rotation_mode='QUATERNION'
            if g['ch'].animation_data: g['ch'].animation_data.action=None
            cuelga(g['ch'],'Carga')
    s.frame_set(f)
