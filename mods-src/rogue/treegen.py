"""Reads talents.txt and finds a place for every talent: a tree that grows out of the middle. Writes treedata.js."""
import json,math,os,random,re
D=os.path.dirname(os.path.abspath(__file__)); BASE=[8,12,18,26,36,50,68,90]
arms=[];nodes={};stack=[]
def prices(t,d):
    c=BASE[min(d,7)]
    if t=="x1": return [round(c*1.5)]
    if t[0]=="x": return [round(c*(1+.55*i)) for i in range(int(t[1:]))]
    return [int(x) for x in t.split()]
for line in open(D+"/talents.txt",encoding="utf8"):
    line=line.rstrip()
    if not line or line[0]=="#": continue
    if line[0]=="@":
        _,n,c=line.split()
        if n!="End": arms.append([n,c]); stack=[]
        continue
    d=(len(line)-len(line.lstrip()))//2; f=[x.strip() for x in line.split("|")]; k=f[0]; stack=stack[:d]
    if k.startswith("m_") and len(f)==1:
        a=k[2:]; f=[k,"x1","U:"+a,a.replace("_"," ").title(),"When you learn it, it already has its first upgrade."]
    assert k not in nodes,k
    nodes[k]=dict(arm=len(arms)-1,d=d,p=stack[-1] if stack else None,cost=prices(f[1],d),pic=f[2],name=f[3],text=f[4],stat=f[5].split(":") if len(f)>5 else None); stack.append(k)
K=list(nodes); kids={k:[z for z in K if nodes[z]["p"]==k] for k in K}
def leaves(k): return max(1,sum(leaves(z) for z in kids[k]))
def weight(k): return leaves(k)**.8
random.seed(11); tops=[k for k in K if nodes[k]["p"] is None]; total=sum(leaves(k)+2 for k in tops); ang=-math.pi/2
def put(k,a0,a1,r):
    n=nodes[k]; a=(a0+a1)/2; n["x"],n["y"]=r*math.cos(a),r*math.sin(a); s=sum(leaves(z) for z in kids[k]) or 1; b=a0
    for z in kids[k]: w=(a1-a0)*leaves(z)/s; put(z,b,b+w,r+random.uniform(130,180)); b+=w
for k in tops: w=2*math.pi*(leaves(k)+2)/total; put(k,ang+.04,ang+w-.04,random.uniform(180,215)); ang+=w
pos={k:[nodes[k]["x"],nodes[k]["y"]] for k in K}; want={k:random.uniform(112,172) for k in K}
for it in range(1500):
    mv={k:[0,0] for k in K}
    for i,a in enumerate(K):
        for b in K[i+1:]:
            dx=pos[a][0]-pos[b][0];dy=pos[a][1]-pos[b][1];l=math.hypot(dx,dy) or .1
            need=108 if nodes[a]["arm"]==nodes[b]["arm"] else 158
            if l<need: f=(need-l)/l*.3; mv[a][0]+=dx*f;mv[a][1]+=dy*f;mv[b][0]-=dx*f;mv[b][1]-=dy*f
    for k in K:
        p=nodes[k]["p"]; q=pos[p] if p else (0,0); w=want[k] if p else 190; dx=q[0]-pos[k][0];dy=q[1]-pos[k][1];l=math.hypot(dx,dy) or .1; f=(l-w)/l*.16
        mv[k][0]+=dx*f;mv[k][1]+=dy*f
        if p: mv[p][0]-=dx*f*.5;mv[p][1]-=dy*f*.5
        r=math.hypot(*pos[k]);
        if r<165: mv[k][0]+=pos[k][0]/r*(165-r)*.5;mv[k][1]+=pos[k][1]/r*(165-r)*.5
    # links do not cross other talents
    if it%2==0:
        for k in K:
            p=nodes[k]["p"]
            if not p: continue
            ax,ay=pos[p];bx,by=pos[k];L=(bx-ax)**2+(by-ay)**2 or 1
            for z in K:
                if z in(k,p): continue
                t=((pos[z][0]-ax)*(bx-ax)+(pos[z][1]-ay)*(by-ay))/L
                if 0<t<1:
                    ox=pos[z][0]-ax-t*(bx-ax);oy=pos[z][1]-ay-t*(by-ay);l=math.hypot(ox,oy) or .1
                    if l<62: mv[z][0]+=ox/l*(62-l)*.35;mv[z][1]+=oy/l*(62-l)*.35
    for k in K:
        m=math.hypot(*mv[k]);c=min(1,12/(m or 1)); pos[k][0]+=mv[k][0]*c;pos[k][1]+=mv[k][1]*c
def seg(a,b,c,d):
    f=lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]); return f(a,b,c)*f(a,b,d)<0 and f(c,d,a)*f(c,d,b)<0
E=[(nodes[k]["p"],k) for k in K if nodes[k]["p"]]; cross=sum(1 for i,e in enumerate(E) for g in E[i+1:] if not set(e)&set(g) and seg(pos[e[0]],pos[e[1]],pos[g[0]],pos[g[1]]))
print(len(K),"talents, crossings",cross,"cost",sum(sum(n["cost"]) for n in nodes.values()),"levels",sum(len(n["cost"]) for n in nodes.values()),"x",min(p[0] for p in pos.values()),max(p[0] for p in pos.values()),"y",min(p[1] for p in pos.values()),max(p[1] for p in pos.values()))
out=["  /* made by treegen.py out of talents.txt. key: [x, y, arm, parent, prices, picture, name, text, number, per level] */","  var BRANCH = "+json.dumps(arms)+", TAL = {"]
for k in K:
    n=nodes[k]; out.append("    "+json.dumps(k)+": "+json.dumps([round(pos[k][0]),round(pos[k][1]),n["arm"],n["p"],n["cost"],n["pic"],n["name"],n["text"]]+([n["stat"][0],float(n["stat"][1])] if n["stat"] else []))+",")
out[-1]=out[-1][:-1]; out.append("  };\n"); open(D+"/treedata.js","w",encoding="utf8").write("\n"+"\n".join(out))
