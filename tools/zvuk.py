# Výroba smyček z původních nahrávek (seznam a licence: audio/ZDROJE.md). Potřebuje numpy a ffmpeg; originály v repozitáři nejsou.
# Spuštění: python3 tools/zvuk.py složka-s-originály; vypíše hodnoty loop pro src/samples.js.
import sys,subprocess,numpy as np,os
D=sys.argv[1]+'/'; O=os.path.join(os.path.dirname(__file__),'../audio/sfx/'); R=32000
def load(f,a=0,l=None): 
  c=['ffmpeg','-v','error','-ss',str(a),'-i',f]+(['-t',str(l)] if l else [])+['-ac','1','-ar',str(R),'-f','f32le','-']; return np.frombuffer(subprocess.run(c,capture_output=True).stdout,'f4').astype(float)
def band(x,lo,hi,s=.15):   # kruhový filtr: smyčka zůstane bez švu
  F=np.fft.rfft(x); q=np.fft.rfftfreq(len(x),1/R)+1e-9; F*=1/(1+(lo/q)**(2/s*.5)) if lo else 1; F*=1/(1+(q/hi)**(2/s*.5)) if hi else 1; return np.fft.irfft(F,len(x))
def seam(x,f=.5): n=int(f*R); t=np.linspace(0,1,n); y=x[:-n].copy(); y[:n]=x[:n]*np.sqrt(t)+x[-n:]*np.sqrt(1-t); return y
def speed(x,k): n=int(len(x)/k); return np.interp(np.arange(n)*len(x)/n,np.arange(len(x)+1),np.append(x,x[0]))
def out(name,x,rms=.13):
  x=x/np.sqrt((x**2).mean())*rms; x=np.tanh(x*1.0/.8)*.8; n=len(x); y=np.concatenate([x[-int(.1*R):],x,x[:int(.3*R)]]); w=D+name+'.f32'; y.astype('f4').tofile(w)
  subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','1','-i',w,'-b:a','56k','-map_metadata','-1',O+name+'.mp3'],check=True); s=np.abs(np.fft.rfft(x))**2; q=np.fft.rfftfreq(n,1/R); c=np.cumsum(s)/s.sum()
  print(name,'loop: [0.1, %.4f]'%(n/R),os.path.getsize(O+name+'.mp3')//1024,'kB, Hz 10/50/90',[int(q[np.searchsorted(c,p)]) for p in(.1,.5,.9)],'špička',round(float(np.abs(x).max()),2))
rng=np.random.default_rng(7); noise=lambda s: rng.standard_normal(int(s*R)); wob=lambda n,k: 1+.12*band(rng.standard_normal(n),0,k)/band(rng.standard_normal(n),0,k).std()
P='racing-car-engine-sound-loops--'
a=np.tile(load(D+P+'loop_1_0.wav'),8); a=np.tanh(a*3)+.05*band(noise(len(a)/R)[:len(a)],300,3000); out('car',band(a,140,2600))
s=load(D+'steamboat-engine-sound--steamboat_engine.wav'); s=seam(s,.6); out('ship',band(np.tanh(s*2.5),75,2200)); d=speed(s,1.55); d=np.tile(d,2); out('diesel',band(np.tanh(d*3),95,2600))
p=np.tile(load(D+'propeller-cartoon-loop--propeller_cartoon_loop.flac'),3); out('prop',band(np.tanh(band(p,60,0)*3),110,3000))
h=seam(load(D+'helicopter-sounds--helicopter_0.mp3',20,6.5)); out('heli',band(np.tanh(h*2),90,3500))
out('forest',band(seam(load(D+'birds.wav',4,17),1),1300,0),.07); out('water',band(seam(load(D+'river.wav',5,11),1),180,8000),.1)
n=8*R; t=np.arange(n)/R; j=band(noise(8),120,900)*1.0; j=j/j.std()+.5*(lambda z:z/z.std())(band(noise(8),1200,5000)); j+=sum(.16*np.sin(2*np.pi*f*t+k) for k,f in enumerate((1850,2775,3700.5))); out('jet',j)
# koleje: dvojklep přes spáru každou 0,8 s, pod ním tiché valení
L=int(6.4*R); r=.22*(lambda z:z/z.std())(band(noise(6.4),150,1400)); k=np.zeros(L)
for i in range(8):
  for o_,v in((0,1),(.13,.85)):
    m=int(.11*R); q=np.arange(m)/R; hit=v*(rng.standard_normal(m)*np.exp(-q*70)*1.6+2.4*np.sin(2*np.pi*(190+rng.uniform(-12,12))*q)*np.exp(-q*38)); b=int((i*.8+o_+rng.uniform(-.006,.006)+.02)*R); k[b:b+m]+=hit
out('rails',band(r+k,110,3200),.09)
# zvonek přejezdu: úder do kovové mísy dvakrát za sekundu
L=int(4*R); z=np.zeros(L); q=np.arange(int(.9*R))/R
for i in range(8):
  hit=sum(a_*np.sin(2*np.pi*f*q)*np.exp(-q*de) for f,a_,de in((1046,.7,5),(2098,1,6),(2960,.55,9),(4210,.35,14),(5630,.2,22))); ix=(int(i*.5*R)+np.arange(len(q)))%L; z[ix]+=hit*(1-np.exp(-q*3000))
out('bell',z,.1)
