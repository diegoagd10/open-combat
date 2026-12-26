exec(open('taller/partida/clips.py').read().split('def reposo():')[0].replace('open-combat-3d/partida','open-combat-3d/granadas'))
def kf(t,K):
    ts=[k[0] for k in K]; v=[np.array(k[1],float) for k in K]
    if t<=ts[0]: return v[0]
    if t>=ts[-1]: return v[-1]
    i=max(j for j in range(len(ts)-1) if ts[j]<=t); h=ts[i+1]-ts[i]
    def m(j):
        if j in(0,len(ts)-1): return v[0]*0
        a=(v[j]-v[j-1])/(ts[j]-ts[j-1]); b=(v[j+1]-v[j])/(ts[j+1]-ts[j]); return np.where(a*b>0,2*a*b/np.where(np.abs(a+b)<1e-9,1,a+b),0)
    u=(t-ts[i])/h; return (2*u**3-3*u*u+1)*v[i]+(u**3-2*u*u+u)*h*m(i)+(3*u*u-2*u**3)*v[i+1]+(u**3-u*u)*h*m(i+1)
def kq(t,K):
    ts=[k[0] for k in K]
    if t<=ts[0]: return K[0][1]
    if t>=ts[-1]: return K[-1][1]
    i=max(j for j in range(len(ts)-1) if ts[j]<=t); a,b=K[i][1],K[i+1][1].copy()
    if a.dot(b)<0: b.negate()
    return a.slerp(b,ph(t,ts[i],ts[i+1]))
Q=lambda d,n:palma(V(d),V(n)).to_quaternion()
def ag(c,off,rot): return c@CR0@Matrix.Translation(V(off))@R4(*rot)
def izq(G,t,P,O,PO,W,base='LeftArm'):
    q=pecho().to_quaternion(); LA=B(base).head.copy(); w=float(kf(t,W)[0]); H=Matrix.LocRotScale(LA+q@V(kf(t,P)),q@kq(t,O),V((1,1,1))); posa('Left',G@GL,H,w,q@V(kf(t,PO)))
def tiro(G,t,P,N,PO,W):
    q=pecho().to_quaternion(); LA=B('LeftArm').head.copy(); w=float(kf(t,W)[0]); p=LA+q@V(kf(t,P)); pole=(q@V(kf(t,PO))).normalized(); n=q@V(kf(t,N)); g=G@GL; gp=q@POL['Left']
    M=Matrix.Translation(g.translation.lerp(p,w)); cadena('LeftArm','LeftForeArm','LeftHand',M,gp.normalized().lerp(pole,w)); f=(B('LeftHand').head-B('LeftForeArm').head).normalized(); H=palma(f,n).to_quaternion(); a=g.to_quaternion()
    if a.dot(H)<0: H.negate()
    M=Matrix.LocRotScale(M.translation,a.slerp(H,w),V((1,1,1))); cadena('LeftArm','LeftForeArm','LeftHand',M,gp.normalized().lerp(pole,w)); tuerce('Left',M,.5*w)
def der(G):
    brazo('Right',G@GR); return sigue(G)
def ded(u,r=None): 
    dedos('Left',PUNO,u)
AIR=30
def lanzar():
    n=36
    for i in range(n+1):
        t=i/30; pon(AP0); VV.aplica(i,.5)
        y=float(kf(t,[(0,[0]),(.2,[6]),(.45,[20]),(.52,[22]),(.64,[-10]),(.76,[-18]),(1.2,[0])])[0]); p=float(kf(t,[(0,[0]),(.2,[5]),(.45,[-7]),(.52,[-8]),(.64,[10]),(.78,[14]),(1.2,[0])])[0]); r=float(kf(t,[(0,[0]),(.45,[-5]),(.52,[-5]),(.66,[5]),(1.2,[0])])[0])
        c=float(kf(t,[(0,[0]),(.45,[-1]),(.52,[-1]),(.68,[1]),(1.2,[0])])[0]); cadera((.022*c,0,-.010-.008*abs(c) if 0<t<1.2 else 0),0,y*.25); tronco(p,y*.75,r,-p*.35,-p*.4,-y*.7); pies()
        k=ph(t,0,.25)*(1-ph(t,.85,1.18)); G=mz(G0,ag(pecho(),(-.02,-.02,-.055),(0,24,-14)),k); G=mz(G,pecho()@CR0,.0); G=der(G)
        tiro(G,t,[(.0,(.12,-.03,-.10)),(.16,(.045,.045,-.24)),(.23,(.03,.07,-.235)),(.35,(-.01,.17,-.05)),(.46,(-.07,.13,.12)),(.52,(-.08,.12,.13)),(.58,(.05,.09,.225)),(.63,(.18,.04,.19)),(.70,(.245,-.01,.04)),(.80,(.19,-.06,-.13)),(1.02,(.14,-.05,-.12))],
            [(0,(-.2,-1,.1)),(.2,(-.1,-1,0)),(.35,(.6,-.8,.1)),(.47,(1,-.1,.2)),(.54,(1,-.1,.2)),(.63,(.5,-.1,-.85)),(.74,(-.3,-.3,-.9)),(1.0,(-.3,-.7,-.6))],
            [(0,(-.1,.5,-.86)),(.18,(-.8,.55,-.2)),(.35,(-.2,.95,-.25)),(.48,(.15,.95,-.25)),(.62,(.0,.75,-.65)),(.8,(-.1,.7,-.7)),(1.1,(-.1,.5,-.86))],
            [(0,[0]),(.16,[1]),(.84,[1]),(1.18,[0])]); dedos('Left',PUNO,float(kf(t,[(0,[0]),(.12,[0]),(.24,[.62]),(.58,[.62]),(.65,[.05]),(.9,[.1]),(1.1,[0])])[0])); yield reg(G)
def explo(d):
    s=-1 if d=='frente' else 1
    for i in range(37):
        t=i/30; pon(AP0); VV.aplica(i,.3)
        k=float(kf(t,[(0,[0]),(.1,[1]),(.17,[1]),(.42,[.25]),(1.2,[0])])[0]); c=float(kf(t,[(0,[0]),(.12,[.35]),(.36,[1]),(.55,[.85]),(1.2,[0])])[0]); z=float(kf(t,[(0,[0]),(.12,[1]),(.3,[-.35]),(.55,[.15]),(1.0,[0])])[0])
        if s<0: x=float(kf(t,[(0,[0]),(.12,[-.05]),(.34,[-.085]),(.6,[-.07]),(1.2,[0])])[0])
        else: x=float(kf(t,[(0,[0]),(.12,[.06]),(.34,[.10]),(.6,[.08]),(1.2,[0])])[0])
        cadera((x,.012*z,-.075*c),(-5 if s<0 else 6)*k+3*c,5*z); tronco((-19 if s<0 else 24)*k+15*c,-9*z,5*z,(-7 if s<0 else -9)*k+2*c,(-10 if s<0 else -13)*k+5*c,6*z)
        M={l:PIE0[l].copy() for l in PIE0}; l,dx,a,b,a2,b2=('Right',-.15,.07,.27,.72,1.0) if s<0 else ('Left',.17,.05,.26,.74,1.02)
        u=ph(t,a,b)*(1-ph(t,a2,b2)); M[l].translation+=V((dx*u,(-.02 if l=='Right' else .02)*u,.035*math.sin(math.pi*ph(t,a,b))+.03*math.sin(math.pi*ph(t,a2,b2)))); pies(M)
        g=ph(t,0,.14)*(1-ph(t,.7,1.15)); G=mz(G0,ag(pecho(),(-.015,-.03,-.04),(6*s,20 if s<0 else 30,-16)),g); G=der(G)
        if s<0: P=[(0,(.12,-.03,-.06)),(.15,(.15,-.03,.10)),(.25,(.13,-.075,.105)),(.5,(.135,-.07,.08)),(.75,(.15,-.05,-.03))]; O=[(0,Q((.4,-.7,.4),(-.3,-.8,-.4))),(.16,Q((.1,-.75,.65),(.95,.1,.1))),(.55,Q((.15,-.8,.5),(.9,.1,.1))),(.8,Q((.6,-.6,.1),(0,-.7,-.6)))]; PO=[(0,(-.1,.5,-.86)),(.18,(.35,.85,-.35)),(.55,(.3,.85,-.4)),(.95,(-.1,.5,-.86))]
        else: P=[(0,(.12,-.02,-.08)),(.15,(.13,.16,-.03)),(.3,(.16,.14,-.12)),(.55,(.14,.09,-.16)),(.8,(.14,.0,-.13))]; O=[(0,Q((.6,-.4,-.3),(-.2,-.8,-.4))),(.18,Q((.75,.5,.1),(.3,-.2,-.9))),(.5,Q((.8,.2,-.4),(0,-.2,-.95))),(.8,Q((.7,-.4,-.3),(-.1,-.6,-.7)))]; PO=[(0,(-.1,.5,-.86)),(.2,(-.4,.8,-.3)),(.6,(-.4,.7,-.5)),(.95,(-.1,.5,-.86))]
        izq(G,t,P,O,PO,[(0,[0]),(.18,[1]),(.66,[1]),(1.12,[0])]); dedos('Left',MU,.6*float(kf(t,[(0,[0]),(.15,[1]),(.7,[1]),(1.1,[0])])[0])); yield reg(G)
MOR={}
def morir(f):
    f=max(0,min(87,f)); i=int(f); u=f-i
    for j in(i,min(87,i+1)):
        if j not in MOR: MOR[j]=lee('Morir',j)[0]
    return mezcla(MOR[i],MOR[min(87,i+1)],u) if u else MOR[i]
def volar():
    L=[]
    for i in range(55):
        t=i/30; f=float(kf(t,[(0,[24.5]),(.1,[26.2]),(.3,[28.2]),(.4,[30]),(.55,[34.5]),(.8,[42]),(1.8,[72])])[0]); P=morir(f)
        for o in TR: o.animation_data.action=None
        u=ph(t,-.02,.13); pon(mezcla(AP0,P,u)); a=ph(t,.02,.12)*(1-ph(t,.3,.44)); tronco(-10*a,6*a,0,8*a,10*a)
        for l,z in(('Left',1),('Right',-1)):
            gira(l+'Arm',-28*a,0,12*a*z); gira(l+'UpLeg',(-14 if z>0 else -4)*a); gira(l+'Leg',(8 if z>0 else 22)*a)
        z=bajo()-PISO; h=B('Hips'); m=h.matrix.copy(); m.translation.z-=min(0,z) if t<.36 else z*ph(t,.36,.44); h.matrix=m; up(); yield reg(G0)
def toser():
    n=72; GO=(.28,.62,1.3,1.66)
    for i in range(n+1):
        t=(i%n)/30; pon(AP0); VV.aplica(round(i*120/n),.6)
        k=0
        for x in GO: e=t-x; k+=(math.exp(-e/.13)*(1-math.exp(-e/.028))*1.55) if e>0 else 0
        s=sum(ph(t,x-.24,x)*(1-ph(t,x,x+.05)) for x in(GO[0],GO[2])); cadera((-.012-.006*k,0,-.022-.012*k),3+2*k); tronco(13+9*k-5*s,-6,0,5+5*k-3*s,9+7*k-4*s,-4)
        for l,z in(('Left',1),('Right',-1)): gira(l+'Shoulder',0,0,-4*k*z)
        pies(); G=der(ag(pecho(),(-.02,-.02,-.05),(0,26,-14))); h=B('Head'); hq=(h.matrix@T.data.bones['mixamorig:Head'].matrix_local.inverted()).to_quaternion(); q=pecho().to_quaternion()
        H=Matrix.LocRotScale(h.head+hq@V((.088,.012,.012+.004*k)),hq@Q((.15,-.75,.6),(-1,-.1,.05)),V((1,1,1))); posa('Left',G@GL,H,1,q@V((.2,.75,-.65))); dedos('Left',PUNO,.7); yield reg(G)
def cegado():
    n=84
    for i in range(n+1):
        t=i/30; pon(AP0); VV.aplica(i,.6)
        k=float(kf(t,[(0,[0]),(.09,[1]),(.2,[.9]),(.5,[.45]),(1.7,[.45]),(2.1,[.1]),(2.8,[0])])[0]); w=ph(t,.3,.5)*(1-ph(t,1.7,1.95)); o=math.sin((t-.5)*2*math.pi/1.2)*w; sh=math.sin((t-1.98)*2*math.pi/.42)*ph(t,1.95,2.05)*(1-ph(t,2.3,2.5)); c=ph(t,.05,.3)*(1-ph(t,2.0,2.6))
        cadera((-.045*c+.004*o,.012*o,-.035*c),-2*k+3*c,4*o); tronco(-13*k+13*c,-14*k+3*o,3*o,-4*k+5*c,-5*k+9*c,-16*k*1.0+10*sh)
        M={l:PIE0[l].copy() for l in PIE0}; u=ph(t,.1,.34)*(1-ph(t,2.0,2.3)); M['Right'].translation+=V((-.10*u,-.02*u,.03*math.sin(math.pi*ph(t,.1,.34))+.025*math.sin(math.pi*ph(t,2.0,2.3)))); pies(M)
        g=ph(t,.02,.25)*(1-ph(t,2.2,2.7)); G=mz(G0,ag(pecho(),(-.02,-.025,-.055),(0,30,-16)),g); G=der(G)
        h=B('Head'); hq=(h.matrix@T.data.bones['mixamorig:Head'].matrix_local.inverted()).to_quaternion(); q=pecho().to_quaternion(); LA=B('LeftArm').head.copy()
        H=Matrix.LocRotScale(h.head+hq@V((.108,-.058,.052+.003*o)),hq@Q((.0,-.97,.22),(-1,0,-.1)),V((1,1,1))); wa=float(kf(t,[(0,[0]),(.17,[1]),(1.72,[1]),(2.12,[.42]),(2.32,[.36]),(2.7,[0])])[0]); posa('Left',G@GL,H,wa,q@V((.55,.72,.30)),V((.035,.03,0))); dedos('Left',MU,.5*min(1,wa*1.2)); yield reg(G)
def suave(L,sg):
    for n in bones:
        if n.split(':')[1] not in('LeftArm','LeftForeArm','LeftHand'): continue
        D_=[x[0][n].decompose() for x in L]; q=np.array([list(d[1]) for d in D_])
        for i in range(1,len(q)):
            if q[i]@q[i-1]<0: q[i]=-q[i]
        for i in range(1,len(q)-1):
            k=np.arange(max(0,i-6),min(len(q),i+7)); g=min(sg*(1 if i<14 else .5 if i<20 else 1),.35*i+.05,.35*(len(q)-1-i)+.05); w=np.exp(-((k-i)/g)**2/2); v=(q[k]*w[:,None]).sum(0); L[i][0][n]=Matrix.LocRotScale(D_[i][0],Quaternion(v/np.linalg.norm(v)),V((1,1,1)))
FN=dict(LanzarGranada=lanzar,ExplosionFrente=lambda:explo('frente'),ExplosionEspalda=lambda:explo('atras'),MorirExplosion=volar,Toser=toser,Cegado=cegado)
sel=sys.argv[sys.argv.index('--')+2:] or list(FN)
for c in sel:
    ERR[0]=0; TOR.clear(); L=[]; zs=[]
    for x in FN[c](): zs.append(bajo()-PISO); L.append(x)
    if c=='LanzarGranada': suave(L,2.0)
    q=[{b:x[0][b].to_quaternion() for b in bones} for x in L]; j=max((2*math.degrees(math.acos(min(1,abs(q[i][b].dot(q[i-1][b]))))),b.split(':')[1],i) for i in range(1,len(q)) for b in bones)
    pickle.dump(([({n:[list(r) for r in m] for n,m in b.items()},{n:[list(r) for r in m] for n,m in o.items()}) for b,o in L]),open(D+f'{F}_{c}.pkl','wb')); print('CLIP',F,c,len(L),'alcance',round(ERR[0],3),'piso',round(min(zs),3),round(max(zs),3),'salto',j,flush=True)
