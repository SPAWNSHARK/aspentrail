from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt
import json
ROOT=Path(__file__).parent; SR=24000; rng=np.random.default_rng(1240); manifest={}
def time(d):return np.arange(round(d*SR))/SR
def noise(t,lo,hi,loop=False):
    n=len(t); x=rng.normal(size=n)
    if loop:
        f=np.fft.rfftfreq(n,1/SR); X=np.fft.rfft(x); shape=(1-np.exp(-(f/max(lo,1))**4))*np.exp(-(f/hi)**4); x=np.fft.irfft(X*shape,n)
    else:x=sosfilt(butter(2,[lo,hi],btype='bandpass',fs=SR,output='sos'),x)
    return x/(np.std(x)+1e-9)
def osc(t,f):return np.sin(2*np.pi*f*t)
def save(name,x,loop,zone,desc,peak=.48):
    x=x-np.mean(x); x=x/(np.max(np.abs(x))+1e-12)*peak
    if not loop:
        m=min(round(.012*SR),len(x)//2); x[:m]*=np.linspace(0,1,m);x[-m:]*=np.linspace(1,0,m)
    data=np.round(x*32767).astype(np.int16); write(ROOT/'audio'/f'{name}.wav',SR,data)
    manifest[name]={'file':f'audio/{name}.wav','seconds':len(x)/SR,'loop':loop,'zone':zone,'description':desc,'peak':round(float(np.max(abs(x))),3)}
# Periodic synthesized machinery: each sine has integer cycles per buffer; noise is circularly filtered.
t=time(12);save('library_air',.50*noise(t,85,950,True)+.11*osc(t,120)+.06*osc(t,180)+.10*noise(t,950,2100,True),True,'library','Quiet conditioned air and archive ventilation',.32)
t=time(10);save('perfusion_pump',(.48+.20*osc(t,1.2))*(.5*osc(t,72)+.25*osc(t,144)+.08*osc(t,216))+.14*noise(t,120,800,True),True,'brain','Pulsatile mechanical circulation',.36)
t=time(8);save('coolant_flow',(.55+.13*osc(t,.5))*noise(t,180,1850,True)+.08*osc(t,90),True,'brain','Filtered fluid flow and coolant circulation',.32)
t=time(12);save('core_abyss',.55*osc(t,43)+.23*osc(t,64)+.12*osc(t,86)+(.31+.08*osc(t,.25))*noise(t,32,320,True)+.08*noise(t,400,1000,True),True,'core','Deep industrial rumble with audible harmonics',.40)
def env(t,d,a=.06,b=.1):return np.minimum(1,t/a)*np.minimum(1,np.maximum(0,(d-t)/b))
def sweep(t,f0,f1):return np.sin(2*np.pi*(f0*t+(f1-f0)*t*t/(2*(t[-1]+1/SR))))
def motor(name,d,f0,f1,zone,desc):
 t=time(d);save(name,env(t,d,.10,.16)*(.45*sweep(t,f0,f1)+.17*sweep(t,2*f0,2*f1)+.20*noise(t,450,2200)),False,zone,desc,.42)
motor('servo_scan',2,190,240,'library','Low-speed scanning carriage');motor('servo_reach',1,260,180,'library','Arm extends or retracts');motor('servo_transfer',1.4,140,240,'library','Carriage moves between stations')
def click(name,d,zone,desc):
 t=time(d);x=np.zeros(len(t))
 for start,amp in [(.025,1),(.09,.42)]:
  k=np.maximum(0,t-start);x+=(t>=start)*amp*np.exp(-k*36)*(.50*noise(t,450,3600)+.30*osc(k,220)+.12*osc(k,740))
 save(name,x,False,zone,desc,.45)
click('gripper',.35,'library','Mechanical gripper engagement');click('codex_dock',.65,'library','Cartridge seating and latch');
for name,f0,f1 in [('hatch_open',190,260),('hatch_close',260,140)]:
 t=time(.7); x=env(t,.7,.05,.08)*(.32*sweep(t,f0,f1)+.25*noise(t,220,2100));k=np.maximum(0,t-.54);x+=(t>=.54)*np.exp(-k*42)*.30*noise(t,500,3000);save(name,x,False,'terminal','Motorized hatch with end latch',.44)
for name,f0,f1 in [('capsule_down',340,100),('capsule_up',110,310)]:
 t=time(3);x=env(t,3,.25,.38)*(.25*sweep(t,f0,f1)+(.25+.18*np.sin(np.pi*t/3))*noise(t,220,2500));save(name,x,False,'tube','Pneumatic transit whoosh with direction-specific pitch',.43)
t=time(1);save('reader_unload',env(t,1,.12,.14)*(.28*sweep(t,210,145)+.23*noise(t,400,2200)),False,'brain','Lower reader mechanical loader',.42)
t=time(.7);x=np.zeros(len(t))
for st,f in [(0.02,660),(.19,880),(.37,1100)]:
 k=np.maximum(0,t-st);x+=(t>=st)*np.exp(-k*19)*osc(k,f)*np.minimum(1,k/.015)
save('reader_verify',x,False,'brain','Soft digital checksum confirmation',.26)
t=time(1.1);x=np.zeros(len(t))
for st in [.02,.50]:
 k=np.maximum(0,t-st);x+=(t>=st)*np.exp(-k*8)*np.minimum(1,k/.025)*(.65*osc(k,440)+.25*osc(k,660))
save('fault_notice',x,False,'brain','Subdued warning, one shot on status change',.32)
(ROOT/'audio_manifest.json').write_text(json.dumps({'format':'PCM WAV mono 24000 Hz 16-bit','files':manifest},indent=2))
print(len(manifest),'sounds generated')
