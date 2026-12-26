from cuerpo import *
CZ=((-.10,-.135,.47),(.13,.135,.875)); CT=((-.10,-.37,.47),(.115,.37,.885)); CP=((-.10,-.14,.09),(.10,.14,.62)); CB=((-.055,-.135,-.003),(.145,.135,.145)); CH=((-.09,-.085,.82),(.115,.085,1.03)); CM1=((-.05,.33,.74),(.12,.535,.835)); CM2=((-.05,-.535,.74),(.12,-.33,.835))
def costura(m,d,r,w=.0009,k=.62): return mix(r,r*k,np.exp(-(d/w)**2))
def manos(o,c,guante=None,desnudo=.0):
    for sg,cj in((1,CM1),(-1,CM2)):
        n='izq' if sg>0 else 'der'
        o.pon('mano_'+n,cj,.0009,lambda m,sg=sg:mano(m,o.H,sg)-(.0012 if guante and not desnudo else 0),(liso(guante,.1,90) if guante and not desnudo else uñas(c,o.H,sg)),1500,.62)
        if guante and desnudo:
            o.pon('guante_'+n,cj,.0009,lambda m,sg=sg:smax(mano(m,o.H,sg)-.0024,abs(m.Y)-desnudo-.012*np.clip((m.X-.03)/.03,0,1)*0,.0012),liso(guante,.12,90),700,.75)
def uñas(c,H,sg):
    p=piel(c,0,{'narizroja':0}); tips=[np.array(H['mixamorig:'+('Left' if sg>0 else 'Right')+f'Hand{f}4']) for f in('Index','Middle','Ring','Pinky')]
    def f(m):
        r=np.tile(hx(c),(len(m.X),1))*(1+.05*fbm(m.X*70,m.Y*70,m.Z*70))[:,None]
        for t in tips: d=np.sqrt(((m.X-t[0])/.0045)**2+((m.Y-t[1]+.0085*sg)/.0055)**2); r=mix(r,np.minimum(hx(c)*np.array([1.18,1.18,1.2]),1),paso(1.05,.9,d)*paso(t[2]+.002,t[2]+.005,m.Z)); r=mix(r,r*.75,np.exp(-((d-1.02)/.1)**2)*paso(t[2]+.002,t[2]+.005,m.Z))
        return np.clip(r,0,1)
    return f
def camuflaje(m):
    cs=['6d6b38','3f4d26','262e26','8b8248']; x,y,z=m.X*27,m.Y*27,m.Z*34; r=np.tile(hx(cs[1]),(len(x),1))
    for i,(c,t) in enumerate(((cs[0],.10),(cs[2],.14),(cs[3],.34))): n=fbm(x+13*i,y+31*i,z+17*i,2)+.10*ruido(x*3.1+i,y*3.1,z*3.1); r=np.where((n>t)[:,None],hx(c),r)
    return np.clip(r*(1+.07*fbm(m.X*60,m.Y*60,m.Z*60))[:,None],0,1)
def botas(o,c,cs,cl,sue='2a2523',alto=.125,gordo=1):
    o.pon('botas',CB,.0010,lambda m:o.k.bota(m,alto,gordo),c,1500,.6); o.pon('suelas',CB,.0010,lambda m:o.k.suela(m),liso(cs),700,.85); o.pon('cordones',((.035,-.115,.05),(.095,.115,.13)),.0007,lambda m:o.k.cordones(m),liso(cl),900,.8)
def cuero(c,tapa_='',e=50):
    b=liso(c,.12,e)
    def f(m):
        r=b(m); a=abs(m.Y); r=costura(m,m.X-.066+.4*(m.Z-.03),r); r=costura(m,m.Z-.112,r); r=costura(m,(m.X+.012)-.3*(m.Z-.05),r); return r
    return f
def chaleco(o,c,bolsa,fondo=.013,z0=.628,emb=None):
    k=o.k
    def reg(m):
        y=abs(m.Y); z=m.Z; pan=caja2(y,z-(z0+.085),.074-.020*paso(z0+.09,z0+.165,z),.087,.010); cin=caja2(y,z-(z0+.040),.20,.036,.004); tir=caja2(y-.060,z-(z0+.21),.0135,.075,.002); return np.minimum(np.minimum(pan,cin),tir)
    CV=((-.125,-.16,.60),(.150,.16,.885))
    def d(m): return tapa(m,k.tronco(m,0),.0085,reg(m),.004)
    def col(m):
        r=liso(c,.10,70)(m); y=abs(m.Y)
        for z in(z0+.108,z0+.130): r=mix(r,r*.6,np.exp(-((m.Z-z)/.0010)**2)*paso(.070,.066,y))
        for z in(z0+.012,z0+.066): r=mix(r,r*.6,np.exp(-((m.Z-z)/.0010)**2)*paso(.070,.074,y))
        r=mix(r,r*.62,np.exp(-((reg(m)+.0045)/.0009)**2)); return emb(m,r) if emb else r
    o.pon('chaleco',CV,.0012,d,col,2100,.85)
    def mol(m):
        r=1.
        for z in(z0+.119,z0+.141): r=np.minimum(r,np.maximum(caja2(abs(m.Y),m.Z-z,.055,.0068,.001),0-m.X) if z<z0+.13 or not emb else np.maximum(caja2(abs(m.Y),m.Z-z,.055,.0068,.001),m.X))
        for z in(z0+.03,z0+.065,z0+.10,z0+.135): r=np.minimum(r,np.maximum(caja2(abs(m.Y),m.Z-z,.052,.0062,.001),m.X))
        for z in(z0+.022,z0+.056): r=np.minimum(r,caja2(abs(m.Y)-.125,m.Z-z,.043,.0065,.001))
        r=np.minimum(r,np.maximum(caja2(abs(m.Y)-.060,m.Z-(z0+.152),.0165,.007,.001),0)); return tapa(m,k.tronco(m,0),.0108,r,.0012)
    o.pon('cintas',CV,.0011,mol,liso(c,.1,80),1500,.8)
    def pou(m):
        r=1.
        for y in(-.0475,0,.0475):
            P,R=k.frente(y,z0+.044,.0085+fondo*.8); r=np.minimum(r,caja(m,P,(fondo,.0205,.034),.004,R))
        return r
    def sol(m):
        r=1.
        for y in(-.0475,0,.0475):
            P,R=k.frente(y,z0+.066,.0085+fondo*.8); r=np.minimum(r,caja(m,P,(fondo+.0018,.0218,.0145),.0035,R)); P,R=k.frente(y,z0+.050,.0085+fondo*.8); r=np.minimum(r,caja(m,P,(fondo+.0028,.0065,.0095),.0012,R))
        return r
    CQ=((.03,-.085,z0-.0),(.165,.085,z0+.095)); o.pon('bolsas',CQ,.0010,pou,liso(bolsa,.1,70),700,.85); o.pon('solapas',CQ,.0010,sol,liso(bolsa,.1,70),900,.82)
def cuello(o,c,z=.836,alto=.030,r0=.050,r1=.043,ab=.95,cx=.005,g=.0022):
    def d(m):
        t=np.clip((m.Z-z)/alto,0,1); R=r0+(r1-r0)*t; q=np.sqrt((m.X-cx-.004*t)**2+m.Y**2); s=abs(q-R)-g; s=smax(s,franja(m.Z,z-.012,z+alto-.010*np.clip((m.X-cx)/r0,0,1)),.002); s=smax(s,-np.maximum(abs(m.Y)-np.maximum(m.Z-z+.004,0)*ab*.62,cx-m.X),.0015)
        t2=np.clip((z+alto-m.Z)/(alto*.95),0,1); R2=r1+.003+.013*t2; s2=abs(q-R2)-g; hem=z+alto*.12-.014*np.clip((m.X-cx)/r0,0,1)**2; s2=smax(s2,np.maximum(m.Z-(z+alto-.001-.010*np.clip((m.X-cx)/r0,0,1)),hem-m.Z),.002); s2=smax(s2,-np.maximum(abs(m.Y)-.004-np.maximum(m.Z-z+.012,0)*ab*.30,cx-m.X),.0015); return smin(s,s2,.0015)
    o.pon('cuello',((-.075,-.075,z-.03),(.095,.075,z+alto+.01)),.0009,d,c,900,.82)
def bolsillos(o,c,ab=.115,z=.425,fl=1):
    k=o.k
    def reg(m): return caja2(m.X+.004,m.Z-z,.030,.041,.004)
    def d(m): return smax(tapa(m,k.piernas(m,0),.0085,reg(m),.004),.060-abs(m.Y),.003)
    def s(m): return smax(tapa(m,k.piernas(m,0),.0108,caja2(m.X+.004,m.Z-z-.027,.032,.0125,.003),.002),.060-abs(m.Y),.003)
    def s2(m): return np.minimum(s(m),smax(tapa(m,k.piernas(m,0),.0098,caja2(m.X+.004,m.Z-z+.006,.0060,.035,.001),.0012),.060-abs(m.Y),.003))
    C=((-.07,-.15,z-.05),(.07,.15,z+.05)); o.pon('bolsillos',C,.0011,d,c,600,.85); o.pon('solapillas',C,.0010,s2,c,600,.85)
def rodilleras(o,c,facetas=0,z=.305):
    k=o.k; cy=.071
    def d(m):
        y=abs(m.Y)-cy; r=caja2(y,m.Z-z,.029-.004*paso(.0,.04,z-m.Z),.040,.012); a=smax(tapa(m,k.piernas(m,0),.0075,r,.003),-m.X+.012,.002)
        r2=caja2(y,m.Z-z,.022,.031,.008); b=smax(tapa(m,k.piernas(m,0),.0135-(.10*abs(y)+.08*abs(m.Z-z) if facetas else 0),r2,.004),-m.X+.012,.002); return np.minimum(a,b)
    def t(m):
        r=1.
        for q in((z+.022,z-.022) if facetas else(z,)): r=np.minimum(r,tapa(m,k.piernas(m,0),.0035,abs(m.Z-q)-(.0055 if facetas else .009),.001))
        return r
    def p(m):
        r=liso(c,.1,70)(m); y=abs(m.Y)-cy
        if not facetas:
            for a in(-1,1):
                for b in(-1,1): q=np.sqrt((y-a*.0155)**2+(m.Z-z-b*.0235)**2); r=mix(r,r*.45,np.exp(-((q-.0030)/.0007)**2)*(m.X>.02))
        else:
            for u in(abs(y)-.011-.1*(m.Z-z),m.Z-z-.010,m.Z-z+.014): r=mix(r,np.minimum(r*1.5,1),.7*np.exp(-(u/.0007)**2)*(m.X>.02))
        return r
    o.pon('rodilleras',((-.07,-.13,z-.055),(.085,.13,z+.055)),.0010,d,p,1000,.6); o.pon('correas_rod',((-.07,-.13,z-.055),(.085,.13,z+.055)),.0010,t,liso(c,.1,80),700,.85)
def cinturon(o,c,heb,z=.590,g=.0045,al=.0115,inc=0):
    k=o.k
    o.pon('cinturon',((-.13,-.15,z-.03),(.15,.15,z+.03)),.0011,lambda m:tapa(m,smin(k.torso(m,0),k.piernas(m,0),.01),g,abs(m.Z-z+inc*m.X)-al,.0015),liso(c,.12,80),700,.5)
    P,R=k.frente(0,z,g+.0012); P[2]=z-inc*P[0]
    o.pon('hebilla',((P[0]-.012,-.03,P[2]-.025),(P[0]+.012,.03,P[2]+.025)),.0006,lambda m:np.maximum(caja(m,P,(.0028,.0165,.0140),.0015),-caja(m,P,(.01,.0115,.0090),.001)),liso(heb),260,.3,1)
def base(o,p,c,iris,ce,barba=0):
    o.pon('cabeza',CH,.0007,lambda m:cabeza(m,p),piel(c,barba,p),4200,.58); o.pon('ojos',((.040,-.034,.913),(.074,.034,.945)),.0004,lambda m:ojos(m,p),ojo(iris,p),420,.12); o.pon('cejas',((.040,-.036,.925),(.085,.036,.955)),.0005,lambda m:cejas(m,p),liso(ce,.2,200),420,.8)
def pelo_atras(m,p,g=.0065):
    w=p.get('ancho',1); n=.0012; ang=np.arctan2(m.Y,m.Z-.930); s=m.X
    v=.0075*np.exp(-((m.X-.042)/.030)**2)*paso(.955,.985,m.Z)
    b=elip(m,(.010,0,.948),(.062,.0485*w,.050))-g-v
    b=b+n*np.sin(ang*21+2.2*ruido(m.X*28,m.Y*22,m.Z*22)+m.X*26)*(.55+.45*ruido(m.X*40,ang*6,m.Z*30))+.0008*np.sin(ang*75+m.X*60)
    y=abs(m.Y); f=np.interp(m.X,[-.07,-.045,-.016,-.004,.004,.020,.027,.040,.058,.075],[.880,.874,.886,.918,.930,.921,.926,.955,.967,.970]).astype(F); f=f+.012*paso(.018,.036,y)*paso(.045,.060,m.X)
    return smax(b,(f-m.Z)*.75,.004)
def barba(m,p):
    d=cabeza(m,p); y=abs(m.Y); s=np.interp(m.X,[.008,.020,.030,.046,.060,.072,.085],[.928,.918,.899,.887,.8955,.9025,.9025]).astype(F)
    i=np.interp(m.X,[.008,.022,.040,.075],[.905,.886,.872,.860]).astype(F); lab=1-np.sqrt((y/.0150)**2+((m.Z-.8925)/.0062)**2)
    gr=.0011*paso(0,.010,s-m.Z)*paso(0,.008,m.Z-i)+.0003; n=.0004*np.sin(m.Y*900+m.X*700+3*ruido(m.X*60,m.Y*60,m.Z*60))*np.cos(m.Z*160)
    r=np.maximum(np.maximum(m.Z-s,i-m.Z),lab*.007); return smax(d-gr-n,r,.0018)
def tela(c,v=.07): return liso(c,v,45)
def capitan(H):
    o=Obra(H); k=o.k=Cuerpo(); k.TZ=[.535,.565,.60,.66,.72,.78,.82,.850]; k.TRX=[.083,.079,.074,.071,.074,.071,.054,.034]; k.TRY=[.116,.112,.107,.104,.109,.104,.076,.040]; k.plT=.0024
    p=dict(ancho=1.02,quijada=1.08,mentonancho=1.25,nariz=1.12,narizx=.0008,enojo=.0055,ceja=1.18,bigote=.60,bigotelargo=.0185,bigotecae=.009,cuello=1.04,zpomulo=.913,ojo=.80)
    base(o,p,'b0734c','3a2415','17110e'); o.p[0]=o.p[0][:4]+(cicatriz(o.p[0][4]),)+o.p[0][5:]
    o.pon('pelo',((-.09,-.075,.86),(.10,.075,1.03)),.0007,lambda m:pelo_atras(m,p),cabello('2a1f1a','4a3a30'),2300,.55); o.pon('barba',((.0,-.06,.855),(.10,.06,.935)),.0006,lambda m:barba(m,p),cabello('1b1411','33271f'),1300,.8); o.pon('bigote',((.050,-.026,.880),(.095,.026,.912)),.0005,lambda m:bigote(m,p),cabello('1b1411','33271f'),400,.8)
    def ch(m):
        r=camuflaje(m); r=costura(m,abs(m.Y)-.338,r); r=costura(m,np.where(m.X>0,m.Y-.010,1),r); r=costura(m,m.Z-k.TZ[0]-.007,r); return costura(m,np.where(m.Z>.78,abs(m.Y)-.108,1),r)
    o.pon('chaqueta',CT,k.h,lambda m:k.tronco(m),ch,4200,.88); o.pon('pantalon',CP,k.h,lambda m:k.piernas(m),lambda m:costura(m,np.where(abs(m.Y)>.09,m.X-.004,1),camuflaje(m)),3000,.88)
    cuello(o,camuflaje); chaleco(o,'4a4a30','54523a'); bolsillos(o,camuflaje); rodilleras(o,'43452f'); manos(o,'b0734c','2f2a28',.446); botas(o,cuero('5a3a28'),'33251c','7a5844')
    def braz(m):
        r=liso('e3b416',.10,60)(m); u=(m.X-.012); ang=np.arctan2(m.X-.012,m.Z-.79); s=ang*.044; v=m.Y-.150
        for c0 in(.035,-.035): r=np.where((poli((s-c0)*1.0,v,[(x*.0011,y_*.0011) for y_,x in((2,14),(-9,-2),(-1.5,-1),(-4,-14),(8,3),(1,2.5))])<0)[:,None],hx('17181a'),r)
        return costura(m,np.minimum(abs(m.Y-.132),abs(m.Y-.168)),r)
    o.pon('brazalete',((-.06,.12,.72),(.08,.18,.85)),.0008,lambda m:tapa(m,k.mangas(m),.0032,abs(m.Y-.150)-.0205,.001),braz,700,.75); return o
def cicatriz(f):
    def g(m): r=f(m); d=lin((m.Y,m.Z),(.014,.948),(.026,.934),.0); return mix(r,np.minimum(hx('d79a80'),1),.8*np.exp(-(d/.0010)**2)*(m.X>.03))
    return g
def cabello(a,b):
    def f(m): t=.5+.5*np.sin(np.arctan2(m.Y,m.Z-.93)*60+m.X*70+3*ruido(m.X*40,m.Y*40,m.Z*40)); return mix(np.tile(hx(a),(len(t),1)),hx(b),t*.75)
    return f
def serpiente(u,v,s,w=.0016):
    P=[(-.55,-.75),(.35,-.80),(.62,-.52),(.30,-.28),(-.35,-.22),(-.58,.05),(-.25,.30),(.22,.36),(.36,.60),(.10,.78)]; Q=[]
    for i in range(len(P)-1):
        a,b,c,d=[np.array(P[min(max(j,0),len(P)-1)]) for j in(i-1,i,i+1,i+2)]
        for t in(0,.34,.67): Q.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    Q.append(np.array(P[-1])); r=1e9*np.ones(np.shape(u))
    for i in range(len(Q)-1): r=np.minimum(r,lin((u/s,v/s),Q[i],Q[i+1],0)*s-w*(.55+.6*min(i/8,1)))
    e=np.array([-.12,.74]); return np.minimum(r,(np.sqrt(((u/s-e[0])/.30)**2+((v/s-e[1])/.17)**2)-1)*s*.17)
def ondas(m,p,g=.006):
    w=p.get('ancho',1); y=abs(m.Y); b=elip(m,(.010,0,.948),(.062,.0485*w,.050))-g+.0009*np.sin(m.Z*520+2.5*ruido(m.X*45,m.Y*45,m.Z*30)*3)
    f=np.interp(m.X,[-.07,-.045,-.016,-.004,.004,.020,.030],[.872,.872,.884,.914,.926,.908,.930]).astype(F); return smax(smax(b,(f-m.Z)*.8,.004),m.X-.032,.003)
def comandante(H):
    o=Obra(H); k=o.k=Cuerpo(); k.TZ=[.578,.585,.60,.66,.72,.78,.82,.850]; k.TCX=[.004,.006,.012,.012,.005,.001,.003,.006]; k.TRX=[.096,.099,.105,.105,.093,.080,.061,.040]; k.TRY=[.130,.133,.140,.141,.131,.116,.085,.048]
    k.SRX=[.056,.052,.048,.043,.039,.032]; k.SRZ=[.054,.051,.047,.042,.038,.029]; k.LRX=[.041,.049,.054,.062,.074,.088,.095,.092]; k.LRY=[.037,.043,.046,.051,.059,.066,.071,.071]; k.plP=.0038
    p=dict(ancho=1.08,quijada=1.22,menton=-.003,papada=1.15,nariz=1.35,narizroja=1.9,ojo=.68,ceja=1.0,enojo=.002,bigote=1.25,bigotelargo=.0235,bigotecae=.012,cuello=1.22,gesto=-.003)
    base(o,p,'b9845f','32251b','4a4744'); gr=cabello('5c5b5a','a3a19d')
    o.pon('pelo',((-.09,-.08,.86),(.06,.08,.975)),.0007,lambda m:ondas(m,p),gr,1300,.7); o.pon('bigote',((.045,-.031,.872),(.100,.031,.912)),.0005,lambda m:bigote(m,p),cabello('4b4947','8f8c88'),500,.8)
    R=rot(0,-6,0)
    def gorra(m):
        x,y,z=loc(m,(.008,0,.972),R); q=np.sqrt((x/.0725)**2+(y/.0610)**2); band=np.maximum((q-1)*.061,abs(z-.002)-.0115)
        q2=np.sqrt(((x-.004)/.085)**2+(y/.074)**2); pl=elip(type('E',(),dict(X=x,Y=y,Z=z))(),(.004,0,.025),(.085,.074,.0165)); pl=smin(pl,np.maximum((q-1.0-6.0*np.clip(z-.012,0,1))*.061,franja(z,.008,.025)),.004); return smin(band,pl,.003)
    def visera(m):
        x,y,z=loc(m,(.008,0,.972),R); q=np.sqrt((x/.0735)**2+(y/.0615)**2); q2=np.sqrt(((x-.028)/.076)**2+(y/.063)**2); zz=z+.0105+.30*np.maximum(x-.045,0)+ -2.2*y*y*0
        return smax(np.maximum((q2-1)*.063,-(q-.985)*.061),np.maximum(abs(zz+.10*0)-.0017,.018-x),.001)
    def cg(m):
        r=liso('3c3b41',.07,60)(m); x,y,z=loc(m,(.008,0,.972),R); r=np.where((z<.0125)[:,None],hx('26262b')*(1+.1*fbm(m.X*70,m.Y*70,m.Z*70))[:,None],r); r=mix(r,r*.55,np.exp(-((z-.0250)/.0010)**2)); return r
    o.pon('gorra',((-.095,-.09,.94),(.115,.09,1.03)),.0009,gorra,cg,1300,.8); o.pon('visera',((.02,-.07,.93),(.125,.07,.985)),.0007,visera,liso('1d1d21'),500,.35)
    ro=tela('77706f')
    def cam(m):
        r=ro(m); r=costura(m,abs(m.Y)-.340,r); r=costura(m,np.where(m.X>0,m.Y-.009,1),r); return costura(m,np.where(m.Z>.78,abs(m.Y)-.110,1),r)
    def pan(m): r=ro(m); r=costura(m,np.where(abs(m.Y)>.09,m.X-.004,1),r); r=costura(m,np.where(m.X>.02,abs(m.Y)-.062,1),r,k=.8); return costura(m,m.Z-.36,r,k=.8)
    o.pon('camisa',CT if 0 else ((-.12,-.37,.52),(.14,.37,.885)),k.h,lambda m:k.tronco(m),cam,4000,.85); o.pon('pantalon',((-.12,-.16,.09),(.12,.16,.62)),k.h,lambda m:k.piernas(m),pan,2800,.88)
    cuello(o,ro,z=.838,alto=.030,r0=.058,r1=.050,cx=.008)
    def emb(m,r):
        u,v=m.Y-.036,m.Z-.778; a=max(1e-9,.0175); hexa=np.maximum(abs(u)*.866+abs(v)*.5,abs(v))-.0150; ok=m.X>0; r=np.where(((abs(hexa)<.0010)&ok)[:,None],hx('d3a13a'),r); return np.where(((serpiente(u,v,.0125,.0014)<0)&ok)[:,None],hx('d9aa45'),r)
    chaleco(o,'2f2f34','35353b',.011,emb=emb); bolsillos(o,ro); cinturon(o,'1b1b1e','d0a13c',z=.588); manos(o,'b9845f'); botas(o,cuero('252529'),'17171a','3a3a40')
    o.pon('banda',((-.07,.12,.71),(.09,.18,.86)),.0008,lambda m:tapa(m,k.mangas(m),.0030,abs(m.Y-.150)-.0195,.001),liso('6b1a2c',.1,60),700,.8)
    def cad(m):
        d=1.; n=22
        for i in range(n):
            t=(i+.5)/n*2-1; y=.043*math.sin(t*1.55); z=.834-.030*math.cos(t*1.55)+.0; P,R_=k.frente(y,z,0); x=max(P[0],.0)+.0062+.012*0; tz=math.degrees(math.atan2(.030*math.sin(t*1.55),.043*math.cos(t*1.55)+1e-6))
            d=np.minimum(d,toro(m,(x,y,z),R_@rot(0,90,0)@rot(0,0,0)@rot(0,0,90-tz if 0 else 90+tz)@rot(0,35*(1 if i%2 else -1),0),.0036,.0013,1.0))
        return d
    o.pon('cadena',((-.01,-.06,.78),(.10,.06,.86)),.0006,cad,liso('dba63a',.08,200),1000,.28,1)
    hh=np.array(H['mixamorig:LeftHand'])
    def rel(m): b=mano(m,H,1); q=smax(b-.0032,abs(m.Y-.370)-.0052-.0004*np.sin(m.X*900),.001); return smin(q,cil(m,(hh[0]+.001,.370,.8075),np.eye(3),.0098,.0030),.001)
    def crel(m): r=liso('d6a540',.08,150)(m); q=np.sqrt((m.X-hh[0]-.001)**2+(m.Y-.370)**2); return np.where(((q<.0076)&(m.Z>.808))[:,None],hx('efe6cf'),r)
    o.pon('reloj',((-.03,.35,.76),(.06,.39,.82)),.0005,rel,crel,500,.28,1)
    def an(m):
        r=1.
        for f in('Ring','Index'):
            a,b=[np.array(H[f'mixamorig:LeftHand{f}{i}']) for i in(1,2)]; c=a*.35+b*.65; r=np.minimum(r,np.maximum(np.sqrt((m.X-c[0])**2+(m.Z-c[2])**2)-.0100,abs(m.Y-c[1])-.0024)); r=np.minimum(r,elip(m,(c[0],c[1],c[2]+.0098),(.0045,.004,.0025)))
        return r
    o.pon('anillos',((-.03,.42,.76),(.06,.48,.81)),.0005,an,liso('d6a540'),240,.28,1)
    P,R_=k.frente(.066,.822,.020); P=np.array((.062,.070,.823))
    def radio(m): d=caja(m,P,(.0085,.0120,.0215),.003); d=np.minimum(d,cono(m,P+(0,-.006,.02),P+(0,-.006,.060),.0024,.0019)); return np.minimum(d,cil(m,P+(0,.006,.0235),np.eye(3),.003,.003))
    def cr(m): r=liso('202024',.1,90)(m); f=(m.X>P[0]+.007); return mix(r,r*.4,f*(m.Z<P[2]+.006)*(np.sin((m.Z-P[2])*1500)>.1)*(abs(m.Y-P[1])<.008))
    o.pon('radio',((.045,.05,.795),(.08,.09,.888)),.0006,radio,cr,600,.55); return o
def cuervo(H):
    o=Obra(H); k=o.k=Cuerpo(); k.LZ=[.105,.14,.20,.31,.40,.48,.55,.625]; k.TZ=[.592,.602,.625,.66,.72,.78,.82,.850]; k.TRX=[.078,.079,.071,.071,.075,.071,.056,.038]; k.TRY=[.107,.108,.101,.103,.108,.104,.078,.046]; k.plT=.0028
    az=tela('2f3b5c',.13)
    def mas(m):
        y=abs(m.Y); E=type('E',(),{}); e=E(); e.X,e.Y,e.Z,e.s=m.X,y,m.Z,m.s
        d=elip(m,(.012,0,.935),(.062,.047,.056)); d=smin(d,elip(m,(.034,0,.905),(.040,.036,.038)),.015)
        pico=smin(cono(m,(.046,0,.930),(.088,0,.900),.0275,.0125),cono(m,(.088,0,.899),(.1080,0,.8755),.0115,.0022),.006); d=smin(d,pico,.014)
        d=smin(d,cono(m,(.0675,0,.966),(.0985,0,.899),.0030,.0024),.009)
        d=smin(d,cono(e,(.0755,.010,.938),(.0545,.0375,.952),.0042,.0026),.007)
        d=smax(d,-elip(e,(.0745,.0215,.9345),(.0105,.0158,.0085),rot(-24,0,-24)),.003)
        for i in range(3): d=smax(d,-elip(e,(.082+.006*i,.0135-.0018*i,.903-.0055*i),(.0055,.006,.0016),rot(0,30,0)),.001)
        d=smin(d,cono(e,(.045,.030,.892),(.054,.046,.886),.0125,.0125),.005); return smin(d,cono(m,(.004,0,.83),(.006,0,.89),.036,.036),.01)
    ex=np.array((.55,.83,-.10)); ex=ex/np.linalg.norm(ex); up=np.cross(ex,(0,0,1)); up/=np.linalg.norm(up); ub=np.cross(ex,up)
    def bote(m,a0,a1,rad,hu=0):
        y=abs(m.Y); c=np.array((.052,.043,.887)); q=[m.X-c[0],y-c[1],m.Z-c[2]]; h=sum(v*w for v,w in zip(q,ex)); r=np.sqrt(np.maximum(sum(v*v for v in q)-h*h,0)); d=np.maximum(r-rad,franja(h,a0,a1)); return np.maximum(d,hu-r) if hu else d
    def cmas(m):
        r=liso('26272b',.12,80)(m); y=abs(m.Y); r=mix(r,np.minimum(r*1.7,1),.5*np.exp(-(m.Y/.0016)**2)*(m.X>.066)); return r
    o.pon('mascara',((-.06,-.07,.82),(.118,.07,.995)),.0007,mas,cmas,3600,.42)
    def len_(m):
        e=type('E',(),{})(); e.X,e.Y,e.Z,e.s=m.X,abs(m.Y),m.Z,m.s; return elip(e,(.0668,.0215,.9345),(.0078,.0150,.0078),rot(-24,0,-24))
    o.pon('lentes',((.05,-.045,.915),(.085,.045,.955)),.0005,len_,lambda m:mix(np.tile(hx('0a7d9e'),(len(m.X),1)),hx('2fc6dd'),paso(.928,.943,m.Z)),400,.15,0,.3)
    o.pon('filtros',((.035,-.075,.86),(.085,.075,.915)),.0006,lambda m:np.minimum(bote(m,0,.0125,.0135),bote(m,.010,.0150,.0085)),lambda m:mix(liso('2b2c31',.1,90)(m),hx('111216'),(np.sin(m.Z*2600)>.4)*(bote(m,.0120,.0170,.0085)<.0006)*.8),700,.5)
    o.pon('aros',((.035,-.075,.86),(.085,.075,.915)),.0006,lambda m:bote(m,.0060,.0136,.0148,.0100),liso('e3b416',.08,90),500,.5)
    def cap(m,g):
        d=elip(m,(-.006,0,.938),(.080-g,.067-g,.074-g)); d=smin(d,cono(m,(-.004,0,.975),(.018,0,1.012),.034-g,.012-g),.030); d=smin(d,cono(m,(-.012,0,.845),(-.008,0,.90),.066-g,.060-g),.03); return d
    def capu(m):
        s=smax(cap(m,0),-cap(m,.0045),.0015); y=abs(m.Y); hz=m.Z-.925; ab=np.sqrt((y/np.interp(m.Z,[.855,.88,.915,.95,.985,1.002],[.028,.041,.0465,.042,.021,.004]).astype(F))**2)-1
        co=np.maximum(ab*.030,np.maximum(m.Z-.994,.857-m.Z)); s=smax(s,-np.maximum(co,.018-m.X+.10*(m.Z-.92)),.003); s=smax(s,m.X-.072-.20*(m.Z-.93)+ -.0,.004); s=smax(s,.832-m.Z,.004); return s+.0014*(1-2*abs(ruido(m.X*16,m.Y*24,m.Z*30)))
    def ccap(m):
        r=az(m); r=costura(m,m.Y,r); r=costura(m,abs(m.Y)-.036-.0*(m.Z),r,k=.72); return r
    o.pon('capucha',((-.10,-.08,.82),(.095,.08,1.04)),.0009,capu,ccap,3000,.85)
    zp=lambda m:(m.Y-(.030-(.80-m.Z)*.21))
    def ja(m):
        r=az(m); a=abs(m.Y); r=costura(m,a-.335,r); r=costura(m,m.Z-.618,r); r=costura(m,np.where(m.Z>.80,1,np.where(a<.12,a-.095+.25*(m.Z-.7)*0,1)),r,k=.8); q=(a>.050)&(a<.200)&(m.Z>.795); return np.where((q&(abs(m.X-.036-.006*np.sin(a*38))<.0030))[:,None],hx('e3b416'),r)
    o.pon('chaqueta',CT,k.h,lambda m:smax(smin(k.tronco(m),cono(m,(-.004,0,.80),(.002,0,.862),.062,.050),.02),m.Z-.862,.004),ja,4000,.72)
    def cie(m): return np.maximum(tapa(m,k.torso(m),.0028+.0008*np.sign(np.sin(m.Z*1500)),abs(zp(m))-.0036,.0008),np.maximum(-m.X,np.maximum(.597-m.Z,m.Z-.835)))
    o.pon('cierre',((.02,-.05,.57),(.10,.06,.85)),.0007,cie,lambda m:mix(liso('9a9c9f',.1,100)(m),hx('2a2c33'),(np.sin(m.Z*1500)<-.2)*.7),700,.4,.6)
    def cor(m):
        r=1.; y,z=m.Y,m.Z
        for s in(1,-1): r=np.minimum(r,lin((y*s,z),(-.115,.640),(.075,.875),.0105))
        return np.maximum(np.maximum(r,.632-m.Z),np.where(abs(y)>.098,abs(z-.645)-.0105,-1.))
    CV=((-.11,-.15,.61),(.12,.15,.885)); gc=liso('2a2b2f',.12,90)
    o.pon('arnes',CV,.0010,lambda m:tapa(m,k.torso(m,0),.0085,cor(m),.0015),lambda m:mix(gc(m),gc(m)*.55,np.exp(-((cor(m)+.0024)/.0007)**2)),2000,.75)
    def heb(m):
        r=1.
        for s in(1,-1):
            for f in(1,-1):
                y,z=-.073*s,.692; b=np.maximum(np.maximum(np.hypot(m.Y-y,m.Z-z)-.0155,abs((m.Y-y)*(.628*s)+(m.Z-z)*.777)-.0085),abs((m.Y-y)*.777-(m.Z-z)*.628*s)-.0135); r=np.minimum(r,np.maximum(np.maximum(b,-b-.0036),-f*m.X))
        return tapa(m,k.torso(m,0),.0118,r,.0008)
    o.pon('hebillas',CV,.0009,heb,liso('8d9095',.1,90),700,.35,.8)
    P,R=k.frente(0,.782,.0068); Rz=R@rot(0,90,0)
    o.pon('disco',((P[0]-.012,-.025,.755),(P[0]+.02,.025,.81)),.0006,lambda m:cil(m,P,Rz,.0165,.0065,.002),liso('33353b',.1,90),260,.4,.5); o.pon('luz',((P[0]-.012,-.025,.755),(P[0]+.02,.025,.81)),.0005,lambda m:elip(m,P+(.0055,0,0),(.0042,.0088,.0088)),liso('2cc4de',.0),160,.2,0,.4)
    ga=tela('2c2d33',.12)
    def pa(m):
        r=ga(m); r=costura(m,np.where(m.X>.0,abs(m.Y)-.075-.12*(m.Z-.45),1),r,k=.75); q=(m.Z>.172)&(m.Z<.194); return np.where(q[:,None],hx('9b9ea2')*(1+.08*fbm(m.X*90,m.Y*90,m.Z*90))[:,None],r)
    o.pon('pantalon',CP,k.h,lambda m:k.piernas(m),pa,3000,.85); rodilleras(o,'33353b',1); manos(o,'8a5f45','1d1e22'); botas(o,cuero('26272b'),'18191c','e3b416'); return o
def compa(H):
    o=Obra(H); k=o.k=Cuerpo(); k.TZ=[.50,.56,.60,.66,.72,.78,.82,.846]; k.TRX=[.062,.062,.060,.063,.069,.067,.052,.034]; k.TRY=[.094,.094,.092,.096,.102,.099,.074,.040]
    k.LRX=[.043,.056,.062,.064,.067,.069,.068,.063]; k.LRY=[.039,.050,.053,.054,.055,.056,.054,.049]; k.arrugabajo=.0065; k.plP=.0050
    p=dict(ancho=.90,quijada=.86,menton=.002,mentonancho=.72,nariz=.88,narizlarga=.003,narizx=.0014,ceja=1.15,enojo=.003,ojo=.95,bigote=.34,bigotelargo=.0165,bigotecae=.006,cuello=.88,labio=1.1,zpomulo=.910)
    base(o,p,'bd8258','3a2415','15100e'); ne=cabello('14100f','2b2320')
    o.pon('bigote',((.050,-.024,.880),(.095,.024,.912)),.0005,lambda m:bigote(m,p),ne,300,.8)
    def deg(m):
        w=.90; y=abs(m.Y); b=elip(m,(.010,0,.948),(.062,.0485*w,.050))-.0026-.0003*np.sin(m.Z*2200+m.X*1500); f=np.interp(m.X,[-.07,-.045,-.016,-.004,.004,.018,.030],[.880,.880,.892,.918,.930,.916,.940]).astype(F); return smax(smax(b,(f-m.Z)*.8,.003),m.X-.031,.002)
    o.pon('pelo',((-.07,-.06,.87),(.05,.06,.985)),.0007,deg,ne,900,.85)
    pl=lambda m:m.Z-(.932+.30*(m.X+.045))
    def ban(m):
        b=elip(m,(.010,0,.948),(.0635,.0455,.0515)); d=smax(b-.0055,-pl(m),.002); d=d+.0013*(1-2*abs(ruido(m.X*16+3,m.Y*14,m.Z*46+m.X*18)))*paso(.0,.01,pl(m)); d=smin(d,elip(m,(-.0585,0,.926),(.0085,.0105,.0085)),.004)
        for s,l in((1,.036),(-1,.031)): d=smin(d,elip(m,(-.0645,s*.0145,.926-l*.55),(.0035,.0088,l*.62),rot(s*24,-8,s*-14)),.003)
        return d
    def cban(m):
        r=liso('c98a1c',.10,50)(m); th=np.arctan2(m.Y,m.X-.01); h=(m.Z-.93-.3*(m.X+.045))/.0125; i=np.floor(h); n=np.clip(np.round(26-3.2*np.clip(i,0,6)),6,26); u=(th/(2*np.pi)*n+.5*(i%2))%1-.5; q=np.sqrt((u*2*np.pi/n*.055)**2+((h-i-.5)*.0125)**2)
        r=np.where((abs(q-.0021)<.0008)[:,None],hx('f3e6c4'),r); return mix(r,r*.7,np.exp(-((pl(m)-.0035)/.0008)**2))
    o.pon('bandana',((-.085,-.065,.875),(.085,.065,1.015)),.0007,ban,cban,1900,.85)
    def bra(m):
        a=abs(m.Y); e=type('E',(),{})(); e.X,e.Y,e.Z,e.s=m.X,a,m.Z,m.s; H_=[.10,.16,.237,.27,.31,.352,.375]; return smax(secc(e,'y',H_,[.012,.012,.012,.013,.014,.015,.016],[.790,.789,.787,.787,.787,.787,.786],[.030,.030,.027,.029,.026,.0205,.0205],[.030,.030,.026,.028,.024,.0175,.0160],2.05),np.maximum(.11-a,a-.368),.003)
    o.pon('brazos',((-.03,-.38,.74),(.06,.38,.835)),.0010,bra,piel('bd8258',0,{'narizroja':0}),1500,.58); manos(o,'bd8258')
    def ree(m):
        b=bra(m); q=smax(b-.0028,abs(m.Y-.352)-.0062,.001); return smin(q,caja(m,(.015,.352,.8085),(.0098,.0088,.0040),.002),.001)
    o.pon('reloj',((-.015,.335,.755),(.05,.37,.82)),.0005,ree,lambda m:mix(liso('17181b')(m),hx('3b4149'),(m.Z>.8110)*(abs(m.Y-.352)<.0066)*(abs(m.X-.015)<.0076)),420,.4)
    o.pon('playera',((-.08,-.12,.55),(.09,.12,.86)),k.h,lambda m:smax(k.torso(m),-np.maximum(np.sqrt((m.X-.012)**2+m.Y**2)-.041,.838-m.Z),.003),liso('17171a',.12,60),1200,.88)
    L=type('L',(Cuerpo,),{})(); L.TZ=[.475,.56,.62,.68,.74,.79,.825,.852]; L.TCX=[-.004]*5+[-.002,.002,.006]; L.TRX=[.089,.086,.083,.083,.084,.080,.064,.046]; L.TRY=[.126,.124,.122,.121,.121,.114,.088,.056]; L.plT=.0036; L.plM=.0040; L.puno=.228; L.SY=[.06,.11,.16,.20,.232]; L.SRX=[.054,.052,.051,.051,.052]; L.SRZ=[.054,.056,.057,.058,.060]; L.SCZ=[.786,.783,.779,.776,.774]
    def mg(m,pl=1):
        a=abs(m.Y); e=type('E',(),{})(); e.X,e.Y,e.Z,e.s=m.X,a,m.Z,m.s; d=secc(e,'y',L.SY,[.010,.012,.012,.012,.012],L.SCZ,L.SRX,L.SRZ,2.2); d=smax(d,.045-a,.02); return d+.0040*(1-2.2*abs(ruido(m.X*15+4,m.Y*34+m.Z*26,m.Z*15+m.X*8)))*paso(.232,.21,a) if pl else d
    def cu(m): return smin(L.torso(m),mg(m),.026)
    def cam(m):
        b=cu(m); a=abs(m.Y); g=np.interp(m.Z,[.49,.70,.80,.84,.87],[.036,.031,.027,.034,.046]).astype(F); d=smax(b,-(b+.0038),.001); d=smax(d,a-.228,.0015); d=smax(d,.487+.05*(m.X)-m.Z,.0015); d=smax(d,-np.maximum(a-g,-m.X+.0),.0018); return smax(d,-np.maximum(np.sqrt((m.X-.004)**2+m.Y**2)-.047,.832-m.Z),.002)
    def ray(m):
        a=abs(m.Y); th=np.arctan2(m.Y/.122,(m.X+.004)/.085); s1=np.floor((th/(2*np.pi)*18+.5))%2; s2=np.floor((np.arctan2(m.X-.012,m.Z-.778)/(2*np.pi))*8+.5)%2; s=np.where(a>.122+.10*(m.Z-.78),s2,s1); return np.where((s>.5)[:,None],hx('d9c6a0'),hx('701e30'))*(1+.07*fbm(m.X*50,m.Y*50,m.Z*50))[:,None]
    def cray(m): r=ray(m); r=costura(m,abs(m.Y)-.219,r); r=costura(m,m.Z-.498,r); return costura(m,np.where(m.X>0,abs(m.Y)-np.interp(m.Z,[.49,.70,.80,.84,.87],[.043,.038,.034,.041,.053]),1),r)
    o.pon('camisa',((-.115,-.24,.47),(.115,.24,.885)),.0011,cam,cray,5200,.85)
    cuello(o,lambda m:liso('701e30',.08,60)(m),z=.836,alto=.030,r0=.054,r1=.045,ab=1.5)
    def bot(m):
        r=1.
        for i in range(5): z=.80-.063*i; y=float(np.interp(z,[.49,.70,.80],[.0405,.0355,.0315])); x=float(np.interp(z,[.49,.56,.62,.74,.79],[.081,.079,.077,.077,.074])); r=np.minimum(r,elip(m,(x,y,z),(.0026,.0035,.0035)))
        return r
    P=np.array((.0700,0,.772))
    def cad(m):
        d=1.
        for s in(1,-1):
            A=[(.030,.043,.848),(.052,.030,.822),(.066,.013,.798),(.0705,.002,.784)]
            for a,b in zip(A,A[1:]): d=np.minimum(d,cono(m,(a[0],s*a[1],a[2]),(b[0],s*b[1],b[2]),.0011+.0003,.0011+.0003))
        return np.minimum(d,np.maximum(serpiente(m.Y,m.Z-P[2]+.002,.0115,.0014),abs(m.X-P[0]-.0010)-.0020))
    o.pon('cadena',((.02,-.05,.75),(.08,.05,.86)),.0005,cad,liso('dba63a',.08,200),900,.28,1)
    kh=tela('ab8a58',.08); o.pon('pantalon',CP,k.h,lambda m:k.piernas(m),lambda m:costura(m,np.where(abs(m.Y)>.09,m.X-.004,1),kh(m)),3200,.88); bolsillos(o,kh,z=.395); cinturon(o,'1a1a1c','a9a595',z=.578,g=.0035)
    def ten(m):
        a=abs(m.Y); r=np.tile(hx('dccfb4'),(len(a),1)); g=hx('74202f'); r=np.where(((m.X>.092)&(m.Z<.036))[:,None],g,r); r=np.where((m.X<-.004+.35*np.maximum(m.Z-.05,0))[:,None],g,r); r=np.where((m.Z>.108)[:,None],g,r); q=(m.Z-.018-(.052)*np.exp(-((m.X-.055)/.03)**2)); r=np.where(((abs(q)<.0055)&(m.X<.092)&(m.X>.0))[:,None],g,r); return r*(1+.06*fbm(m.X*60,m.Y*60,m.Z*60))[:,None]
    o.pon('tenis',CB,.0010,lambda m:o.k.bota(m,.122,1.03),ten,1500,.6); o.pon('suelas',CB,.0010,lambda m:np.maximum(o.k.suela(m,.021,0)-.0012,-m.Z),lambda m:np.where((m.Z<.006)[:,None],hx('74202f'),hx('e2d8c2'))*(1+.05*fbm(m.X*60,m.Y*60,m.Z*60))[:,None],700,.75); o.pon('cordones',((.035,-.115,.05),(.095,.115,.13)),.0007,lambda m:o.k.cordones(m,.062,.112,4,.0024),liso('e6dcc6'),800,.85); return o
