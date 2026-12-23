"""Upbeat original pop bed + clipart SFX for the Kotdwar film. Pure numpy, no samples. Cues match film.js."""
import numpy as np, wave
SR=44100;T=33.;N=int(T*SR);rng=np.random.default_rng(5)
tt=lambda d:np.arange(int(d*SR))/SR
norm=lambda s:s/(np.abs(s).max()+1e-9)
noise=lambda d:rng.standard_normal(int(d*SR))
def filt(x,lo=0,hi=None):
    X=np.fft.rfft(x);f=np.maximum(np.fft.rfftfreq(len(x),1/SR),1);m=np.ones_like(f)
    if hi:m/=1+(f/hi)**4
    if lo:m/=1+(lo/f)**4
    return np.fft.irfft(X*m,len(x))
mus=np.zeros((2,N));fx=np.zeros((2,N))
def add(b,t0,s,g=1.,pan=0.):
    i=int(t0*SR)
    if i<0 or i>=N:return
    s=s[:N-i]*g;b[0,i:i+len(s)]+=s*np.cos((pan+1)*np.pi/4)*1.414;b[1,i:i+len(s)]+=s*np.sin((pan+1)*np.pi/4)*1.414
ph=lambda f:2*np.pi*np.cumsum(f)/SR
# ---- band ----
t=tt(.35);KICK=norm(np.sin(ph(46+120*np.exp(-t*38)))*np.exp(-t*10));t=tt(.25);CLAP=norm(filt(noise(.25),900,6500)*(np.exp(-t*26)+.8*np.exp(-((t-.012)/.004)**2)+.7*np.exp(-((t-.026)/.004)**2)))
t=tt(.06);HAT=norm(filt(noise(.06),7000)*np.exp(-t*75))
def marimba(f,d=.7):
    t=tt(d);return norm(np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*45))
def bass(f,d):
    t=tt(d);return norm(np.tanh(1.6*(np.sin(2*np.pi*f*t)+.4*np.sin(4*np.pi*f*t))))*np.clip(t/.006,0,1)*np.clip((d-t)/.03,0,1)*np.exp(-t*1.6)
def chord(fs,d):
    t=tt(d);return norm(sum(np.sin(2*np.pi*f*k*t*(1+e))/k**1.5 for f in fs for k in range(1,6) for e in(-.002,.002)))*np.clip(t/.03,0,1)*np.clip((d-t)/.12,0,1)
def lead(f,d):
    t=tt(d);v=f*(1+.006*np.sin(2*np.pi*5.5*t)*np.clip(t*5-.6,0,1));p=ph(v);return norm(np.sin(p)+.3*np.sin(2*p)+.1*np.sin(3*p))*np.clip(t/.03,0,1)*np.clip((d-t)/.07,0,1)
G=196.;st=lambda n:G*2**(n/12)
BT=60/116;CH=[(0,4,7),(9-12,0,4),(5,9,12),(7,11,14)] # G Em C D
t0=.0;k=0
while t0+k*BT<31.2:
    x=t0+k*BT;bar=k//4;ch=CH[bar%4];full=x>=8.9 and not 25.0<x<25.25;light=x<2.05
    quiet=2.05<=x<4.9
    if not quiet:
        add(mus,x,bass(st(ch[0]-24),BT*.9),.42)
        add(mus,x+BT/2,chord([st(n) for n in ch],BT*.42),.13)
    if full or 4.95<=x<8.9: add(mus,x,KICK,.6)
    if (full or 4.95<=x<8.9) and k%2: add(mus,x,CLAP,.27)
    if full: [add(mus,x+j*BT/4,HAT,.1 if j%2 else .15,.3) for j in range(4)]
    pat=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+12] 
    if not quiet:
        for j in range(2): add(mus,x+j*BT/2,marimba(st(pat[(k*2+j)%4]+(12 if (k*2+j)%8==6 else 0))),.24,-.3 if j else .25)
    k+=1
for bar,ns in[(5,[(12,1),(14,1),(16,1.5),(19,2.5)]),(9,[(19,1),(16,1),(14,1),(12,3)]),(12,[(16,1),(19,1),(21,2),(19,2)])]: # airy hook, pentatonic
    x=bar*4*BT
    for n,l in ns: add(mus,x,lead(st(n),l*BT*.95),.17,-.1);x+=l*BT
# final flourish
for i,n in enumerate([0,4,7,12,16,19,24]): add(mus,31.2+i*.07,marimba(st(n+12),1.4),.3,-.5+i*.16)
add(mus,31.2,chord([st(n) for n in(0,4,7,12)],1.7),.3);add(mus,31.2,KICK,.7);add(mus,31.2,bass(st(-24),1.4),.45)
# ---- sfx ----
def popf(p=1.):
    t=tt(.13);return norm(np.sin(ph(p*(380+900*(1-np.exp(-t*30)))))*np.exp(-t*30))
def whoosh(d=.42):
    n=int(d*SR);u=np.linspace(0,1,n);a=norm(filt(rng.standard_normal(n),300,1500));b=norm(filt(rng.standard_normal(n),1500,7000));return norm((a*(1-u)+b*u)*np.sin(np.pi*u)**2)
def thud():
    t=tt(.4);return norm(np.sin(ph(50+90*np.exp(-t*30)))*np.exp(-t*11)+.5*filt(noise(.4),200,2500)*np.exp(-t*50))
def ding(f=1318,d=1.2):
    t=tt(d);return norm(sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*k) for r,a,k in[(1,1,4),(2.76,.4,8),(5.4,.2,14)]))
def horn(fs,d,vib=0):
    t=tt(d);return norm(filt(sum(np.sign(np.sin(2*np.pi*f*t))*.5+np.sin(2*np.pi*f*t) for f in fs),150,2600))*np.clip(t/.03,0,1)*np.clip((d-t)/.06,0,1)
def tick(f=2400):
    t=tt(.03);return np.sin(2*np.pi*f*t)*np.exp(-t*170)
def bubble(d=.9):
    s=np.zeros(int(d*SR))
    for i in range(16):
        q=tt(.09);w=np.sin(ph(rng.uniform(300,700)*(1+q*14)))*np.exp(-q*32);j=rng.integers(0,len(s)-len(w));s[j:j+len(w)]+=w
    return norm(s)
def sparkle(d=.9,k=16):
    s=np.zeros(int((d+.5)*SR))
    for i in range(k):
        q=tt(.45);w=np.sin(2*np.pi*st([24,28,31,36,40,43][rng.integers(6)]+12)*q)*np.exp(-q*13);j=int(i/k*d*SR);s[j:j+len(w)]+=w
    return norm(s)
def trumpet():
    t=tt(.95);f=430+230*np.sin(np.pi*np.clip(t/.8,0,1))+22*np.sin(2*np.pi*23*t);return norm(filt(np.sign(np.sin(ph(f)))+.6*noise(.95)*.5,350,3600)*np.sin(np.pi*t/.95)**.7)
def cheer(d=2.6):
    n=int(d*SR);u=np.linspace(0,1,n);s=sum(norm(filt(rng.standard_normal(n),f*.8,f*1.25))*(.7+.3*np.sin(2*np.pi*rng.uniform(3,7)*u*d+i)) for i,f in enumerate([520,900,1500,2400]));c=np.zeros(n)
    for _ in range(170):
        j=rng.integers(0,n-900);c[j:j+900]+=rng.standard_normal(900)*np.exp(-np.arange(900)/130)
    return norm(norm(s)*.5+norm(filt(c,900,6000)))*np.sin(np.pi*u**.6)
add(fx,0,thud(),.55);add(fx,.72,popf(.9),.45)
for i,x in enumerate([.1,.45,.8,1.05,1.25]): add(fx,x,popf(1+.12*i),.4,-.4+.2*i)
add(fx,2.02,whoosh(.4),.6)
for x in 2.35+.5*(np.linspace(0,1,14)**1.6): add(fx,x,tick(),.35)
add(fx,2.92,thud(),.6);add(fx,3.1,popf(.7),.5);add(fx,3.55,thud(),.95);add(fx,3.57,ding(1568,.9),.3);add(fx,4.08,popf(1.2),.45);add(fx,4.68,whoosh(.45),.6)
add(fx,5.05,popf(.8),.45);add(fx,5.15,sparkle(.7,12),.22);add(fx,5.9,popf(1.1),.4);add(fx,7.65,thud(),.8);add(fx,7.67,ding(1175),.25);add(fx,8.3,whoosh(.5),.6)
CUE=[9.16,9.81,10.77,11.96,12.79,13.95,15.06,16.07,17.13,19.34,21.93]
for i,x in enumerate(CUE):
    if i: add(fx,x-.46,whoosh(.42),.45,rng.uniform(-.3,.3))
    add(fx,x-.2,popf(.75+.05*i),.42);add(fx,x-.1,thud(),.42);add(fx,x-.05,ding(st(12+[0,2,4,7,9,12,14,16,19,21,24][i])*2,.7),.16)
add(fx,8.95,horn([392,494],.13),.3,-.3);add(fx,9.12,horn([392,494],.2),.3,-.3)          # bus
add(fx,9.85,horn([311,370,466],.62),.3,.2);[add(fx,9.75+i*.13,norm(filt(noise(.09),300,1800)*np.exp(-tt(.09)*40)),.25) for i in range(6)]  # train
add(fx,11.15,thud(),.6);add(fx,11.13,tick(900),.5)                                            # passport stamp
add(fx,11.95,bubble(),.4);add(fx,12.2,horn([98],.3),.0)
[add(fx,12.75+i*.075,ding(2093,.35),.16,.3) for i in range(8)]                                # school bell
[add(fx,13.95+i*.08,tick(1500+i*330),.4,-.2) for i in range(6)]                               # library beeps
add(fx,15.15,sparkle(.5,8),.2);add(fx,16.05,bubble(.8),.25);add(fx,16.1,norm(filt(noise(.9),300,2200))*np.sin(np.pi*tt(.9)/.9),.12)
for x in(17.55,18.2): add(fx,x,norm(filt(noise(.7),150,900))*np.sin(np.pi*tt(.7)/.7)**2,.28,.3)
add(fx,17.4,popf(1.3),.35);add(fx,18.72,horn([440,554],.12),.18)
add(fx,20.05,trumpet(),.24,-.2);add(fx,21.2,popf(.6),.6);add(fx,21.22,ding(1760),.3)
add(fx,23.2,sparkle(1.1,22),.34);add(fx,23.25,whoosh(1.),.3);[add(fx,23.5+i*.12,popf(1+.1*i),.3) for i in range(5)]
add(fx,24.95,whoosh(.95),.6);add(fx,25.31,thud(),.6);[add(fx,25.9+i*.05,popf(.8+.06*i),.26,-.4+.08*i) for i in range(11)];add(fx,26.78,thud(),.7)
add(fx,27.6,whoosh(.5),.6);add(fx,28.1,thud(),1.);add(fx,28.1,ding(1568,1.6),.35);add(fx,28.3,cheer(3.4),.3);add(fx,28.3,sparkle(1.4,24),.25);add(fx,28.75,popf(1.),.4);add(fx,29.4,popf(1.2),.4)
fade=np.clip((T-np.arange(N)/SR)/.5,0,1)
for n,b in(('music.wav',mus),('foley.wav',fx)):
    b=np.tanh(b/np.abs(b).max()*1.5)/np.tanh(1.5)*.92*fade
    with wave.open(n,'wb') as w:w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((b.T*32767).astype('<i2').tobytes())
