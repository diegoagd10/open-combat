import bpy,numpy as np,openvdb as vdb,math
F=np.float32
class Malla:
    def __init__(k,lo,hi,h):
        k.lo=np.array(lo,float); k.h=h; k.n=np.ceil((np.array(hi)-k.lo)/h).astype(int)+1
        ax=[(k.lo[i]+np.arange(k.n[i])*h).astype(F) for i in range(3)]
        k.X=ax[0][:,None,None]; k.Y=ax[1][None,:,None]; k.Z=ax[2][None,None,:]; k.s=tuple(k.n)
    def saca(k,d):
        d=np.broadcast_to(d,k.s).astype(F); b=3*k.h; d=np.clip(d,-b,b).copy()
        for i in range(3):
            q=[slice(None)]*3
            for e in(0,-1): q[i]=e; d[tuple(q)]=b
        g=vdb.FloatGrid(b); g.copyFromArray(d); g.transform=vdb.createLinearTransform(k.h); p,t,q=g.convertToPolygons(isovalue=0.0)
        q=q.astype(int); return p.astype(float)+k.lo,np.concatenate([q,np.c_[t.astype(int),t[:,:1].astype(int)]]) if len(t) else q
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def une(k,*d):
    r=d[0]
    for x in d[1:]: r=smin(r,x,k)
    return r
def cono(m,a,b,ra,rb,ap=(1,1,1)):
    a=np.array(a,float)/ap; b=np.array(b,float)/ap; X,Y,Z=m.X/ap[0],m.Y/ap[1],m.Z/ap[2]; e=b-a; L=max(e@e,1e-12)
    t=np.clip(((X-a[0])*e[0]+(Y-a[1])*e[1]+(Z-a[2])*e[2])/L,0,1).astype(F)
    return (np.sqrt((X-a[0]-t*e[0])**2+(Y-a[1]-t*e[1])**2+(Z-a[2]-t*e[2])**2)-(ra+(rb-ra)*t))*min(ap)
def loc(m,c,R=None):
    x,y,z=m.X-c[0],m.Y-c[1],m.Z-c[2]
    if R is None: return x,y,z
    return tuple(R[0,i]*x+R[1,i]*y+R[2,i]*z for i in range(3))
def rot(r=0,p=0,y=0):
    r,p,y=[math.radians(v) for v in(r,p,y)]; c,s=math.cos,math.sin
    return np.array([[c(y),-s(y),0],[s(y),c(y),0],[0,0,1]])@np.array([[c(p),0,s(p)],[0,1,0],[-s(p),0,c(p)]])@np.array([[1,0,0],[0,c(r),-s(r)],[0,s(r),c(r)]])
def elip(m,c,r,R=None):
    x,y,z=loc(m,c,R); k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)
    return k0*(k0-1)/np.maximum(k1,1e-9)
def caja(m,c,s,r=.002,R=None):
    q=[abs(v)-(e-r) for v,e in zip(loc(m,c,R),s)]
    return np.sqrt(sum(np.maximum(v,0)**2 for v in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
def cil(m,c,R,rad,alto,r=.001):
    x,y,z=loc(m,c,R); a=np.sqrt(x*x+y*y)-rad+r; b=abs(z)-alto+r
    return np.minimum(np.maximum(a,b),0)+np.sqrt(np.maximum(a,0)**2+np.maximum(b,0)**2)-r
def toro(m,c,R,rad,r,ap=1):
    x,y,z=loc(m,c,R); return np.sqrt((np.sqrt(x*x+(y/ap)**2)-rad)**2+z*z)-r
def secc(m,eje,t,cx,cy,rx,ry,p=2.4):
    U,A,B={'z':(m.Z,m.X,m.Y),'y':(m.Y,m.X,m.Z)}[eje]; f=lambda v:suave(U,t,v)
    a,b,ra,rb=f(cx),f(cy),f(rx),f(ry); q=((abs((A-a)/ra))**p+(abs((B-b)/rb))**p)**(1/p); return (q-1)*np.minimum(ra,rb)
def suave(u,t,v):
    t=np.array(t,float); v=np.array(v,float); d=np.gradient(v,t); i=np.clip(np.searchsorted(t,u)-1,0,len(t)-2); h=(t[1:]-t[:-1])[i]; s=np.clip((u-t[i])/h,0,1)
    return ((2*s**3-3*s**2+1)*v[i]+(s**3-2*s**2+s)*h*d[i]+(-2*s**3+3*s**2)*v[i+1]+(s**3-s**2)*h*d[i+1]).astype(F)
_R=np.random.default_rng(7).random((64,64,64)).astype(F)
def ruido(x,y,z):
    x,y,z=np.broadcast_arrays(x,y,z); r=0; I=[]; W=[]
    for v in(x,y,z): f=np.floor(v); t=(v-f).astype(F); I.append(f.astype(int)); W.append(t*t*(3-2*t))
    for a in(0,1):
        for b in(0,1):
            for c in(0,1): r=r+_R[(I[0]+a)&63,(I[1]+b)&63,(I[2]+c)&63]*(W[0] if a else 1-W[0])*(W[1] if b else 1-W[1])*(W[2] if c else 1-W[2])
    return r*2-1
def fbm(x,y,z,n=3): return sum(ruido(x*2**i+7*i,y*2**i+3*i,z*2**i+5*i)*.5**i for i in range(n))
def paso(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
