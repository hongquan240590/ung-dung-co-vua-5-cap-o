"""Vẽ ảnh nền mặc định của bản dùng thử (trăng trên đồi chè), ghi ra thu/nen.jpg. Không dùng ảnh hay hình của ai."""
import numpy as np, os
from PIL import Image, ImageFilter
W,H=1122,1402; r=np.random.default_rng(7); y,x=np.mgrid[0:H,0:W].astype(float)
def mix(a,b,t): return a+(b-a)*np.clip(t,0,1)[...,None]
C=lambda h: np.array([int(h[i:i+2],16) for i in (0,2,4)],float)
im=mix(C('33271f'),C('7d4a38'),y/620); im=mix(im,C('e39a6f'),(y-430)/420)
mx,my,R=640,400,128; d=np.hypot(x-mx,y-my)
im+=np.array([255,205,150])*(.42*np.exp(-np.maximum(d-R,0)/120))[...,None]
moon=np.asarray(Image.fromarray((r.random((9,9))*255).astype('uint8')).resize((W,H),3),float)/255
im=mix(im,C('fdf0d8')-22*moon[...,None],(R-d)/2)
for _ in range(120):
    a,b=r.integers(0,W),int(r.integers(0,430)); 
    if np.hypot(a-mx,b-my)>R+70: im[b:b+2,a:a+2]+=r.uniform(40,130)
def ridge(base,amp,f,ph): 
    t=np.arange(W)/W*2*np.pi; return base-amp*(np.sin(f*t+ph)+.45*np.sin(2.3*f*t+1.7*ph)+.2*np.sin(5.1*f*t+ph))
for base,amp,f,ph,c,m in [(700,62,1.1,.6,'a8604a','d98f6b'),(790,55,1.5,2.4,'7b4539','b06a50'),(890,48,1.2,4.1,'533029','7d4a3a')]:
    g=ridge(base,amp,f,ph)[None]; im=mix(im,mix(np.broadcast_to(C(c),im.shape),C(m),(y-g)/230),(y-g)/1.5)
g=ridge(1010,60,.9,.3)[None]; u=y-g; k=.5+.5*np.sin(2*np.pi*(np.maximum(u,0)**.78)/15+.9*np.sin(x/150))
im=mix(im,mix(np.broadcast_to(C('22201a'),im.shape),C('4c4a30'),k*.95),u/1.5)
Image.fromarray(np.clip(im+r.normal(0,1.6,(H,W,1)),0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)).save(os.path.join(os.path.dirname(os.path.abspath(__file__)),'nen.jpg'),quality=88)
