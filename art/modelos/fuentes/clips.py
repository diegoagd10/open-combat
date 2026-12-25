exec(open('fuentes/base.py').read())
CO1=B('Hips').head.copy()
STY=dict(Hips='Hips',Spine='Chest2',Spine1='Chest3',Spine2='Chest4',Neck='Neck',Head='Head')
import cap
class Vaiven:
    def __init__(k,n=120,amp=1.0):
        ix,G,P,dt,_=cap.load(cap.MP+'style/Swat_ID.bvh'); m=round(n/30/dt); best=None
        for a in range(600,min(len(P),4200)-m-6,20):
            e=np.linalg.norm(P[a]-P[a+m],axis=1).mean()+abs(np.linalg.norm(P[a+5]-P[a],axis=1).mean()-np.linalg.norm(P[a+m+5]-P[a+m],axis=1).mean()); r=np.ptp(P[a:a+m,0],axis=0).max(); e+=max(0,r-6)
            if best is None or e<best[0]: best=(e,a)
        a=best[1]; k.a,k.b=a,a+m; print('VAIVEN',best,m); i=np.linspace(a,a+m,n+1).round().astype(int); h=P[a,ix['LeftHip']]-P[a,ix['RightHip']]; Y=cap.rz(-math.atan2(-h[0],h[1]))
        sc=.5/P[a,ix['Hips'],2]; w=np.arange(n+1)/n; H=(P[i,0]-P[i,0].mean(0))@Y.T*sc; k.H=(H-np.outer(w,H[-1]-H[0]))*amp; k.n=n; k.Q={}
        for b,j in STY.items():
            q=[Matrix((Y@G[x,ix[j]]@G[a,ix[j]].T@Y.T).tolist()).to_quaternion() for x in i]; e=q[-1].inverted(); k.Q[b]=[Quaternion().slerp(Quaternion().slerp(e,x/n)@z,amp) for x,z in enumerate(q)]
    def aplica(k,i,w=1):
        i%=k.n; h=B('Hips'); m=h.matrix.copy(); m.translation+=V(k.H[i].tolist())*w; h.matrix=m; up(); ant=Quaternion()
        for b in STY:
            if b=='Hips': continue
            q=Quaternion().slerp(k.Q[b][i],w); d=q@ant.inverted(); pb=B(b); m=pb.matrix.copy(); t=pb.head.copy(); x=(d.to_matrix()@m.to_3x3()).to_4x4(); x.translation=t; pb.matrix=x; up(); ant=q
VV=Vaiven()
def pies(M=None):
    for l in('Left','Right'):
        m=(M or PIE0)[l]; h=B(l+'UpLeg').head; r=ROD0[l]-(CADL[l]+PIE0[l].translation)/2; pierna(l,m,V((max(.05,r.x),r.y,0)).normalized())
pon(AP0); CADL={l:B(l+'UpLeg').head.copy() for l in PIE0}
def cadera(v,p=0,y=0,r=0): h=B('Hips'); m=h.matrix.copy(); t=m.translation.copy(); m=R4(r,p,y)@m.to_3x3().to_4x4(); m.translation=t+V(v); h.matrix=m; up()
def objs(G,**k):
    C=G@Matrix.Scale(SG.x,4); d={'Colibri':C}; d.update({n:C@REL[n] for n in REL}); d.update({n:B('Hips').matrix@HREL[n] for n in HREL}); return d
FREE={l:mz(Matrix(),MU[f'mixamorig:{l}Hand'],.35) for l in('Left','Right')}
def libre(l,p,pole=None,giro=0):
    cadena(l+'Arm',l+'ForeArm',l+'Hand',Matrix.Translation(p)@B(l+'Hand').matrix.to_3x3().normalized().to_4x4(),pole or pecho().to_quaternion()@POL[l]); h=B(l+'Hand'); h.matrix_basis=FREE[l]@Matrix.Rotation(math.radians(giro),4,'Y'); up(); return rig(h.matrix)
def mano(l,Hg,p,u,pole=None,giro=0,arco=V((0,0,0)),polog=None):
    if u<=0: return brazo(l,Hg,polog)
    Hl=libre(l,p,pole,giro)
    if u>=1: return
    H=Matrix.LocRotScale(Hg.translation.lerp(p,u)+arco*math.sin(math.pi*u),Hg.to_quaternion().slerp(Hl.to_quaternion(),u),V((1,1,1))); a=pecho().to_quaternion()@(polog or POL[l]); b=pole or a; cadena(l+'Arm',l+'ForeArm',l+'Hand',H,a.normalized().lerp(b.normalized(),u))
PUNO={}
for n in DED['Left']:
    k=int(n[-1]); PUNO[n]=(R4(-10,-12,[0,38,45,40,0][k]) if 'Thumb' in n else R4([0,-78,-88,-55,0][k],0,0))
TOR={}
def tuerce(l,H,w=.6):
    f,h=B(l+'ForeArm'),B(l+'Hand'); q=(f.matrix.to_3x3().normalized().to_quaternion().inverted()@H.to_quaternion()); a=2*math.atan2(q.y,q.w); a0=TOR.get(l,0); a=a0+(a-a0+math.pi)%(2*math.pi)-math.pi; TOR[l]=a; f.matrix_basis=f.matrix_basis@Matrix.Rotation(a*w,4,'Y'); up(); h.matrix=Matrix.LocRotScale(h.head.copy(),H.to_quaternion(),V((1,1,1))); up()
def palma(ded,nor): y=ded.normalized(); z=-(nor-y*nor.dot(y)).normalized(); x=y.cross(z); return Matrix((x,y,z)).transposed().to_4x4()
def posa(l,Hg,H,u,pole,arco=V((0,0,0))):
    M=Matrix.LocRotScale(Hg.translation.lerp(H.translation,u)+arco*math.sin(math.pi*u),Hg.to_quaternion().slerp(H.to_quaternion(),u),V((1,1,1))); a=pecho().to_quaternion()@POL[l]; cadena(l+'Arm',l+'ForeArm',l+'Hand',M,a.normalized().lerp(pole.normalized(),u)); tuerce(l,M,.6*u)
def baja_pierna(l,z,w):
    a=B(l+'UpLeg'); p=a.head.copy(); d=B(l+'Foot').head-p; L=d.length; q=max(-.9,min(.9,(z-p.z)/L)); f=V((d.x,d.y,0)).normalized()*math.sqrt(1-q*q); m=a.matrix.copy(); x=Quaternion().slerp(d.rotation_difference(V((f.x,f.y,q))),w).to_matrix().to_4x4()@m.to_3x3().to_4x4(); x.translation=p; a.matrix=x; up()
def baja_espinilla(l,z,w):
    a=B(l+'Leg'); p=a.head.copy(); d=B(l+'Foot').head-p; L=d.length; q=max(-.9,min(.9,(z-p.z)/L)); f=V((d.x,d.y,0)).normalized()*math.sqrt(1-q*q); m=a.matrix.copy(); x=Quaternion().slerp(d.rotation_difference(V((f.x,f.y,q))),w).to_matrix().to_4x4()@m.to_3x3().to_4x4(); x.translation=p; a.matrix=x; up()
def empeine(l,w):
    b=B(l+'Foot'); d=(B(l+'ToeBase').head-b.head).normalized(); c=(b.head-B(l+'Leg').head).normalized(); v=(c+V((0,0,-.35))).normalized(); m=b.matrix.copy(); p=b.head.copy(); x=Quaternion().slerp(d.rotation_difference(v),w).to_matrix().to_4x4()@m.to_3x3().to_4x4(); x.translation=p; b.matrix=x; up()
def sigue(G):
    m=rig(B('RightHand').matrix)@GR.inverted(); return m if (m.translation-G.translation).length>.0005 else G
def reg(G): return toma(),{k:v.copy() for k,v in objs(G).items()}
CR0=CH0.inverted()@G0
def reposo():
    for i in range(121):
        pon(AP0); VV.aplica(i,1); pies(); c=pecho(); G=mz(G0,c@CR0,.75); brazo('Right',G@GR); brazo('Left',G@GL); yield reg(G)
def golpe(d):
    pon(AP); CA=pecho()
    PA={l:rig(B(l+'Foot').matrix) for l in PIE0}; crA=CA.inverted()@GA
    for i in range(13):
        t=i/30; k=(ph(t,-.012,.07)*(1-ph(t,.09,.395))); k2=ph(t,.03,.12)*(1-ph(t,.14,.4)); pon(AP)
        if d=='atras': cadera((.022*k,0,-.012*k),2*k); tronco(13*k,3*k,0); gira('Neck',-9*k+5*k2); gira('Head',-15*k+9*k2)
        else:
            z=1 if d=='izq' else -1; cadera((-.004*k,-.02*k*z,-.010*k),0,0,1.5*z*k); tronco(4*k,-11*k*z,12*k*z); gira('Neck',0,2*k*z,-6*k*z+3*k2*z); gira('Head',3*k,3*k*z,-9*k*z+5*k2*z)
        pies(PA); G=mz(GA,pecho()@crA,.8); G=G@R4(0,(6 if d=='atras' else 3)*k2,0); G.translation.z-=.012*k2; brazo('Right',G@GR); brazo('Left',G@GL); yield reg(G)
def toe(l,m,x): return m
def pasos(P,t,a,b,al=.045,d=.12):
    M={}
    for l,(t0,t1) in(('Left',(a,b)),('Right',(a+d,b+d))):
        u=ph(t,t0,t1); m=mz(P[l],PIE0[l],u); m.translation.z+=al*math.sin(math.pi*u); M[l]=m
    return M
def pie(): return {l:rig(B(l+'Foot').matrix) for l in PIE0}
def rodl():
    r={}
    for l in PIE0: a=B(l+'UpLeg').head; b=B(l+'Foot').head; v=B(l+'Leg').head-(a+b)/2; r[l]=v.normalized()
    return r
def piernas(M,R):
    for l in M: pierna(l,M[l],R[l])
def rod0(): return {l:V((max(.05,(ROD0[l]-(CADL[l]+PIE0[l].translation)/2).x),(ROD0[l]-(CADL[l]+PIE0[l].translation)/2).y,0)).normalized() for l in PIE0}
GI={g.index:g.name.split(':')[-1] for g in body.vertex_groups}; DOM=[GI[max(v.groups,key=lambda g:g.weight).group] if v.groups else '' for v in body.data.vertices]
MB=np.array([not('Hand' in d or 'ForeArm' in d) for d in DOM]); MM={l:np.array([d.startswith(l+'Hand') or d==l+'ForeArm' for d in DOM]) for l in('Left','Right')}
def alturas():
    me=body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a=np.empty(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',a); return a.reshape(-1,3)[:,2]-PISO
def apoya(l,w):
    a,e,h=B(l+'Arm').head.copy(),B(l+'ForeArm').head.copy(),rig(B(l+'Hand').matrix); z=1 if l=='Left' else -1; p=(e-(a+h.translation)/2).normalized(); d,n=V((.85,-.5*z,-.06)).normalized(),V((0,0,-1)); H=palma(d,n)
    if l=='Right': y=d; zz=(n-y*n.dot(y)).normalized(); H=Matrix((y.cross(zz),y,zz)).transposed().to_4x4()
    H.translation=V((a.x+(.13 if l=='Left' else .17),a.y+z*(.075 if l=='Left' else .11),PISO+.024)); H=mz(h,H,w); q=p.lerp(V((-.25,z,.12)).normalized(),w)
    for _ in range(8):
        cadena(l+'Arm',l+'ForeArm',l+'Hand',H,q); tuerce(l,H,.6*w); m=float(alturas()[MM[l]].min())
        if m>=-.002: break
        H.translation.z-=m
def aparecer():
    C=Fuente(T,'cmu/140_01.bvh',(None,0),600); n=60; f1=560; C.pon(f1,f1,False); fin=bajo()
    H1=V((B('Hips').head.x,B('Hips').head.y,0)); H=[]
    for i in range(n+1):
        t=i/30; f=425+(f1-425)*min(1,max(0,(t-.12)/1.05)); C.pon(f,f1,False,(-.0,0)); P=toma(); Pm=pie(); R=rodl(); u=ph(t,.95,1.65); Q=mezcla(P,AP0,u); pon(Q); M=pasos(Pm,t,.98,1.3,.04,.32); r0=rod0(); piernas(M,{l:R[l].lerp(r0[l],ph(t,1.0,1.5)) for l in R})
        if u==0: pon(P)
        z=bajo()-PISO; h=B('Hips'); m=h.matrix.copy(); m.translation.z-=z; h.matrix=m; up()
        g=1-ph(t,.35,1.35); tronco(0,0,0,10*g*.6,14*g*.6); VV.aplica(0,0); c=pecho(); K1=Matrix.Translation(V(((.17,-.035,-.13) if F=='luz' else (.14,-.045,-.085))))@R4(0,32,38); G=c@mz(K1,CR0,ph(t,.45,1.5)); G=mz(G,G0,ph(t,1.35,1.9)); dedos('Right',AP); dedos('Left',AP); brazo('Right',G@GR); G=sigue(G); brazo('Left',G@GL); yield reg(G)
def caer():
    C=Fuente(T,'cmu/139_16.bvh',(None,0),440); ts=[0,.18,.5,.85,1.1,1.32,1.6,2.4]; fs=[452,440,362,290,205,150,118,110]; n=72; TP=np.interp; g_=9.81/K; g0=None; ant=0
    C.pon(440,440); X0=V((B('Hips').head.x,B('Hips').head.y,0))
    for i in range(n+1):
        t=i/30; C.pon(float(TP(t,ts,fs)),440,True,(-.02,0)); [ (baja_pierna(l,PISO+(.125 if F=='luz' else .115),ph(t,1.05,1.4)),baja_espinilla(l,PISO+.045,ph(t,1.05,1.45)),empeine(l,ph(t,.95,1.35))) for l in PIE0 ]; tronco((9 if F=='luz' else 3.5)*ph(t,1.0,1.45)); dedos('Left',MU,ph(t,.1,.4)); dedos('Right',MU,ph(t,.3,.5)); P=toma(); u=ph(t,.02,.42); pon(mezcla(AP,P,u))
        k=ph(t,-.01,.08)*(1-ph(t,.12,.5)); cadera((.03*k,0,0)); tronco(9*k,2*k,0,-8*k,-14*k)
        if t<.7:
            M=pasos(pie(),0,9,10); w=ph(t,.12,.6); Pn={l:mz(PA_[l],M[l],w) for l in M}; R=rodl(); piernas(Pn,R)
        z=float(alturas()[MB].min()); h=B('Hips'); m=h.matrix.copy(); m.translation.z-=(z*ph(t,.2,.6) if z>0 else z)+.010*ph(t,1.1,1.4); h.matrix=m; up()
        if t>.34:
            w=ph(t,.33,.62); A=[n for n in bones if n.split(':')[1] in('RightArm','RightForeArm','RightHand')]
            for n in A: T.pose.bones[n].matrix_basis=mz(SUE[n],T.pose.bones[n].matrix_basis,w)
            up()
        if t>.34: [apoya(l,ph(t,.85,1.4)) for l in('Left','Right')]
        if t<=.34:
            G=mz(GA,pecho()@(CHA.inverted()@GA),.85); w=ph(t,.05,.34); G=G@R4(0,35*w,-10*w); G.translation.z-=.05*w; brazo('Right',G@GR) ; LH=B('Left'+'Hand').matrix.copy(); mano('Left',G@GL,B('LeftHand').head.copy(),ph(t,.1,.32)); g0=(t,G.copy()); SUE=toma()
        else:
            q=t-g0[0]; p=g0[1].translation; T1=math.sqrt(2*max(.01,p.z-PISO-.045)/g_); e=q-T1; z=max(PISO+.042,p.z-.5*g_*q*q)+(.025*abs(math.sin(e*15))*math.exp(-e/.1) if e>0 else 0); sl=min(q,T1+.14); G=Matrix.LocRotScale(V((p.x+.55*sl,p.y-.95*sl,z)),g0[1].to_quaternion().slerp(E(88,0,-35).to_quaternion(),ph(q,0,T1)),V((1,1,1)))
        yield reg(G)
pon(AP); CHA=pecho(); PA_=pie(); pon(AP0)
def victoria_luz():
    for i in range(97):
        t=i/30; pon(AP0); a=ph(t,0,.22)*(1-ph(t,.26,.5)); b=ph(t,.28,.56); f=ph(t,1.9,2.6); p1=sum(ph(t,x-.17,x)*(1-ph(t,x,x+.27)) for x in(1.0,1.46)); VV.aplica(i,1)
        cadera((.012*b,-.01*b,-.045*a+.02*b-.012*p1),3*a-5*b,0,0); tronco(9*a-9*b+3*p1,8*b,-3*b,4*a-4*b+3*f,6*a-13*b+9*f); pies()
        c=pecho(); AR_=B('RightArm').head; Gc=c@CR0@R4(0,-14,0); up_=V((.035,-.075,.262)); Hh=AR_+up_*(1-.13*f)+V((.03*f,-.03*f,-.05*f)); Gu=Matrix.Translation(V((0,0,0)))@R4(8,-82+8*p1,-12); Gu.translation=Hh-(Gu@GR).translation+Gu.translation+V((0,0,.012*math.sin(p1*3)))
        u=ph(t,.2,.58); G=mz(mz(G0,Gc,ph(t,0,.2)),Gu,u); G.translation+=V((.10,-.03,0))*math.sin(math.pi*u); pr=POL['Right'].lerp(V((.35,-.9,-.1)),u); brazo('Right',G@GR,pr)
        LA=B('LeftArm').head; q=c.to_quaternion(); pu=LA+q@V((.10,.115,.13-.12*p1)); pf=LA+q@V((.05,.095,-.17)); p=pu.lerp(pf,f); H=palma(q@V((.12,-.22,1)).lerp(V((.75,-.45,-.45)),f),q@V((-.55,-1,0)).lerp(V((-.35,-1,.2)),f)); H.translation=p; posa('Left',mz(G0,Gc,ph(t,0,.2))@GL,H,ph(t,.2,.6),q@V((-.15,.75,-.65))); dedos('Left',PUNO,ph(t,.25,.5)); yield reg(G)
def victoria_patron():
    for i in range(97):
        t=i/30; pon(AP0); b=ph(t,.1,.7); ab=ph(t,.55,1.0)*(1-ph(t,1.65,2.1)); pe=ph(t,1.75,2.15); g=sum(ph(t,x-.07,x)*(1-ph(t,x,x+.18)) for x in(2.2,2.52)); VV.aplica(i,1)
        cadera((-.004*b,.012*b,.012*b),-3*b,-4*b,0); tronco(-9*b-2*ab+2*g,-4*b+7*ab,2*b,-3*b,-4*b+6*g*1.0-4*ab,8*ab); pies(); c=pecho(); q=c.to_quaternion(); RA=B('RightArm').head
        Gs=Matrix.LocRotScale(V((0,0,0)),q@E(-14,-118,-8).to_quaternion(),V((1,1,1))); Hh=RA+q@V((.13,-.075,-.035)); Gs.translation=Hh-(Gs@GR).translation; u=ph(t,.12,.68); G=mz(G0,Gs,u); G.translation+=V((.06,-.02,.03))*math.sin(math.pi*u); brazo('Right',G@GR,POL['Right'].lerp(V((.1,-.55,-.83)),u)); G=sigue(G)
        LA=B('LeftArm').head; pa=LA+q@V((.10,.215,-.01+.03*ab)); pd=LA+q@V((.03,.10,-.23)); pp=q@V((.125,-.005,.02))+c.translation+V((.02*g,0,0)); w=pd.lerp(pa,ab).lerp(pp,pe); mano('Left',G@GL if u<.02 else G0@GL,w,ph(t,.1,.5),q@V((-.25,.5,-.8)).lerp(V((-.1,.8,-.5)),pe),-60*ab+20*pe); yield reg(G)
def derrota_luz():
    for i in range(97):
        t=i/30; pon(AP0); b=ph(t,.1,1.1); c1=ph(t,.35,1.4); su=ph(t,.0,.35)*(1-ph(t,.4,.9)); y=11*math.sin((t-1.45)*2*math.pi/1.05)*ph(t,1.4,1.6)*(1-ph(t,2.35,2.55)); VV.aplica(i,1)
        cadera((-.008*b,-.006*b,-.012*b+.008*su),2*b,0,0); tronco(15*c1-5*su,3*b,0,8*c1-4*su,14*c1-7*su,y); pies()
        for l,z in(('Left',1),('Right',-1)): gira(l+'Shoulder',0,0,-5*z*c1)
        c=pecho(); q=c.to_quaternion(); RA=B('RightArm').head; Gh=R4(6,72,-8); Hh=RA+V((.045,-.055,-.262)); Gh.translation=Hh-(Gh@GR).translation; u=ph(t,.2,1.05); G=mz(G0,Gh,u); G.translation+=V((.05,-.03,0))*math.sin(math.pi*u); brazo('Right',G@GR,POL['Right'].lerp(V((-.8,-.5,-.1)),u)); G=sigue(G)
        LA=B('LeftArm').head; mano('Left',G@GL,LA+V((.05,.05,-.262)),ph(t,.12,.95),V((-.8,.5,-.1)),80,V((.04,.05,0))); dedos('Left',MU,ph(t,.15,.6)*.8); yield reg(G)
def derrota_patron():
    ZC=PISO+.040+(T.data.bones['mixamorig:RightLeg'].head_local-T.data.bones['mixamorig:RightUpLeg'].head_local).length; X=B('Hips').head.x
    for i in range(97):
        t=i/30; pon(AP0); VV.aplica(i,.6); H=B('Hips').head.copy(); dz=B('Hips').head.z-B('RightUpLeg').head.z; w=ph(t,.25,1.05); wr=ph(t,.2,.75); d=ph(t,.8,1.6); br=math.sin((t-1.5)*2*math.pi/1.6)*ph(t,1.4,1.8)
        cadera(((X-.0-H.x)*w,0,(ZC+dz-.008*math.exp(-((t-1.08)/.06)**2)-H.z)*w),5*w,0,0); tronco(8*math.sin(math.pi*w)+17*d+1.4*br,0,0,8*d,17*d-1.4*br); u=B('RightUpLeg').head
        MR=Matrix.Translation(V((u.x-.237,u.y-.012,PISO+.068)))@R4(0,70,0)@PIE0['Right'].to_3x3().to_4x4(); a=mz(PIE0['Right'],MR,wr); a.translation.z+=.02*math.sin(math.pi*wr); c_=PIE0['Left'].copy(); c_.translation+=V((.085,.012,0))*ph(t,.1,.45); c_.translation.z+=.03*math.sin(math.pi*ph(t,.1,.45))
        pierna('Right',a,V((1,-.05,-.35*w))); pierna('Left',c_,V((1,.18,.1))); c=pecho(); q=c.to_quaternion(); RA=B('RightArm').head; alto=PISO+gv[:,0].max()
        Gk=R4(0,86,-12); Gk.translation=V((max(RA.x+.05,.17),RA.y-.045,alto+.004)); g=ph(t,.3,1.15); G=mz(G0,Gk,g); G.translation+=V((.03,-.03,0))*math.sin(math.pi*g); G.translation.z=max(G.translation.z,PISO+gv[:,0].max()*abs(math.sin(math.radians(86*g)))+.004); brazo('Right',G@GR,POL['Right'].lerp(V((-.5,-.8,-.3)),g)); G=sigue(G)
        kn=B('LeftLeg').head; H=palma(V((1,-.12,-.42)),V((-.1,.1,-1))); H.translation=kn+V((-.055,.0,.066)); posa('Left',G@GL,H,ph(t,.35,1.25),q@V((-.3,.85,-.2)),V((.03,.05,.02))); dedos('Left',MU,ph(t,.4,.8)*.7); yield reg(G)
def suaviza(L,i0=11,sg=2.2):
    for n in bones:
        if n.split(':')[1] not in [x+y for x in('Left','Right') for y in('Arm','ForeArm','Hand')]: continue
        D_=[x[0][n].decompose() for x in L]; q=np.array([list(d[1]) for d in D_])
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]=-q[i]
        for i in range(i0,len(q)):
            k=np.arange(max(i0-1,i-7),min(len(q),i+8)); g=min(sg,.4+.35*(i-i0)); w=np.exp(-((k-i)/g)**2/2); v=(q[k]*w[:,None]).sum(0); L[i][0][n]=Matrix.LocRotScale(D_[i][0],Quaternion(v/np.linalg.norm(v)),V((1,1,1)))
def levanta(L):
    for _ in range(3):
        for l in('Left','Right'):
            d=[]
            for b,o in L: pon(b); d.append(max(0,-float(alturas()[MM[l]].min())))
            d=np.array(d); d[:11]=0; m=np.array([d[max(0,i-2):i+3].max() for i in range(len(d))]); k=np.exp(-(np.arange(-4,5)/1.6)**2/2); m=np.convolve(np.pad(m,4,mode='edge'),k/k.sum(),'valid')
            for i,(b,o) in enumerate(L):
                if m[i]<.0004: continue
                pon(b); a,e,h=B(l+'Arm').head.copy(),B(l+'ForeArm').head.copy(),rig(B(l+'Hand').matrix); q=(e-(a+h.translation)/2).normalized(); h.translation.z+=m[i]; cadena(l+'Arm',l+'ForeArm',l+'Hand',h,q)
                for n in(l+'Arm',l+'ForeArm',l+'Hand'): b['mixamorig:'+n]=B(n).matrix_basis.copy()
FN=dict(Reposo=reposo,GolpeEspalda=lambda:golpe('atras'),GolpeIzquierda=lambda:golpe('izq'),GolpeDerecha=lambda:golpe('der'),Aparecer=aparecer,CaerAdelante=caer,Victoria=dict(luz=victoria_luz,patron=victoria_patron)[F],Derrota=dict(luz=derrota_luz,patron=derrota_patron)[F])
sel=sys.argv[sys.argv.index('--')+2:] or list(FN)
for c in sel:
    ERR[0]=0; TOR.clear(); L=[]; zs=[]
    for x in FN[c](): zs.append(bajo()-PISO); L.append(x)
    if c=='CaerAdelante': suaviza(L); levanta(L)
    pickle.dump(([({n:[list(r) for r in m] for n,m in b.items()},{n:[list(r) for r in m] for n,m in o.items()}) for b,o in L]),open(D+f'{F}_{c}.pkl','wb')); print('CLIP',F,c,len(L),'alcance',round(ERR[0],3),'piso',round(min(zs),3),round(max(zs),3),flush=True)
