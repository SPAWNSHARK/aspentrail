// v0.3 companion. Uses the game's existing AudioContext if supplied. No automatic audio playback.
export const PHASE_AUDIO=Object.freeze({
 scan:['servo_scan','library'],reach_shelf:['servo_reach','library'],grasp:['gripper','library'],withdraw:['servo_reach','library'],to_terminal:['servo_transfer','library'],open_upper:['hatch_open','library'],release_upper:['gripper','library'],load_upper:['codex_dock','library'],close_upper:['hatch_close','library'],descend:['capsule_down','tube'],open_lower:['hatch_open','brain'],unload_reader:['reader_unload','brain'],verify:['reader_verify','brain'],reload_lower:['reader_unload','brain'],close_lower:['hatch_close','brain'],ascend:['capsule_up','tube'],reopen_upper:['hatch_open','library'],receive_upper:['codex_dock','library'],regrasp:['gripper','library'],seal_upper:['hatch_close','library'],return_shelf:['servo_transfer','library'],reach_return:['servo_reach','library'],release_shelf:['gripper','library'],reshelve:['codex_dock','library'],rest:['servo_reach','library']
});
const LOOPS={library_air:['library',.19],perfusion_pump:['brain',.22],coolant_flow:['brain',.13],core_abyss:['core',.24]};
const CUES=[...new Set([...Object.values(PHASE_AUDIO).map(x=>x[0]),'fault_notice'])];
export const DEFAULT_MIX=Object.freeze({library:{library:1,brain:.16,core:.05,tube:.65},brain:{library:.20,brain:1,core:.70,tube:.70},elsewhere:{library:0,brain:0,core:0,tube:0}});
const clamp=(n)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
export function loopLevel(name,state,mix){const [zone,gain]=LOOPS[name];return gain*clamp(mix[zone])*(name==='perfusion_pump'&&!(state.halcyon.primaryPumpActive||state.halcyon.backupPumpActive)?0:1);}
export function createAudioController({context,baseURL=new URL('./audio/',import.meta.url),destination,fetcher=globalThis.fetch,volume=.65,mix=DEFAULT_MIX}={}){
 const ctx=context??new (globalThis.AudioContext??globalThis.webkitAudioContext)();const owns=!context;const master=ctx.createGain();master.gain.value=0;master.connect(destination??ctx.destination);const buffers=new Map(),loops=new Map(),active=new Set();let ready=false,enabled=false,paused=false,disposed=false,last=null,lastStatus=null,room='elsewhere',vol=clamp(volume),loading;
 const zones=Object.fromEntries(['library','brain','core','tube'].map(z=>{const node=ctx.createGain();node.gain.value=0;node.connect(master);return [z,node];}));
 const fade=(g,value)=>{const now=ctx.currentTime;g.cancelScheduledValues(now);g.setTargetAtTime(value,now,.08);};
 const syncMaster=()=>fade(master.gain,enabled&&!paused?vol:0);
 const currentMix=()=>mix[room]??mix.elsewhere??DEFAULT_MIX.elsewhere;
 const syncZones=()=>{for(const [z,node] of Object.entries(zones))fade(node.gain,clamp(currentMix()[z]));};
 function stopCues(){for(const s of active){try{s.stop();}catch{} }active.clear();}
 function play(name,zone){if(!ready||!enabled||paused||ctx.state!=='running'||!clamp(currentMix()[zone]))return;if(active.size>=6)return;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffers.get(name);g.gain.value=name==='fault_notice'?.24:.38;s.connect(g);g.connect(zones[zone]);active.add(s);s.onended=()=>{active.delete(s);s.disconnect();g.disconnect();};s.start();}
 return {
  async preload(){if(disposed)throw Error('Audio disposed');if(ready)return;if(!loading)loading=Promise.all([...Object.keys(LOOPS),...CUES].map(async name=>{const response=await fetcher(new URL(name+'.wav',baseURL));if(!response.ok)throw Error('Audio fetch failed: '+name);const buffer=await ctx.decodeAudioData(await response.arrayBuffer());return [name,buffer];})).then(entries=>{if(disposed)throw Error('Audio disposed');for(const [n,b] of entries)buffers.set(n,b);ready=true;}).catch(e=>{loading=null;throw e;});return loading;},
  // Invoke from a real pointer/touch user gesture. Retry after interruptions if necessary.
  async enable(){if(disposed)throw Error('Audio disposed');await ctx.resume();if(disposed)return;await this.preload();if(disposed)return;for(const name of Object.keys(LOOPS)){if(loops.has(name))continue;const s=ctx.createBufferSource(),g=ctx.createGain();s.buffer=buffers.get(name);s.loop=true;g.gain.value=0;s.connect(g);g.connect(master);s.start(0);loops.set(name,{s,g});}enabled=true;last=null;lastStatus=null;syncMaster();syncZones();},
  setRoom(name){if(room===name)return;room=name;syncZones();if(name==='elsewhere')stopCues();},
  setVolume(value){vol=clamp(value);syncMaster();},
  setPaused(value){value=Boolean(value);if(value===paused)return;paused=value;if(paused)stopCues();last=null;lastStatus=null;syncMaster();},
  update(state){if(disposed||!enabled||paused)return;const a=state.archive,h=state.halcyon;const signature=`${a.jobId}:${a.phase}`;for(const [name,entry] of loops){const target=loopLevel(name,state,currentMix());if(Math.abs((entry.target??-1)-target)>.001){entry.target=target;fade(entry.g.gain,target);}}
   // No replay when entering mid-phase, after pause, or after a skipped update.
   if(last!==null&&last!==signature&&a.phaseProgress<.5){const cue=PHASE_AUDIO[a.phase];if(cue)play(...cue);}last=signature;
   if(lastStatus!==null&&lastStatus!==h.status&&h.status!=='operational')play('fault_notice','brain');lastStatus=h.status;
  },
  dispose(){if(disposed)return;disposed=true;enabled=false;stopCues();for(const {s,g} of loops.values()){try{s.stop();}catch{}s.disconnect();g.disconnect();}loops.clear();for(const node of Object.values(zones))node.disconnect();master.disconnect();buffers.clear();if(owns)ctx.close().catch(()=>{});}
 };
}
