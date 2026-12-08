// Optional adapter. Use existing THREE/GLTFLoader; no second renderer or player controller.
const BASE=new URL('./models/',import.meta.url);
export const CATALOG={sidearm:'pulse-sidearm',rifle:'plasma-carbine',scatter:null,marksman:null,launcher:null,shield:'wrist-shield',cell:'energy-cell'};
const READY={sidearm:'SidearmReady',rifle:'RifleReady',scatter:'RifleReady',marksman:'RifleReady',launcher:'RifleReady',shield:'ShieldHold'};
const ACTION={sidearm:'SidearmPulse',rifle:'RiflePulse',scatter:'RiflePulse',marksman:'RiflePulse',launcher:'RiflePulse',shield:'ShieldRaise'};
// Guns built in code (no model files). Same frame as the GLB guns: grip at the origin, +Y up, muzzle toward +Z.
// Weapon colour scheme (user Dec 8): one hue per gun, used by the HUD ammo ring, the bolts and the glowing parts of the gun.
export const HUE={sidearm:0xff3b3b,rifle:0xff8a1f,scatter:0x38e06a,marksman:0x3d8bff,launcher:0xa65cff};
export function tintGun(scene,id){const h=HUE[id];if(h==null)return;scene.traverse(o=>{if(!o.isMesh)return;for(const m of [].concat(o.material))if(m&&m.name==='glow'&&m.emissive){m.color.setHex(h);m.emissive.setHex(h);}});}
export function buildGun(THREE,id){
 const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.42,metalness:.6},o));
 const glow=HUE[id];
 const dark=mat(0x46555f,{emissive:0x0d1418}),steel=mat(0x8b9ca8,{roughness:.32,emissive:0x151c22}),rubber=mat(0x0c0d0f,{roughness:.8,metalness:.1}),copper=mat(0x9a4a24),lit=mat(glow,{emissive:glow,emissiveIntensity:.9,metalness:.1});lit.name='glow';
 const g=new THREE.Group();g.name='Gun_'+id;
 const add=(geo,m,x,y,z,rx=0)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.rotation.x=rx;o.userData.v8Skip=true;g.add(o);return o;};
 const box=(w,h,d,m,x,y,z,rx)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,rx);
 const tube=(r,len,m,x,y,z,seg=14)=>{const q=new THREE.CylinderGeometry(r,r,len,seg);q.rotateX(Math.PI/2);return add(q,m,x,y,z);};
 const ring=(r,t,m,y,z)=>add(new THREE.TorusGeometry(r,t,6,18),m,0,y,z);
 box(.042,.12,.055,rubber,0,-.02,-.012,.28);
 if(id==='scatter'){
  box(.11,.1,.26,dark,0,.07,.05);box(.075,.025,.2,copper,0,.133,.04);box(.06,.085,.15,dark,0,.045,-.16);box(.07,.11,.035,rubber,0,.04,-.285);
  for(const x of [-.031,.031]){tube(.029,.27,steel,x,.075,.31);ring(.029,.008,copper,.075,.445).position.x=x;tube(.015,.006,lit,x,.075,.447);}
  box(.09,.06,.13,rubber,0,.005,.17);for(const z of [.12,.17,.22])box(.096,.012,.014,copper,0,.005,z);
  for(const x of [-.057,.057])for(const z of [-.01,.035,.08])box(.006,.048,.016,lit,x,.075,z);
 }else if(id==='marksman'){
  box(.062,.085,.3,dark,0,.065,.04);box(.048,.07,.17,dark,0,.045,-.19);box(.056,.105,.03,rubber,0,.037,-.29);box(.036,.11,.058,steel,0,-.02,.095,-.18);
  box(.055,.05,.17,rubber,0,.025,.17);tube(.017,.4,steel,0,.075,.41);tube(.027,.07,dark,0,.075,.62);tube(.011,.006,lit,0,.075,.658);
  for(const z of [-.03,.1])box(.018,.04,.025,steel,0,.125,z);tube(.032,.21,dark,0,.172,.035);tube(.041,.045,dark,0,.172,.155);tube(.034,.008,lit,0,.172,.18);tube(.027,.008,lit,0,.172,-.074);
  for(const x of [-.034,.034])box(.005,.012,.27,lit,x,.072,.05);
  for(const x of [-.026,.026])box(.012,.012,.15,steel,x,.005,.31);
 }else{
  tube(.058,.38,dark,0,.085,.14,18);tube(.07,.06,steel,0,.085,.34,18);tube(.043,.008,lit,0,.085,.374,18);tube(.05,.045,steel,0,.085,-.07,18);tube(.025,.006,lit,0,.085,-.096,18);
  for(const z of [.04,.13,.22]){ring(.063,.009,lit,.085,z);}
  box(.062,.045,.2,steel,0,.018,.06);box(.036,.085,.042,rubber,0,-.03,.15,.1);box(.04,.035,.09,copper,0,.158,.02);box(.01,.026,.01,lit,0,.186,.05);
 }
 return g;
}
export class Armory {
 constructor({THREE,loader,visuals,onChange=()=>{},onPractice=()=>{},storage=globalThis.WF_STORE?.local}){
  Object.assign(this,{THREE,loader,visuals,onChange,onPractice,storage});this.items=new Map();this.active=null;this.practice=false;this.transition=0;this.room='';this.selected='sidearm';
  try{let s=storage?.getItem('wf-armory-selected');if(READY[s])this.selected=s;}catch{}
  this.finished=e=>{if(e.action.getClip().name===this.pending){this.pending=null;this.visuals.lock=false;if(this.active&&this.armed)this.hold();}};
  visuals.mixer.addEventListener('finished',this.finished);
  for(const n of ['WeaponDraw','WeaponHolster','SidearmPulse','RiflePulse','CellSwap','WeaponInspect','ShieldRaise','ShieldLower'])visuals.once.add(n);
 }
 async init(){for(const id of Object.keys(READY)){const g=CATALOG[id]?await this.loader.loadAsync(new URL(CATALOG[id]+'.glb',BASE).href):{scene:buildGun(this.THREE,id)};if(CATALOG[id])g.scene.traverse(o=>{if(o.isMesh)for(const m of [].concat(o.material))if(m&&m.name==='cyan')m.name='glow';});tintGun(g.scene,id);this.items.set(id,g.scene);g.scene.visible=false;const bone=this.visuals.bones.get(id==='shield'?'forearm_L':'hand_R');if(!bone)throw Error('Missing weapon socket');bone.add(g.scene);g.scene.position.set(0,id==='shield'?-.09:-.045,id==='shield'?.05:.035);g.scene.rotation.x=id==='shield'?0:Math.PI/2;}this.onChange(this.snapshot());}
 get armed(){return this.practice||this.room==='field';}
 snapshot(){return {selected:this.selected,active:this.active,practice:this.practice,room:this.room};}
 select(id){if(!READY[id])return false;this.selected=id;try{this.storage?.setItem('wf-armory-selected',id)}catch{}this.onChange(this.snapshot());return true;}
 setRoom(id){this.room=id;this.practice=false;this.holster();}
 setPractice(on){this.practice=this.room==='maint'&&!!on;if(!this.practice)this.holster();this.onChange(this.snapshot());return this.practice;}
 draw(){if(!this.armed||!this.items.has(this.selected))return false;this.holster();this.active=this.selected;this.items.get(this.active).visible=true;this.visuals.lock=false;this.visuals.play('Idle');this.onChange(this.snapshot());return true;}
 hold(){if(!this.active)return;this.visuals.lock=true;this.visuals.play(READY[this.active]);}
 holster(){this.pending=null;for(const x of this.items.values())x.visible=false;this.active=null;this.visuals.lock=false;this.visuals.play('Idle');this.onChange(this.snapshot());}
 animate(name){if(!this.active||!this.armed||this.pending)return false;this.pending=name;this.visuals.lock=true;if(!this.visuals.play(name)){this.pending=null;this.visuals.lock=false;return false;}return true;}
 pulse(){if(!this.animate(ACTION[this.active]))return false;this.onPractice({item:this.active,kind:'virtual-target-effect'});return true;}
 inspect(){return this.animate('WeaponInspect');}
 update(){for(const [id,x] of this.items)x.visible=id===this.active&&this.armed;}
 dispose(){this.holster();this.visuals.mixer.removeEventListener('finished',this.finished);for(const x of this.items.values())x.removeFromParent();this.items.clear();}
}
// Standalone panel, called from existing menubar and equipment terminal. No global menu replacement.
export function openLoadout(armory){document.getElementById('wf-armory-panel')?.remove();const el=document.createElement('section');el.id='wf-armory-panel';el.setAttribute('role','dialog');el.setAttribute('aria-label','Loadout');el.style.cssText='position:fixed;inset:auto 12px 20px;max-width:420px;max-height:80vh;overflow:auto;margin:auto;padding:18px;background:#101b26ee;color:#e3f4ff;border:1px solid #779aac;border-radius:18px;z-index:100;font:15px system-ui;backdrop-filter:blur(18px)';const title=document.createElement('h3');title.textContent='ARMORY / LOADOUT';el.append(title);function button(label,fn){let b=document.createElement('button');b.textContent=label;b.style.cssText='display:block;width:100%;padding:12px;margin:6px 0;background:#213140;color:white;border:1px solid #496372;border-radius:10px;text-align:left';b.onclick=fn;el.append(b);}for(const [id,name] of Object.entries({sidearm:'Pulse Sidearm',rifle:'Plasma Carbine',scatter:'Scatter Blaster',marksman:'Marksman Rifle',launcher:'Arc Launcher',shield:'Wrist Shield'}))button((armory.active===id?'\u25B6 ':'')+name,()=>{globalThis.WF_COMBAT?.equip?globalThis.WF_COMBAT.equip(id):(armory.select(id),armory.draw());el.remove()});button('Close',()=>el.remove());document.body.append(el);return el;}
