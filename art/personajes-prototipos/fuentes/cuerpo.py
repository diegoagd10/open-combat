from cabeza import *
import colorsys
def hx(s): return np.array([int(s[i:i+2],16)/255 for i in(0,2,4)])
def tabla(z,*c): return z,c
class Puntos:
    def __init__(k,P): k.X,k.Y,k.Z=[P[:,i].astype(F) for i in range(3)]; k.s=(len(P),)
class Cuerpo:
    TZ=[.50,.56,.60,.66,.72,.78,.82,.850]; TCX=[-.006,-.006,-.004,-.004,-.004,-.002,.003,.006]; TRX=[.068,.068,.065,.069,.074,.071,.054,.034]; TRY=[.101,.101,.098,.103,.109,.104,.076,.040]
    SY=[.06,.11,.16,.237,.30,.352]; SRX=[.050,.046,.043,.039,.036,.030]; SRZ=[.050,.046,.041,.038,.034,.027]; SCZ=[.788,.790,.789,.787,.787,.787]
    LZ=[.105,.14,.20,.31,.40,.48,.54,.60]; LCX=[.014,.013,.010,.007,-.002,-.007,-.007,-.005]; LCY=[.082,.081,.078,.071,.062,.055,.051,.049]; LRX=[.040,.046,.047,.050,.057,.065,.069,.064]; LRY=[.036,.041,.041,.043,.048,.053,.054,.050]
    PT=2.5; plT=.0016; plM=.0042; plP=.0045; puno=.352; arrugabajo=.0055; h=.0013
    def torso(k,m,pl=1):
        d=secc(m,'z',k.TZ,k.TCX,[0]*len(k.TZ),k.TRX,k.TRY,k.PT); d=smax(d,m.Z-k.TZ[-1],.012); d=smax(d,k.TZ[0]-m.Z,.004)
        s=(-1,1); Yb=abs(m.Y); 
        class E: pass
        e=E(); e.X,e.Y,e.Z,e.s=m.X,Yb,m.Z,m.s; d=smin(d,cono(e,(-.004,.030,.838),(.004,.100,.806),.026,.034),.022)
        if pl: d=d+k.plT*(1-2*abs(ruido(m.X*14+m.Z*9,m.Y*17,m.Z*30+m.Y*12+3)))
        return d
    def mangas(k,m,pl=1):
        a=abs(m.Y); X=m.X
        class E: pass
        e=E(); e.X,e.Y,e.Z,e.s=m.X,a,m.Z,m.s
        d=secc(e,'y',k.SY,[.010,.013,.012,.012,.014,.016],k.SCZ,k.SRX,k.SRZ,2.1); d=smax(d,a-k.puno,.004); d=smax(d,.045-a,.02)
        if pl:
            A=k.plM*(np.exp(-((a-.235)/.055)**2)+.8*np.exp(-((a-.325)/.03)**2)+.55*np.exp(-((a-.13)/.035)**2)+.12)
            d=d+A*(1-2.2*abs(ruido(m.X*15+4,m.Y*46+m.Z*22,m.Z*15+m.X*8)))
        return d
    def tronco(k,m,pl=1): return smin(k.torso(m,pl),k.mangas(m,pl),.026)
    def piernas(k,m,pl=1):
        r=[]
        for s in(1,-1):
            class E: pass
            e=E(); e.X,e.Y,e.Z,e.s=m.X,m.Y*s,m.Z,m.s; r.append(secc(e,'z',k.LZ,k.LCX,k.LCY,k.LRX,k.LRY,2.2))
        d=smin(r[0],r[1],.012); d=smax(d,k.LZ[0]-m.Z,.006); d=smax(d,m.Z-k.LZ[-1],.004)
        if pl:
            A=k.arrugabajo*np.exp(-((m.Z-.150)/.045)**2)+k.plP*(.9*np.exp(-((m.Z-.300)/.05)**2)+.7*np.exp(-((m.Z-.49)/.05)**2)+.35)
            q=m.Z*36+abs(m.Y)*30-m.X*14; d=d+A*(1-2.2*abs(ruido(m.X*13+2,m.Y*13+9,q)))*paso(0,.02,m.Z-k.LZ[0])
        return d
    def frente(k,y,z,off=0):
        c,rx,ry=[float(suave(np.array([z],F),k.TZ,v)[0]) for v in(k.TCX,k.TRX,k.TRY)]
        f=lambda y:c+rx*max(1-abs(y/ry)**k.PT,0)**(1/k.PT); s=(f(y+.004)-f(y-.004))/.008; yaw=-math.degrees(math.atan(s)); n=np.array([math.cos(math.radians(yaw)),math.sin(math.radians(yaw)),0]); return np.array([f(y),y,z])+n*off,rot(0,0,yaw)
    def bota(k,m,alto=.125,gordo=1):
        a=abs(m.Y); cy=.084
        class E: pass
        e=E(); e.X,e.Y,e.Z,e.s=m.X,a,m.Z,m.s
        d=cono(e,(-.006,cy,.033),(.086,cy+.003,.027),.0305*gordo,.0305*gordo,(1,1.0,1.0)); d=smin(d,elip(e,(.092,cy+.003,.030),(.036,.034*gordo,.027)),.012)
        c=secc(e,'z',[.03,.06,.09,.13],[.012,.013,.013,.013],[cy]*4,[.040,.041,.036,.037],[.030,.031,.030,.034],2.2); c=smax(c,m.Z-alto,.004); c=smax(c,.03-m.Z,.004)
        d=smin(d,c,.022); return smax(d,.010-m.Z,.002)
    def suela(k,m,alto=.015,tacos=1):
        a=abs(m.Y); cy=.084; t=np.clip((m.X+.006)/.098,0,1); r=.0345-.004*np.sin(np.pi*t)+.002*t; d=np.sqrt((m.X+.006-t*.098)**2+(a-cy-.003*t)**2)-r
        d=np.maximum(d,abs(m.Z-alto/2)-alto/2)
        if tacos: d=np.maximum(d,-np.maximum(np.maximum(.0034-abs(((m.X/.0165)%1)-.5)*.0165*1.0-.0018,-(d+.007)),m.Z-.0065)); d=np.maximum(d,-np.maximum(abs(m.X-.032)-.007,m.Z-.005))
        return d
    def cordones(k,m,z0=.058,z1=.119,n=5,r=.0021):
        a=m.Y; d=1.; xf=lambda z:float(np.interp(z,[.05,.065,.08,.10,.125],[.0835,.0690,.0580,.0515,.0525])); zs=np.linspace(z0,z1,n)
        for s in(1,-1):
            for i,z in enumerate(zs):
                for t in(1,-1):
                    A=(xf(z)-.003,s*.084+t*.0135,z); C=(xf(z)+.0012,s*.084,(z+(zs[i+1] if i<n-1 else z))/2)
                    d=np.minimum(d,cono(m,A,C,r,r))
        return d
def tapa(m,b,t,reg,k=.0025): return smax(b-t,reg,k)
def franja(v,a,b): return np.maximum(a-v,v-b)
def caja2(u,v,a,b,r): qx=abs(u)-a+r; qy=abs(v)-b+r; return np.sqrt(np.maximum(qx,0)**2+np.maximum(qy,0)**2)+np.minimum(np.maximum(qx,qy),0)-r
def lin(p,a,b,w):
    a,b=np.array(a),np.array(b); e=b-a; t=np.clip(((p[0]-a[0])*e[0]+(p[1]-a[1])*e[1])/(e@e),0,1); return np.sqrt((p[0]-a[0]-t*e[0])**2+(p[1]-a[1]-t*e[1])**2)-w
def poli(u,v,pts):
    pts=np.array(pts,float); d=np.full(np.shape(u),1e9); s=np.ones(np.shape(u)); n=len(pts)
    for i in range(n):
        a,b=pts[i],pts[i-1]; e=b-a; wx,wy=u-a[0],v-a[1]; t=np.clip((wx*e[0]+wy*e[1])/(e@e),0,1); d=np.minimum(d,(wx-e[0]*t)**2+(wy-e[1]*t)**2)
        c1,c2,c3=v>=a[1],v<b[1],e[0]*wy>e[1]*wx; s=np.where((c1&c2&c3)|(~c1&~c2&~c3),-s,s)
    return s*np.sqrt(d)
def mix(a,b,t): t=np.asarray(t)[:,None]; return a*(1-t)+b*t
class Obra:
    def __init__(k,H): k.H=H; k.p=[]
    def pon(k,n,caja_,h,sdf,col,tri,rug=.8,met=0,luz=0): k.p.append((n,caja_,h,sdf,col,tri,rug,met,luz))
def liso(c,v=.06,e=60):
    c=hx(c) if isinstance(c,str) else np.array(c)
    return lambda m:np.clip(c*(1+v*fbm(m.X*e,m.Y*e,m.Z*e))[:,None],0,1)
def piel(c,barba=0,p={}):
    c=hx(c)
    def f(m):
        r=np.tile(c,(len(m.X),1)); a=abs(m.Y); zb=p.get('zboca',.892); zo=p.get('zojo',.929); zn=p.get('znariz',.908)
        g=lambda x,y,z,s:np.exp(-(((m.X-x)**2+(a-y)**2+(m.Z-z)**2)/s**2))
        roj=.55*g(.08,0,zn,.012)*p.get('narizroja',1)+.35*g(.06,.028,zn+.002,.016)+.4*g(.0,.057,.92,.018); r=mix(r,r*np.array([1.12,.72,.66]),np.clip(roj,0,1))
        lab=np.exp(-((m.Z-zb+.0006)/.0046)**2)*paso(.019,.0125,a)*paso(.058,.066,m.X); r=mix(r,c*np.array([.80,.52,.50]),np.clip(lab*1.15,0,.85))
        r=mix(r,r*.45,np.clip(np.exp(-((m.Z-zb+.0002)/.0009)**2)*paso(.0165,.013,a)*paso(.062,.068,m.X),0,1))
        r=mix(r,r*.62,.75*np.clip(g(.066,p.get('yojo',.0185),zo+.002,.0125),0,1)); r*=(1+.045*fbm(m.X*70,m.Y*70,m.Z*70))[:,None]
        if barba: r=mix(r,r*np.array([.55,.56,.6]),barba*paso(.905,.895,m.Z)*paso(.0,.02,m.X)*paso(.868,.876,m.Z))
        return np.clip(r,0,1)
    return f
def ojo(iris,p={}):
    i=hx(iris); yo=p.get('yojo',.0185); zo=p.get('zojo',.929)
    def f(m):
        q=np.sqrt((abs(m.Y)-yo+.0006)**2+(m.Z-zo-.0004)**2); r=np.tile(np.array([.86,.83,.79]),(len(q),1)); r=mix(r,i*.5,paso(.0049,.0045,q)); r=mix(r,i*(1),paso(.0042,.0036,q)); r=mix(r,i*0+.02,paso(.0023,.0019,q))
        w=np.sqrt((abs(m.Y)-yo+.0006-.0014*np.sign(m.Y))**2+(m.Z-zo-.0022)**2); r=mix(r,r*0+1,paso(.0011,.0008,w)); return mix(r,r*.45,paso(zo+.0018,zo+.0046,m.Z))
    return f
