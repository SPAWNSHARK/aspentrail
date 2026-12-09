// Canvas-based game textures: no DOM overlays or external fonts/assets required.
export function drawPanel(canvas,state,kind='bio'){
 const c=canvas.getContext('2d');if(!c)throw Error('2D canvas required');const W=canvas.width,H=canvas.height;c.save();c.scale(W/768,H/432);
 const bg='#0b1820',line='#36515b',muted='#92abb2',ink='#e4eeee',cyan='#72d6db',amber='#e6b579',bad='#f08379';
 const rect=(x,y,w,h,fill,stroke)=>{c.fillStyle=fill;c.fillRect(x,y,w,h);if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w-1,h-1);}};
 const txt=(s,x,y,size=16,color=ink,bold=false)=>{c.font=`${bold?'600':'400'} ${size}px system-ui, sans-serif`;c.fillStyle=color;c.fillText(String(s),x,y);};
 const bar=(x,y,w,p,col=cyan)=>{rect(x,y,w,6,'#263940');rect(x,y,w*Math.max(0,Math.min(1,p)),6,col);};
 const cell=(x,y,label,value,unit='',color=ink)=>{rect(x,y,232,79,'#10232c',line);txt(label,x+12,y+22,13,muted);let v=String(value),size=26;c.font='600 26px system-ui, sans-serif';while(size>14&&c.measureText(v).width>(unit.trim()?155:208)){size--;c.font=`600 ${size}px system-ui, sans-serif`;}while(v.length>1&&c.measureText(v).width>(unit.trim()?155:208))v=v.slice(0,-2)+'…';txt(v,x+12,y+54,size,color,true);if(unit.trim()){const off=c.measureText(v).width;txt(unit,x+20+off,y+54,14,muted);}};
 const h=state.halcyon,a=state.archive;const status=h.status.toUpperCase(),statusColor=h.status==='operational'?cyan:h.status==='critical'?bad:amber;
 rect(0,0,768,432,bg);rect(0,0,768,4,amber);txt('HALCYON  /  '+(kind==='archive'?'MEMORY EXCHANGE':kind==='core'?'CORE SERVICES':'BIOLOGICAL SYSTEMS'),22,34,22,ink,true);txt('SS WAYFARER   •   SIMULATED TELEMETRY',22,55,12,muted);txt(status,600,55,14,statusColor,true);
 if(kind==='archive'){
  cell(22,77,'ACTIVE CODEX',a.codexId??'—','',cyan);cell(268,77,'COMPLETED',a.completed);cell(514,77,'INTEGRITY',a.integrityPercent,'%');
  const rows=[['RETRIEVAL ROBOT',a.robotState.replaceAll('_',' '),a.phaseProgress],['TRANSFER CAPSULE',a.capsuleState,a.capsulePosition],['OPTICAL READER',a.readerState,a.readerState==='verifying'?a.phaseProgress:0]];
  rows.forEach(([l,v,p],i)=>{let y=179+i*54;txt(l,24,y,13,muted);txt(v.toUpperCase(),250,y,15,ink,true);bar(500,y-8,244,p);});
  txt('JOB PROGRESS   '+Math.round(a.progress*100)+'%',24,365,16,cyan,true);bar(24,380,720,a.progress);txt('PHASE: '+a.phase.replaceAll('_',' ')+'  /  QUEUE: '+a.queued,24,412,13,muted);
 }else if(kind==='core'){
  cell(22,77,'PRIMARY PERFUSION',h.primaryPumpActive?'ACTIVE':'OFFLINE','',h.primaryPumpActive?cyan:bad);cell(268,77,'BACKUP PERFUSION',h.backupPerfusionStatus.toUpperCase(),' ',amber);cell(514,77,'PRESSURE',h.perfusionPressureMmHg.toFixed(0),'mmHg');
  cell(22,166,'CORE POWER',state.core.powerStatus.toUpperCase());cell(268,166,'THERMAL LOOP',state.core.thermalStatus.toUpperCase());cell(514,166,'FILTRATION',h.filtrationStatus.toUpperCase());
  txt('UTILITY TRUNK  /  POWER · COOLANT · DATA · PERFUSION',24,290,16,cyan,true);bar(24,306,720,h.coprocessorLoadPercent/100);txt('COPROCESSOR LOAD  '+h.coprocessorLoadPercent.toFixed(0)+'%',24,343,16,ink);txt('CORE ABYSS  /  NO PERSONNEL ACCESS',24,408,15,amber,true);
 }else{
  cell(22,77,'TISSUE TEMPERATURE',h.tissueTemperatureC.toFixed(1),'°C');cell(268,77,'PERFUSATE pH',h.perfusatePH.toFixed(2));cell(514,77,'PERFUSION PRESSURE',h.perfusionPressureMmHg.toFixed(0),'mmHg');cell(22,166,'GLUCOSE',h.glucoseMmolL.toFixed(1),'mmol/L');cell(268,166,'OXYGENATION',h.oxygenationStatus.toUpperCase());cell(514,166,'NEURAL I/O',h.neuralInterfaceStatus.toUpperCase(),' ',h.neuralInterfaceStatus==='online'?cyan:bad);
  rect(22,257,724,124,'#0b2028',line);txt('SYNTHETIC ELECTROPHYSIOLOGY',34,277,12,muted);for(let y=292;y<380;y+=22){c.strokeStyle='#25414b';c.beginPath();c.moveTo(32,y);c.lineTo(734,y);c.stroke();}for(let ch=0;ch<3;ch++){c.strokeStyle=ch===1?amber:cyan;c.lineWidth=1.4;c.beginPath();for(let x=0;x<700;x+=3){const q=x/25+state.time*2.4+ch*2;const amp=h.neuralInterfaceStatus==='offline'?0:1;const v=amp*(3*Math.sin(q*2.3)+2*Math.sin(q*7.7)+10*Math.pow(Math.max(0,Math.sin(q*1.9)),25));const y=299+ch*29-v;x===0?c.moveTo(34+x,y):c.lineTo(34+x,y);}c.stroke();}txt('FILTER: '+h.filtrationStatus.toUpperCase()+'   /   BACKUP: '+h.backupPerfusionStatus.toUpperCase()+'   /   LOAD: '+h.coprocessorLoadPercent.toFixed(0)+'%',24,409,14,muted);
 }c.restore();
}
export function createPanelTexture(THREE,kind='bio',{width=768,height=432,canvasFactory=()=>document.createElement('canvas')}={}){
 const canvas=canvasFactory();canvas.width=width;canvas.height=height;const texture=new THREE.CanvasTexture(canvas);if(THREE.SRGBColorSpace)texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;let last=-Infinity;return {canvas,texture,update(state,force=false){if(force||state.time-last>=.2){drawPanel(canvas,state,kind);texture.needsUpdate=true;last=state.time;}},dispose(){texture.dispose();}};
}
