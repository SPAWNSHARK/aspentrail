// Pure deterministic simulation. All physiology is fictional game telemetry.
const S = (name,seconds,robot=null,hatch=null,owner='shelf',motion=null)=>({name,seconds,robot,hatch,owner,motion});
export const PHASES=Object.freeze([
 S('scan',2,'robot_scan'), S('reach_shelf',1,'robot_extend'), S('grasp',.35,'gripper_close'),
 S('withdraw',1,'robot_retract',null,'robot'), S('to_terminal',1.4,'robot_transfer',null,'robot'),
 S('open_upper',.7,null,['upper','terminal_open'],'robot'), S('release_upper',.35,'gripper_open',null,'robot'),
 S('load_upper',.8,null,null,'robot','robot_to_payload'), S('close_upper',.7,null,['upper','terminal_close'],'payload'),
 S('descend',3,null,null,'payload','down'), S('open_lower',.7,null,['lower','terminal_open'],'payload'),
 S('unload_reader',1,null,null,'payload','payload_to_reader'), S('verify',3,null,null,'reader'),
 S('reload_lower',1,null,null,'reader','reader_to_payload'), S('close_lower',.7,null,['lower','terminal_close'],'payload'),
 S('ascend',3,null,null,'payload','up'), S('reopen_upper',.7,null,['upper','terminal_open'],'payload'),
 S('receive_upper',.8,null,null,'payload','payload_to_robot'), S('regrasp',.35,'gripper_close',null,'robot'),
 S('seal_upper',.7,null,['upper','terminal_close'],'robot'), S('return_shelf',1.4,'robot_return',null,'robot'),
 S('reach_return',1,'robot_extend',null,'robot'), S('release_shelf',.35,'gripper_open',null,'robot'),
 S('reshelve',.6,null,null,'robot','robot_to_shelf'), S('rest',1,'robot_retract')
]);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class HalcyonSystem {
 constructor({seed=1240,idleRange=[3,9],auto=true}={}){
  if(!Array.isArray(idleRange)||idleRange.length!==2||!idleRange.every(Number.isFinite)||idleRange[0]<0||idleRange[1]<idleRange[0])throw Error('Invalid idleRange');
  this.seed=seed>>>0;this.idleRange=idleRange;this.auto=auto;this.time=0;this.elapsed=0;this.phase=-1;this.serial=0;this.completed=0;this.job=null;this.queue=[];this.faults={primaryPump:false,backupPump:false,filter:false,neural:false};this.pressure=80;this.temp=37;this.ph=7.4;this.glucose=5.2;this.idle=this.pause();
 }
 rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296;}
 pause(){return this.idleRange[0]+this.rand()*(this.idleRange[1]-this.idleRange[0]);}
 request(id){if(this.queue.length>=8)throw Error('Archive queue full');this.queue.push(String(id).slice(0,48));}
 setFault(key,value){if(!Object.hasOwn(this.faults,key))throw Error('Unknown fault '+key);this.faults[key]=Boolean(value);}
 start(){this.phase=0;this.elapsed=0;this.job={id:++this.serial,codex:this.queue.shift()??`HX-${String(this.serial).padStart(4,'0')}`};}
 advance(dt){if(!Number.isFinite(dt)||dt<0)throw Error('dt must be finite and nonnegative'); // cap catch-up after tab suspension
  let left=Math.min(dt,.25);while(left>1e-8){const h=Math.min(left,.05);left-=h;this.time+=h;this.physiology(h);let remain=h;
   while(remain>1e-8){if(this.phase<0){if(this.queue.length){this.start();continue;} if(!this.auto)break;const take=Math.min(remain,Math.max(0,this.idle-this.elapsed));this.elapsed+=take;remain-=take;if(this.elapsed>=this.idle-1e-8){this.start();continue;}break;}
    const p=PHASES[this.phase];const take=Math.min(remain,p.seconds-this.elapsed);this.elapsed+=take;remain-=take;
    if(this.elapsed>=p.seconds-1e-8){this.elapsed=0;this.phase++;if(this.phase===PHASES.length){this.phase=-1;this.completed++;this.job=null;this.idle=this.pause();}}}
  }return this.snapshot();
 }
 physiology(dt){const f=this.faults;const pump=f.primaryPump?(f.backupPump?0:1):1;const relax=(v,target,k)=>v+(target-v)*(1-Math.exp(-dt*k));this.pressure=relax(this.pressure, pump?80+1.6*Math.sin(this.time*.8):28,.65);this.temp=relax(this.temp,37+(!pump ? .9 : 0)+.08*Math.sin(this.time*.25),.1);this.ph=relax(this.ph,f.filter?7.13:7.4,.13);this.glucose=relax(this.glucose,pump?5.2:3.3,.09);}
 snapshot(){const p=PHASES[this.phase],f=this.faults,t=this.time,progress=p?clamp(this.elapsed/p.seconds,0,1):0;const index=this.phase;
  const capsulePosition=index<0||index<9?0:index===9?progress:index<15?1:index===15?1-progress:0;
  const status=f.primaryPump&&f.backupPump?'critical':Object.values(f).some(Boolean)?'degraded':'operational';
  return {simulationOnly:true,time:t,halcyon:{status,tissueTemperatureC:this.temp,perfusatePH:this.ph,perfusionPressureMmHg:this.pressure,glucoseMmolL:this.glucose,oxygenationStatus:status==='critical'?'low':'nominal',filtrationStatus:f.filter?'degraded':'nominal',neuralInterfaceStatus:f.neural?'offline':'online',backupPerfusionStatus:f.primaryPump?(f.backupPump?'failed':'active'):(f.backupPump?'unavailable':'standby'),coprocessorLoadPercent:clamp(32+9*Math.sin(t*.7)+(p?.name==='verify'?35:0),0,100),primaryPumpActive:!f.primaryPump,backupPumpActive:f.primaryPump&&!f.backupPump},archive:{integrityPercent:100,jobId:this.job?.id??null,codexId:this.job?.codex??null,phase:p?.name??'idle',phaseIndex:index,phaseProgress:progress,robotState:p?.robot??'idle',capsuleState:p?.motion==='down'?'descending':p?.motion==='up'?'ascending':'docked',readerState:p?.name==='verify'?'verifying':'idle',progress:p?(index+progress)/PHASES.length:0,completed:this.completed,queued:this.queue.length,owner:p?.owner??'shelf',motion:p?.motion??null,capsulePosition,upperOpen:index>=6&&index<=7||index>=17&&index<=18,lowerOpen:index>=11&&index<=13,hatch:p?.hatch??null},core:{powerStatus:'nominal',thermalStatus:status==='critical'?'elevated':'nominal'}};
 }
}
