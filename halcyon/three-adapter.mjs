import {PHASES} from './system.mjs';
// Pass the game's existing THREE namespace and loaded GLTF objects. No second Three.js dependency.
const requireNode=(root,name)=>{const n=root.getObjectByName(name);if(!n)throw Error(`Missing GLB anchor: ${name}`);return n;};
const smooth=t=>t*t*(3-2*t);
function makePoser(THREE,gltf){
 const root=gltf.scene,clips=new Map(gltf.animations.map(c=>[c.name,c])),tracks=new Map(),base=new Map();
 for(const clip of clips.values()){
  tracks.set(clip.name,clip.tracks.map(track=>{const dot=track.name.lastIndexOf('.'),name=track.name.slice(0,dot),prop=track.name.slice(dot+1);const node=requireNode(root,name);if(!['position','quaternion','scale'].includes(prop))throw Error('Unsupported transform track '+track.name);if(!base.has(track.name))base.set(track.name,{node,prop,value:node[prop].clone()});return {node,prop,sample:track.createInterpolant(),key:track.name};}));
 }
 const reset=()=>{for(const {node,prop,value} of base.values())node[prop].copy(value);};
 const pose=(name,progress,blend=false)=>{const clip=clips.get(name);if(!clip)throw Error('Missing clip '+name);for(const t of tracks.get(name)){const value=t.sample.evaluate(clip.duration*Math.max(0,Math.min(1,progress)));const dest=t.node[t.prop];const alpha=blend?Math.min(1,progress*8):1;if(t.prop==='quaternion'){const q=new THREE.Quaternion().fromArray(value);dest.slerp(q,alpha);}else{const v=new THREE.Vector3().fromArray(value);dest.lerp(v,alpha);}}};
 return {reset,pose,clips};
}
/** Single archive lane. All models must be loaded and placed in the same world coordinate space.
 * path: optional THREE.Curve in world coordinates from upper to lower capsule origin.
 * onPhase: optional callback for spatial sound or other game hooks. No render loop is created.
 */
export function createArchiveAdapter(THREE,{robot,shelf,codex,capsule,upper,lower,reader,path,onPhase=()=>{},codexOffset=[0,0,0]}){
 const r=makePoser(THREE,robot),u=makePoser(THREE,upper),l=makePoser(THREE,lower);
 for(const p of PHASES){if(p.robot&&!r.clips.has(p.robot))throw Error('Missing robot clip '+p.robot);if(p.hatch&&!(p.hatch[0]==='upper'?u:l).clips.has(p.hatch[1]))throw Error('Missing hatch clip '+p.hatch[1]);}
 const anchors={robot:requireNode(robot.scene,'cartridge_socket'),shelf:requireNode(shelf.scene,'live_slot'),payload:requireNode(capsule.scene,'payload_socket'),reader:requireNode(reader.scene,'codex_dock')};
 const ud=requireNode(upper.scene,'capsule_dock'),ld=requireNode(lower.scene,'capsule_dock');
 const motion={robot_to_payload:['robot','payload'],payload_to_reader:['payload','reader'],reader_to_payload:['reader','payload'],payload_to_robot:['payload','robot'],robot_to_shelf:['robot','shelf']};
 const p0=new THREE.Vector3(),p1=new THREE.Vector3(),pos=new THREE.Vector3(),q0=new THREE.Quaternion(),q1=new THREE.Quaternion(),quat=new THREE.Quaternion(),parentQ=new THREE.Quaternion(),offset=new THREE.Vector3(...codexOffset);
 function placeWorld(node,p,q){if(node.parent){node.parent.updateWorldMatrix(true,false);node.position.copy(node.parent.worldToLocal(p.clone()));node.parent.getWorldQuaternion(parentQ);node.quaternion.copy(parentQ.invert().multiply(q));}else{node.position.copy(p);node.quaternion.copy(q);}node.updateWorldMatrix(false,true);}
 function anchorPose(node,p,q){node.updateWorldMatrix(true,false);node.getWorldPosition(p);node.getWorldQuaternion(q);}
 let previous='';
 return {update(state){const a=state.archive,k=a.phaseIndex,t=a.phaseProgress;const signature=`${a.jobId}:${k}`;if(signature!==previous){onPhase(a.phase,state);previous=signature;}
  r.reset();u.reset();l.reset();
  if(k<0){r.pose('robot_idle',(state.time%3)/3);u.pose('terminal_close',1);l.pose('terminal_close',1);}else{
   // Reconstruct the current pose from completed clips; this also survives culled frames and room reloads.
   for(let i=0;i<=k;i++){const p=PHASES[i],v=i===k?t:1;if(p.robot)r.pose(p.robot,v,i===k);if(p.hatch)(p.hatch[0]==='upper'?u:l).pose(p.hatch[1],v,i===k);}
  }
  const f=smooth(a.capsulePosition);anchorPose(ud,p0,q0);anchorPose(ld,p1,q1);if(path){path.getPointAt(f,pos);}else{pos.copy(p0).lerp(p1,f);}quat.copy(q0).slerp(q1,f);placeWorld(capsule.scene,pos,quat);
  const ends=motion[a.motion];if(ends){anchorPose(anchors[ends[0]],p0,q0);anchorPose(anchors[ends[1]],p1,q1);pos.copy(p0).lerp(p1,smooth(t));quat.copy(q0).slerp(q1,smooth(t));}else{anchorPose(anchors[a.owner],pos,quat);}
  pos.add(offset.clone().applyQuaternion(quat));placeWorld(codex.scene,pos,quat);
 },dispose(){/* scene ownership remains with the game */}};
}
export function createMachineryAdapter(THREE,{primaryPump,backupPump,coreRing}={}){
 const make=(g,name)=>g?{poser:makePoser(THREE,g),name,progress:0}:null;
 const p=make(primaryPump,'pump_cycle'),b=make(backupPump,'pump_cycle'),r=make(coreRing,'core_rotate');
 let last=null;return {update(state){const dt=last===null?0:Math.min(.25,Math.max(0,state.time-last));last=state.time;for(const [o,run] of [[p,state.halcyon.primaryPumpActive],[b,state.halcyon.backupPumpActive],[r,true]]){if(!o)continue;if(run)o.progress=(o.progress+dt/o.poser.clips.get(o.name).duration)%1;o.poser.reset();o.poser.pose(o.name,o.progress);}},dispose(){}};
}
