"""Quiet modern bed + refined high-tech SFX. Pure numpy, no samples. Cues match src/film.js."""
import numpy as np, wave
SR=44100;T=33.;N=int(T*SR);rng=np.random.default_rng(11)
tt=lambda d:np.arange(int(d*SR))/SR
norm=lambda s:s/(np.abs(s).max()+1e-9)
noise=lambda d:rng.standard_normal(int(d*SR))
def filt(x,lo=0,hi=None):
    X=np.fft.rfft(x);f=np.maximum(np.fft.rfftfreq(len(x),1/SR),1);m=np.ones_like(f)
    if hi:m/=1+(f/hi)**4
    if lo:m/=1+(lo/f)**4
    return np.fft.irfft(X*m,len(x))
ph=lambda f:2*np.pi*np.cumsum(f)/SR
mus=np.zeros((2,N));fx=np.zeros((2,N))
def add(b,t0,s,g=1.,pan=0.):
    i=int(t0*SR)
    if i<0 or i>=N:return
    s=s[:N-i]*g;b[0,i:i+len(s)]+=s*np.cos((pan+1)*np.pi/4)*1.414;b[1,i:i+len(s)]+=s*np.sin((pan+1)*np.pi/4)*1.414
# ---- bed: Bm G D A, 100 bpm, soft and wide ----
BT=.6;st=lambda n:220*2**(n/12)
CH=[(2,5,9),(-2,2,5),(-7,-3,2),(-5,-1,4)]
def pad(fs,d):
    t=tt(d);o=[]
    for s in(-1,1):o.append(norm(filt(sum((2*((f*(1+s*e)*t+rng.random())%1)-1) for f in fs for e in(.0015,.004)),60,900))*np.clip(t/.7,0,1)*np.clip((d-t)/.8,0,1))
    return o
def pluck(f,d=.5):
    t=tt(d);return norm(sum(np.sin(2*np.pi*f*k*t)*np.exp(-t*(7+4*k))/k for k in range(1,6)))*np.clip(t/.003,0,1)
def sub(f,d):
    t=tt(d);return np.sin(2*np.pi*f*t)*np.clip(t/.02,0,1)*np.clip((d-t)/.1,0,1)
t=tt(.3);KICK=norm(np.sin(ph(44+80*np.exp(-t*34)))*np.exp(-t*11));t=tt(.05);HAT=norm(filt(noise(.05),8000)*np.exp(-t*90));t=tt(.16);RIM=norm(filt(noise(.16),1200,5000)*np.exp(-t*38))
for bar in range(14):
    x=bar*4*BT
    if x>30:break
    ch=CH[bar%4];l,r=pad([st(n-12) for n in ch]+[st(ch[0])],4*BT+.8);add(mus,x,l,.30,-.7);add(mus,x,r,.30,.7);add(mus,x,sub(st(ch[0]-24),4*BT*.96),.30)
    for j in range(16):
        y=x+j*BT/4
        if 2.0<y<4.7 or y>27.7:continue
        if y>8.8 or j%2==0:add(mus,y,pluck(st([ch[0],ch[1],ch[2],ch[0]+12][(j*3)%4]+12)),.10+.05*(j%4==0),-.5+(j%5)*.25)
    for b in range(4):
        y=x+b*BT
        if 8.8<y<27.6:
            add(mus,y,KICK,.42);add(mus,y+BT/2,HAT,.07,.3)
            if b%2:add(mus,y,RIM,.10,-.1)
l,r=pad([st(n) for n in(-19,-7,-3,2,5)],3.6);add(mus,29.4,l,.32,-.7);add(mus,29.4,r,.32,.7)
# ---- sfx ----
def whoosh(d=.6,lo=250,hi=6000):
    n=int(d*SR);u=np.linspace(0,1,n);w=rng.standard_normal(n);b=[norm(filt(w,f*.6,f*1.5)) for f in np.geomspace(lo,hi,5)];p=np.sin(np.pi*u)**1.6*4;return norm(sum(b[i]*np.exp(-(p-i)**2*1.4) for i in range(5))*np.sin(np.pi*u)**1.7)
def boom(d=1.1,f=42):
    t=tt(d);return norm(np.sin(ph(f+70*np.exp(-t*22)))*np.exp(-t*4.2)+.25*filt(noise(d),80,900)*np.exp(-t*18))
def holo(d=.8): # light plane printing a building
    t=tt(d);u=t/d;f=260*2**(2.1*u);s=np.sin(ph(f)+2.2*(1-u)*np.sin(ph(f*2.01)))*.5+np.sin(ph(f*1.5))*.25;g=np.zeros_like(t)
    for _ in range(26):
        q=tt(.05);j=rng.integers(0,len(t)-len(q));g[j:j+len(q)]+=np.sin(2*np.pi*rng.uniform(2200,6400)*q)*np.exp(-q*90)
    return norm(s*np.sin(np.pi*u**.7)**1.2+g*.5+.3*norm(filt(noise(d),2500,9000))*u**2*np.clip((1-u)*12,0,1))
def lock():
    t=tt(.5);return norm(sum(a*np.sin(2*np.pi*f*t)*np.exp(-t*k) for f,a,k in[(1174.7,1,9),(1760,.6,12),(3520,.18,22)])+.5*np.sin(2*np.pi*95*t)*np.exp(-t*28))
def tick(f=3200):
    t=tt(.035);return np.sin(2*np.pi*f*t)*np.exp(-t*150)
def riser(d=1.):
    n=int(d*SR);u=np.linspace(0,1,n);w=rng.standard_normal(n);return norm((norm(filt(w,400,1800))*(1-u)+norm(filt(w,2500,9000))*u)*u**2.4)
def shimmer(d=1.2,k=22):
    s=np.zeros(int((d+.6)*SR))
    for i in range(k):
        q=tt(.6);w=np.sin(2*np.pi*st([26,29,33,38,41,45][rng.integers(6)])*q)*np.exp(-q*9);j=int(i/k*d*SR);s[j:j+len(w)]+=w
    return norm(s)
def rumble(d,lo,hi,rate=0):
    t=tt(d);s=norm(filt(noise(d),lo,hi));return s*np.sin(np.pi*t/d)**1.3*(1 if not rate else .6+.4*np.sign(np.sin(2*np.pi*rate*t)))
add(fx,0,boom(),.75);add(fx,.0,shimmer(1.2,16),.16);[add(fx,x,tick(),.25,p) for x,p in((.25,.4),(.55,-.3),(.85,-.1))];add(fx,.78,whoosh(.35),.22)
add(fx,1.35,riser(.72),.34);add(fx,2.06,boom(1.2),.9)
[add(fx,x,tick(1500),.16,-.4+i*.03) for i,x in enumerate(2.3+np.arange(25)*.018)];add(fx,2.86,lock(),.22);add(fx,3.04,whoosh(.4),.4);add(fx,3.48,boom(1.1,48),1.);add(fx,3.5,holo(.5),.22);add(fx,4.04,lock(),.24)
add(fx,4.3,riser(.5),.38);add(fx,4.78,boom(1.2),.85);add(fx,4.82,whoosh(.8,200,4000),.4);add(fx,4.9,shimmer(1.4),.15);add(fx,5.88,tick(2200),.3);add(fx,7.3,whoosh(.4),.25);add(fx,7.62,boom(.9),.55);add(fx,7.64,lock(),.2)
CUE=[9.16,9.81,10.77,11.96,12.79,13.95,15.06,16.07,17.13,19.34,21.93]
for i,x in enumerate(CUE):
    m=.62 if i==0 else(.44 if i<3 else .56);a=8.28 if i==0 else x-m
    add(fx,a,whoosh(m+.12),.55,-.35 if i%2 else .35);add(fx,(x-.34 if i<3 else x-.42) if i else 8.42,holo(.72),.21);add(fx,x+.1,lock(),.16);add(fx,x-.02,boom(.6,55),.38)
add(fx,9.85,rumble(.95,60,500,9),.42,.2);add(fx,11.1,tick(900),.4);add(fx,11.95,rumble(.8,500,2600),.13);add(fx,16.05,rumble(1.,350,2200),.16)
add(fx,17.4,rumble(1.2,90,420),.24);add(fx,19.5,rumble(2.1,50,240,14),.34);add(fx,21.1,boom(.7,60),.55);add(fx,21.13,lock(),.3)
add(fx,23.3,riser(.55),.2);add(fx,23.45,shimmer(1.2,26),.26);add(fx,23.45,whoosh(1.1),.35);add(fx,24.98,whoosh(1.25,180,5000),.62);[add(fx,25.75+i*.07,tick(1400+i*150),.22,-.4+i*.08) for i in range(10)]
add(fx,26.74,boom(.9),.5);add(fx,27.1,riser(.76),.42);add(fx,27.86,boom(1.8,38),1.);add(fx,28.06,shimmer(1.8,34),.22);add(fx,28.65,tick(2200),.25)
fade=np.clip((T-np.arange(N)/SR)/1.2,0,1)
for n,b in(('music.wav',mus),('foley.wav',fx)):
    d=int(.013*SR);w=np.zeros_like(b)  # small room: a few decaying taps, widened
    for k,g in((1,.22),(3,.17),(7,.12),(12,.09),(19,.06),(29,.04)):w[0,d*k:]+=b[1,:-d*k]*g;w[1,int(d*k*1.13):]+=b[0,:-int(d*k*1.13)]*g
    b=b+w;b=np.tanh(b/np.abs(b).max()*1.3)/np.tanh(1.3)*.9*fade
    with wave.open(n,'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(SR);f.writeframes((b.T*32767).astype('<i2').tobytes())
