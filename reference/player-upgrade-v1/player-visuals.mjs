// Pass the game's existing THREE namespace and GLTFLoader instance; no new Three.js import.
export class WayfarerPlayerVisuals {
  static async load({THREE, loader, parent, url = new URL('./assets/wayfarer-player.glb', import.meta.url).href, outfit='uniform'}) {
    const gltf = await loader.loadAsync(url);
    return new WayfarerPlayerVisuals(THREE, gltf, parent, outfit);
  }
  constructor(THREE, gltf, parent, outfit='uniform') {
    this.THREE=THREE; this.model=gltf.scene; this.model.name='WayfarerPlayerVisual';
    this.parts=new Map(); this.bones=new Map();
    this.model.traverse(o=>{
      if(o.userData?.outfit) this.parts.set(o.userData.outfit,o);
      if(o.isBone) this.bones.set(o.name,o);
      if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}
    });
    this.mixer=new THREE.AnimationMixer(this.model); this.actions=new Map();
    for(const clip of gltf.animations) this.actions.set(clip.name,this.mixer.clipAction(clip));
    this.once=new Set(['Jump','Crouch','Sit','StandUp','ConsoleUse','DoorInteract','PickUp','PetCat','TalkGesture','WristComputer','GrabDrink','Wave']);
    this.lock=false; this.current=null; this.firstPerson=false; this.headLook={yaw:0,pitch:0}; this.seated=false; this.crouched=false;
    this.setOutfit(outfit); parent.add(this.model); this.play('Idle');
    this.onFinished=e=>{if(e.action!==this.current)return;this.lock=false;const name=e.action.getClip().name;
      if(name==='Sit'){this.seated=true;this.play('Seated');}else if(name==='StandUp'){this.seated=false;this.play('Idle');}else if(name==='Crouch'){this.crouched=true;}else this.play('Idle');};
    this.mixer.addEventListener('finished',this.onFinished);
  }
  setOutfit(outfit, {helmet=outfit==='eva'}={}) {
    if(!['uniform','explorer','eva'].includes(outfit)) throw Error('Invalid outfit: '+outfit);
    this.outfit=outfit; this.helmet=outfit==='eva'||(outfit==='explorer'&&helmet);
    this.applyVisibility();
  }
  applyVisibility(){
    // First person deliberately hides full exterior model to avoid head/torso clipping.
    // Retain existing first-person hands if game already has them.
    for(const [key,obj] of this.parts){obj.visible=!this.firstPerson&&(key===this.outfit || (key==='face'&&!this.helmet) || (key===this.outfit+'_helmet'&&this.helmet));}
  }
  setFirstPerson(on){this.firstPerson=!!on;this.applyVisibility();}
  setLook(yaw=0,pitch=0){this.headLook={yaw:Math.max(-.65,Math.min(.65,yaw)),pitch:Math.max(-.45,Math.min(.45,pitch))};}
  play(name, fade=.16){const a=this.actions.get(name);if(!a)return false;if(this.current===a&&a.isRunning())return true;
    const previous=this.current; a.reset(); a.enabled=true;a.setEffectiveWeight(1);a.setEffectiveTimeScale(1);
    const once=this.once.has(name);a.setLoop(once?this.THREE.LoopOnce:this.THREE.LoopRepeat,once?1:Infinity);a.clampWhenFinished=once;a.play();
    if(previous&&previous!==a)previous.crossFadeTo(a,fade,false);this.current=a;return true;
  }
  interact(name){if(this.lock||!this.once.has(name))return false;this.lock=true;if(!this.play(name)){this.lock=false;return false;}return true;}
  update(dt,state={}){
    // All movement and collisions remain under the existing game controller.
    if(!this.lock){
      let next='Idle';const speed=Math.abs(state.speed||0);const moving=speed>.05;
      if(state.seated||this.seated)next='Seated';
      else if(state.stair==='up'&&moving)next='StairUp';else if(state.stair==='down'&&moving)next='StairDown';
      else if(state.crouching ?? this.crouched){if(moving)next='CrouchWalk';else if(this.current?.getClip().name==='Crouch')next='Crouch';else next='Crouch';}
      else if(moving) next=state.sprinting?'Run':state.backward?'WalkBack':state.strafe<-.45?'StrafeLeft':state.strafe>.45?'StrafeRight':'Walk';
      // Preserve the clamped crouch pose instead of restarting its animation.
      if(!(next==='Crouch'&&this.current?.getClip().name==='Crouch'))this.play(next);
      if(moving&&this.current&&['Walk','Run','WalkBack','StrafeLeft','StrafeRight','StairUp','StairDown','CrouchWalk'].includes(next)){
        const reference=next==='Run'?3.8:next==='CrouchWalk'?.8:1.45;this.current.setEffectiveTimeScale(Math.max(.65,Math.min(1.8,speed/reference)));
      }
    }
    this.mixer.update(Math.min(Math.max(dt,0),.1));
    const h=this.bones.get('head');if(h){ // Mixer may not animate head in every clip. Set absolutely to prevent drift.
      h.rotation.set(this.headLook.pitch,this.headLook.yaw,0,'YXZ');}
  }
  clearCrouch(){this.crouched=false;if(!this.lock)this.play('Idle');}
  dispose(){this.mixer.removeEventListener('finished',this.onFinished);this.mixer.stopAllAction();this.mixer.uncacheRoot(this.model);this.model.removeFromParent();const geometries=new Set(),materials=new Set(),textures=new Set();this.model.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});for(const m of materials){for(const v of Object.values(m))if(v?.isTexture)textures.add(v);m.dispose();}for(const g of geometries)g.dispose();for(const t of textures)t.dispose();}
}
export function loadOutfitPreference(storage=globalThis.localStorage){try{const v=storage.getItem('wayfarer.player.outfit');return ['uniform','explorer','eva'].includes(v)?v:'uniform';}catch{return 'uniform';}}
export function saveOutfitPreference(outfit,storage=globalThis.localStorage){try{storage.setItem('wayfarer.player.outfit',outfit);}catch{/* storage unavailable */}}
