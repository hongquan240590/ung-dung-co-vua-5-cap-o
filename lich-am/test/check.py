# node dump.js | python3 check.py   (pip install ephem)
import json,sys,math,ephem
R=json.load(sys.stdin); H=7/24; J0=2415020
def jday(e): return math.floor(e+J0+.5+H)   # ephem date -> ngày Julius theo giờ VN
nm=[];e=ephem.Date('1898/10/1')
while e<ephem.Date('2102/3/1'):
    e=ephem.next_new_moon(e); nm.append((jday(e),float(e))); e=ephem.Date(e+1)
def lon(e):
    s=ephem.Sun(ephem.Date(e)); return math.degrees(ephem.Ecliptic(s,epoch=ephem.Date(e)).lon)
def cross(a,target):   # tìm lúc mặt trời đạt kinh độ
    b=a+40
    f=lambda x:((lon(x)-target+180)%360)-180
    while b-a>1e-5:
        c=(a+b)/2
        if f(c)<0:a=c
        else:b=c
    return b
ws=[jday(ephem.previous_winter_solstice(str(y+1))) for y in range(1898,2102)]
starts=[n[0] for n in nm]; import bisect
zs={}
for y in range(1899,2102):
    b=float(ephem.Date(f'{y}/1/1'))
    for k in range(12):
        t=(300+30*k)%360; e=cross(b+k*30.44-5,t); zs[jday(e)]=e
z=sorted(zs)
months={}
for i in range(len(ws)-1):
    a=bisect.bisect_right(starts,ws[i])-1; b=bisect.bisect_right(starts,ws[i+1])-1
    n=11;y=1898+i;used=b-a!=13
    for k in range(a,b):
        has=bisect.bisect_left(z,starts[k+1])>bisect.bisect_left(z,starts[k])
        if k>a:
            if not used and not has: used=True; months[starts[k]]=(n,y,1); continue
            n+=1
            if n==13:n=1;y+=1
        months[starts[k]]=(n,y,0)
bad=[]
for j,d,m,y,l,t in R:
    k=starts[bisect.bisect_right(starts,j)-1]; x=(j-k+1,)+months.get(k,(0,0,0))
    if x!=(d,m,y,l) : bad.append((j,(d,m,y,l),x))
print(len(R),'ngày, lệch',len(bad))
for j,a,b in bad[:12]: print(ephem.Date(j-J0-.5),a,b)
names=set(z);mine={r[0] for r in R if r[5] in ('Đại hàn','Vũ thủy','Xuân phân','Cốc vũ','Tiểu mãn','Hạ chí','Đại thử','Xử thử','Thu phân','Sương giáng','Tiểu tuyết','Đông chí')}
r0,r1=R[0][0],R[-1][0];ref={x for x in names if r0<=x<=r1}
print('trung khí',len(ref),'lệch',len(ref-mine),[(str(ephem.Date(zs[x]+H))) for x in sorted(ref-mine)][:12])
seen=set()
for j,a,b in bad:
    m=j-b[0]+1 if b[0] else j
    q=min(abs(((n[1]+H+.5)%1+.5)%1-.5)*1440 if abs(n[0]-j)<3 else 9999 for n in nm)
    if (a[1:],b[1:]) not in seen: seen.add((a[1:],b[1:])); print(ephem.Date(j-J0-.5),a,b,'sóc cách nửa đêm (phút) %.1f'%q)
