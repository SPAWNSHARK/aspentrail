// Optional adapter. Use existing THREE/GLTFLoader; no second renderer or player controller.
const BASE=new URL('./models/',import.meta.url);
export const CATALOG={sidearm:'pulse-sidearm',rifle:'plasma-carbine',baton:'shock-baton',shield:'wrist-shield',cell:'energy-cell'};
const READY={sidearm:'SidearmReady',rifle:'RifleReady',baton:'BatonReady',shield:'ShieldHold'};
const ACTION={sidearm:'SidearmPulse',rifle:'RiflePulse',baton:'BatonSwing',shield:'ShieldRaise'};
export class Armory {
 constructor({THREE,loader,visuals,onChange=()=>{},onPractice=()=>{},storage=globalThis.localStorage}){
  Object.assign(this,{THREE,loader,visuals,onChange,onPractice,storage});this.items=new Map();this.active=null;this.practice=false;this.transition=0;this.room='';this.selected='sidearm';
  try{let s=storage?.getItem('wf-armory-selected');if(READY[s])this.selected=s;}catch{}
  this.finished=e=>{if(e.action.getClip().name===this.pending){this.pending=null;this.visuals.lock=false;if(this.active&&this.armed)this.hold();}};
  visuals.mixer.addEventListener('finished',this.finished);
  for(const n of ['WeaponDraw','WeaponHolster','SidearmPulse','RiflePulse','CellSwap','WeaponInspect','BatonSwing','ShieldRaise','ShieldLower'])visuals.once.add(n);
 }
 async init(){for(const id of Object.keys(READY)){const g=await this.loader.loadAsync(new URL(CATALOG[id]+'.glb',BASE).href);this.items.set(id,g.scene);g.scene.visible=false;const bone=this.visuals.bones.get(id==='shield'?'forearm_L':'hand_R');if(!bone)throw Error('Missing weapon socket');bone.add(g.scene);g.scene.position.set(0,id==='shield'?-.09:-.045,id==='shield'?.05:.035);g.scene.rotation.x=id==='shield'?0:Math.PI/2;}this.onChange(this.snapshot());}
 get armed(){return this.practice||this.room==='field';}
 snapshot(){return {selected:this.selected,active:this.active,practice:this.practice,room:this.room};}
 select(id){if(!READY[id])return false;this.selected=id;try{this.storage?.setItem('wf-armory-selected',id)}catch{}this.onChange(this.snapshot());return true;}
 setRoom(id){this.room=id;this.practice=false;this.holster();}
 setPractice(on){this.practice=this.room==='maint'&&!!on;if(!this.practice)this.holster();this.onChange(this.snapshot());return this.practice;}
 draw(){if(!this.armed||!this.items.has(this.selected))return false;this.holster();this.active=this.selected;this.items.get(this.active).visible=!this.visuals.firstPerson;this.hold();this.onChange(this.snapshot());return true;}
 hold(){if(!this.active)return;this.visuals.lock=true;this.visuals.play(READY[this.active]);}
 holster(){this.pending=null;for(const x of this.items.values())x.visible=false;this.active=null;this.visuals.lock=false;this.visuals.play('Idle');this.onChange(this.snapshot());}
 animate(name){if(!this.active||!this.armed||this.pending)return false;this.pending=name;this.visuals.lock=true;if(!this.visuals.play(name)){this.pending=null;this.visuals.lock=false;return false;}return true;}
 pulse(){if(!this.animate(ACTION[this.active]))return false;this.onPractice({item:this.active,kind:'virtual-target-effect'});return true;}
 inspect(){return this.animate('WeaponInspect');}
 update(){for(const [id,x] of this.items)x.visible=id===this.active&&this.armed&&!this.visuals.firstPerson;}
 dispose(){this.holster();this.visuals.mixer.removeEventListener('finished',this.finished);for(const x of this.items.values())x.removeFromParent();this.items.clear();}
}
// Standalone panel, called from existing menubar and equipment terminal. No global menu replacement.
export function openLoadout(armory){document.getElementById('wf-armory-panel')?.remove();const el=document.createElement('section');el.id='wf-armory-panel';el.setAttribute('role','dialog');el.setAttribute('aria-label','Loadout');el.style.cssText='position:fixed;inset:auto 12px 20px;max-width:420px;margin:auto;padding:18px;background:#101b26ee;color:#e3f4ff;border:1px solid #779aac;border-radius:18px;z-index:100;font:15px system-ui;backdrop-filter:blur(18px)';const title=document.createElement('h3');title.textContent='ARMORY / LOADOUT';el.append(title);function button(label,fn){let b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;padding:12px;margin:6px 0;background:#213140;color:white;border:1px solid #496372;border-radius:10px;text-align:left';b.onclick=fn;el.append(b);}for(const [id,name] of Object.entries({sidearm:'Pulse Sidearm',rifle:'Plasma Carbine',baton:'Shock Baton',shield:'Wrist Shield'}))button(name,()=>{armory.select(id);el.remove();openLoadout(armory)});button('Selected: '+armory.selected,()=>{});if(armory.room==='maint'||armory.room==='field'){if(armory.room==='maint')button('Enable / disable holographic practice',()=>{armory.setPractice(!armory.practice);});button('Draw selected equipment',()=>{armory.draw();el.remove()});}button('Holster',()=>armory.holster());button('Close',()=>el.remove());document.body.append(el);return el;}
