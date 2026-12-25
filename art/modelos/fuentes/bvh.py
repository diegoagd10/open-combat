import numpy as np
def rot(ax,a):
    c,s=np.cos(a),np.sin(a); o=np.zeros_like(a); i=np.ones_like(a)
    m={'X':[[i,o,o],[o,c,-s],[o,s,c]],'Y':[[c,o,s],[o,i,o],[-s,o,c]],'Z':[[c,-s,o],[s,c,o],[o,o,i]]}[ax]
    return np.moveaxis(np.array(m),2,0)
C=np.array([[0,0,1.],[1,0,0],[0,1,0]])
def load(f):
    L=open(f).read().split('\n'); names=[];par=[];off=[];ch=[];st=[]; i=0
    while not L[i].startswith('MOTION'):
        w=L[i].split()
        if w and w[0] in('ROOT','JOINT','End'): names.append(w[1] if w[0]!='End' else names[st[-1]]+'_end'); par.append(st[-1] if st else -1); off.append(None); ch.append([]); cur=len(names)-1
        elif w and w[0]=='{': st.append(cur)
        elif w and w[0]=='}': st.pop()
        elif w and w[0]=='OFFSET': off[st[-1]]=[float(x) for x in w[1:]]
        elif w and w[0]=='CHANNELS': ch[st[-1]]=w[2:]
        i+=1
    n=int(L[i+1].split()[1]); dt=float(L[i+2].split()[2]); D=np.array([l.split() for l in L[i+3:i+3+n]],float); off=np.array(off)
    k=0; G=[];P=[]
    for j in range(len(names)):
        l=np.tile(off[j],(n,1)); R=np.tile(np.eye(3),(n,1,1))
        for c in ch[j]:
            if c.endswith('position'): l[:,'XYZ'.index(c[0])]=D[:,k]
            else: R=R@rot(c[0],np.radians(D[:,k]))
            k+=1
        if par[j]<0: G.append(R);P.append(l)
        else: G.append(G[par[j]]@R); P.append(P[par[j]]+np.einsum('nij,nj->ni',G[par[j]],l))
    ix={a:b for b,a in enumerate(names)}
    G=np.array(G).swapaxes(0,1); P=np.array(P).swapaxes(0,1)
    return ix,C@G@C.T,P@C.T,dt,(off@C.T)
