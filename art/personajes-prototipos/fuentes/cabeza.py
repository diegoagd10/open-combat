from sdf import *
def cabeza(m,p):
    g=lambda k,d:p.get(k,d); w=g('ancho',1); j=g('quijada',1); S=(-1,1)
    aY=abs(m.Y)
    class E: pass
    s=E(); s.X,s.Y,s.Z,s.s=m.X,aY,m.Z,m.s
    zo=g('zojo',.929); yo=g('yojo',.0185); zn=g('znariz',.908); zb=g('zboca',.892)
    d=elip(m,(.010,0,.948),(.062,.0485*w,.050))
    d=smin(d,elip(m,(.034,0,.912),(.038,.040*w*j,.042)),.02)
    d=smin(d,elip(s,(.030,.030*w*j,.891),(.026,.012,.014)),.014)
    d=smin(d,elip(m,(.056+g('menton',0),0,.876),(.014,.017*j*g('mentonancho',1),.0105)),.014)
    d=smin(d,elip(s,(.052,.027*w,g('zpomulo',.914)),(.014,.013,.010)),.012)
    if g('papada',0): d=smin(d,elip(m,(.034,0,.868),(.034,.040*w,.016*g('papada',0))),.014); d=smin(d,elip(s,(.044,.030*w,.892),(.018,.015,.016)),.012)
    d=smin(d,cono(s,(.0665,.004,zo+.0125),(.053,.034*w,zo+.0125),.0058,.005),.009)
    d=smax(d,-elip(s,(.079,yo,zo-.0005),(.0135,.0135,.0085)),.007)
    na=g('nariz',1); nl=g('narizlarga',0); nx=g('narizx',0)
    d=smin(d,cono(m,(.066,0,zo+.006),(.0805+nl,nx,zn+.002),.0045,.0062*na),.007)
    d=smin(d,elip(m,(.0815+nl,nx,zn),(.0075*na,.0072*na,.0062)),.004)
    d=smin(d,elip(s,(.0735+nl*.6,.0085*na,zn-.001),(.0068,.0052,.0048)),.004)
    d=smax(d,-elip(s,(.079+nl,.0050*na,zn-.0062),(.0035,.0026,.0028)),.002)
    d=smin(d,elip(m,(.063,0,zb+.001),(.0135,.0165,.0125)),.009)
    lb=g('labio',1); bw=g('boca',.0165); c=.0045
    ry=np.clip(aY/bw,0,1); curva=g('gesto',-.0012)*ry**2; xb=.0765-.011*ry**2; f=np.sqrt(np.maximum(1-ry**2,0))
    ls=np.sqrt((m.X-xb)**2+(m.Z-(zb+.0024+curva))**2)-(.0008+.0026*lb*f); li=np.sqrt((m.X-xb+.0006)**2+(m.Z-(zb-.0030+curva))**2)-(.0008+.0031*lb*f)
    cap=(aY-bw)
    d=smin(d,np.maximum(ls,cap),.0032); d=smin(d,np.maximum(li,cap),.0032)
    d=smax(d,-np.maximum(np.sqrt(((m.X-xb-.003)/2.6)**2+(m.Z-(zb-.0002+curva))**2)-.0008,cap-.001),.0012)
    r=.0120; e=(.0585,yo,zo); D=np.sqrt((s.X-e[0])**2+(s.Y-e[1])**2+(s.Z-e[2])**2)
    ap=g('ojo',1); u=(s.Y-yo)/.0112; inc=.0010*(s.Y-yo)/.0112
    arr=zo+inc+.0044*ap*np.sqrt(np.maximum(1-u**2,0)); aba=zo+inc-.0036*ap*np.sqrt(np.maximum(1-u**2,0))
    ab=np.maximum(np.maximum(s.Z-arr,aba-s.Z),abs(s.Y-yo)-.0112)
    pa=np.maximum(D-(r+.0017),-s.X+.056); d=smin(d,pa,.004); d=smax(d,-np.maximum(ab,-(s.X-.058)),.0008)
    R=rot(0,8,14); o=(.006,.0462*w,.920)
    x,y,z=loc(s,o,R); q=np.sqrt((x/.0115)**2+(z/.0165)**2)
    ore=np.maximum((q-1)*.0125,abs(y-.0025-.05*np.maximum(-x,0))-.0032); bo=np.sqrt(((q-.86)*.0120)**2+(y-.0050-.06*np.maximum(-x,0))**2)-.0019
    hu=elip(s,(.009,.0535*w,.9195),(.0052,.0045,.0085))
    d=smin(d,smin(smax(ore,-hu,.002),bo,.002),.0035)
    d=smin(d,cono(m,(.0+g('cuellox',0),0,.835),(.006,0,.895),.0375*g('cuello',1),.034*g('cuello',1)),.012)
    return d
def ojos(m,p):
    yo=p.get('yojo',.0185); zo=p.get('zojo',.929); return np.sqrt((m.X-.0585)**2+(abs(m.Y)-yo)**2+(m.Z-zo)**2)-.0120
def cejas(m,p):
    zo=p.get('zojo',.929); g=p.get('ceja',1); y=abs(m.Y); t=np.clip((y-.006)/.024,0,1)
    zc=zo+.0112+p.get('enojo',.0045)*(t-.25)-.007*np.maximum(t-.62,0); xc=.0725-.0115*t**2
    return np.maximum(np.sqrt(((m.X-xc)/1.0)**2+(m.Z-zc)**2)-(.0036-.0018*t)*g,np.maximum(.0045-y,y-.0315))+.00035*np.sin(1900*m.Z+900*y)
def bigote(m,p):
    zb=p.get('zboca',.892); a=p.get('bigote',1); L=p.get('bigotelargo',.019); y=abs(m.Y); t=np.clip(y/L,0,1)
    zc=zb+.0085-p.get('bigotecae',.007)*t**2; xc=.0785-.0125*t**2
    return np.maximum(np.sqrt(((m.X-xc))**2+((m.Z-zc)/1.25)**2)-(.0050*a*(1-.55*t**2)),y-L)+.0004*np.sin(1500*y+500*m.Z)
def mano(m,H,sg,g=1):
    P=lambda n:np.array(H['mixamorig:'+('Left' if sg>0 else 'Right')+n]); h=P('Hand'); d=None
    c=(P('HandIndex1')+P('HandPinky1')+P('HandMiddle1'))/3
    d=caja(m,(h*.42+c*.58)+np.array((-.001,0,0)),(.026*g,.033,.0088*g),.0085)
    d=smin(d,cono(m,h-np.array((0,.02*sg,0)),h+np.array((0,.018*sg,0)),.0185*g,.0175*g,(1.15,1,.82)),.014)
    for f,r in(('Index',.0083),('Middle',.0086),('Ring',.0082),('Pinky',.0071)):
        q=[P(f'Hand{f}{i}') for i in(1,2,3,4)]; b=q[0]-(q[1]-q[0])*.9; x=cono(m,b,q[0],r*g,r*1.05*g)
        for i in range(3): x=smin(x,cono(m,q[i],q[i+1]-(q[i+1]-q[i])*(.35 if i==2 else 0),r*(1.0-.07*i)*g,r*(.94-.07*i)*g),.0015)
        d=smin(d,x,.0035)
    q=[P(f'HandThumb{i}') for i in(1,2,3,4)]; b=h+np.array((.006,.012*sg,-.002)); x=cono(m,b,q[1],.0135*g,.0115*g)
    x=smin(x,cono(m,q[1],q[2],.0108*g,.0098*g),.004); x=smin(x,cono(m,q[2],q[3]-(q[3]-q[2])*.4,.0098*g,.0084*g),.002)
    return smin(d,x,.009)
