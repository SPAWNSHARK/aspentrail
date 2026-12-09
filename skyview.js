/* SKY VIEW (Dec 9): the Atrium skylight's true-sky shader (stars, Milky Way, nebula, sun, the last-visited planet + moon) as a shared material, plus a second nearby planet.
   Copied from atrium.js buildSkylightView; used by the Library window. WAYFARER.skyMaterial() -> ShaderMaterial; set material.uniforms.clock.value each frame. */
(function () {
  window.WAYFARER = window.WAYFARER || {};
  window.WAYFARER.skyMaterial = function () {
    var THREE = AFRAME.THREE;
    var NEAR = 'VARKESH'; try { NEAR = (WF_STORE.local.getItem('wf-near') || 'VARKESH').toUpperCase(); } catch (e) {}
    var PCOL = { VARKESH: [0.80, 0.46, 0.28], AURALIS: [0.35, 0.58, 0.78], ORINTH: [0.80, 0.70, 0.50], CRYOVALE: [0.75, 0.88, 0.95], PYRAXIS: [0.85, 0.32, 0.18], MYCELION: [0.45, 0.70, 0.40], NYXARA: [0.45, 0.35, 0.70], 'FERRUM PRIME': [0.62, 0.55, 0.50], THALASSA: [0.25, 0.50, 0.70], VESPERA: [0.85, 0.75, 0.30], SELENITE: [0.50, 0.40, 0.65], 'KHARON FRACTURE': [0.40, 0.25, 0.22] }, pc = PCOL[NEAR] || PCOL.VARKESH;
    var uniforms = { clock: {value:0}, warp: {value:0}, pc: {value: new THREE.Vector3(pc[0], pc[1], pc[2])} };
    var material = new THREE.ShaderMaterial({
      uniforms:uniforms, side:THREE.DoubleSide, depthTest:true, depthWrite:true,
      transparent:false, toneMapped:false, fog:false,
      vertexShader:'varying vec2 uv0; varying vec3 vW; void main(){uv0=uv; vec4 w=modelMatrix*vec4(position,1.0); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:[
        'uniform float clock; uniform float warp; uniform vec3 pc; varying vec2 uv0; varying vec3 vW;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}',
        'float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}',
        'float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7);a*=.5;}return s;}',
        'vec3 starLayer(vec3 d,float sc,float thr,float t){vec3 q=d*sc;vec3 id=floor(q);vec3 f=fract(q)-.5;float hh=h3(id);vec3 off=(vec3(h3(id+1.),h3(id+2.),h3(id+3.))-.5)*.6;float s=step(thr,hh)*(1.-smoothstep(.02,.2,length(f-off)));float tmp=h3(id+9.);vec3 col=mix(vec3(1.,.72,.5),vec3(.7,.82,1.),tmp);float tw=.82+.18*sin(t*2.+hh*60.);return s*col*tw*(.7+1.6*h3(id+5.));}',
        'vec3 sky(vec3 d){',
        ' float ang=clock*.012;float ca=cos(ang),sa=sin(ang);d.xz=mat2(ca,-sa,sa,ca)*d.xz;',
        ' vec3 col=vec3(.004,.007,.018);',
        ' col+=starLayer(d,70.,.985,clock)+starLayer(d,150.,.992,clock)*.8+starLayer(d,300.,.994,clock)*.55;',
        ' vec3 mn=normalize(vec3(.25,.85,.45));float b=dot(d,mn);float band=exp(-b*b*16.);float nz=fbm(d*5.+3.);float dust=smoothstep(.5,.72,fbm(d*9.+7.));',
        ' vec3 c0=normalize(vec3(.65,.25,.72));float core=pow(max(dot(d,c0),0.),5.);',
        ' col+=band*(vec3(.07,.09,.17)+vec3(.30,.26,.36)*nz)*(1.-.7*dust)+band*core*vec3(.95,.72,.5)*.55;',
        ' vec3 nb=normalize(vec3(-.55,.55,-.45));float nm=exp(-pow(dot(d,nb)-.35,2.)*9.)*fbm(d*2.6+vec3(4.,1.,2.));col+=nm*vec3(.05,.32,.38)*.7+nm*nm*vec3(.5,.1,.45)*.6;',
        ' vec3 sd=normalize(vec3(-.62,.42,-.25));float sg=max(dot(d,sd),0.);col+=vec3(1.,.93,.8)*(pow(sg,900.)*3.5+pow(sg,40.)*.25+pow(sg,6.)*.03);',
        ' vec3 pd=normalize(vec3(.18,.64,-.58));float R=.27;vec3 t1=normalize(cross(pd,vec3(0.,1.,0.)));vec3 t2=cross(pd,t1);vec2 p=vec2(dot(d,t1),dot(d,t2))/sin(R);float r2=dot(p,p);float fwd=dot(d,pd);',
        ' vec3 sL=normalize(vec3(dot(sd,t1),dot(sd,t2),dot(sd,pd)));',
        ' if(fwd>0.){ if(r2<1.){vec3 N=vec3(p,sqrt(1.-r2));float lam=clamp(dot(N,sL),0.,1.);float lat=N.y;vec3 sp=N*3.+vec3(clock*.01,0.,0.);float surf=fbm(sp)*.6+.4*fbm(sp*3.);float bands=.5+.5*sin(lat*9.+fbm(sp*2.)*3.);vec3 pcol=pc*(.55+.45*surf)*(.8+.3*bands);float cl=smoothstep(.55,.8,fbm(N*5.+vec3(clock*.03,0.,0.)));pcol=mix(pcol,vec3(.95),cl*.5);float rim=pow(1.-N.z,3.);vec3 lit=pcol*(.03+1.25*lam)+rim*vec3(.35,.55,1.)*(.15+lam*.9);float term=smoothstep(0.,.18,dot(N,sL));lit+=vec3(.9,.45,.2)*pow(max(-dot(N,sL),0.),2.)*.02*rim;col=lit;}',
        '  else {float hl=exp(-(sqrt(r2)-1.)*16.);float dayside=clamp(dot(normalize(vec3(p,.2)),sL)*.5+.5,0.,1.);col+=vec3(.25,.45,1.)*hl*.55*dayside;} }',
        ' vec3 md=normalize(vec3(-.3,.75,.55));float mr=.055;vec3 m1=normalize(cross(md,vec3(0.,1.,0.)));vec3 m2=cross(md,m1);vec2 mp=vec2(dot(d,m1),dot(d,m2))/sin(mr);float mr2=dot(mp,mp);if(dot(d,md)>0.&&mr2<1.){vec3 N=vec3(mp,sqrt(1.-mr2));vec3 ml=normalize(vec3(dot(sd,m1),dot(sd,m2),dot(sd,md)));float lam=clamp(dot(N,ml),0.,1.);col=vec3(.62,.6,.58)*(.85+.3*fbm(N*6.))*(.02+lam);}',
        ' vec3 qd=normalize(vec3(-.55,.5,.55));float qr=.13;vec3 q1=normalize(cross(qd,vec3(0.,1.,0.)));vec3 q2=cross(qd,q1);vec2 qp=vec2(dot(d,q1),dot(d,q2))/sin(qr);float qr2=dot(qp,qp);if(dot(d,qd)>0.&&qr2<1.){vec3 N=vec3(qp,sqrt(1.-qr2));vec3 ql=normalize(vec3(dot(sd,q1),dot(sd,q2),dot(sd,qd)));float lam=clamp(dot(N,ql),0.,1.);float bands=.5+.5*sin(N.y*14.+fbm(N*3.)*2.);vec3 qc=mix(vec3(.35,.55,.78),vec3(.9,.8,.6),bands)*(.04+1.2*lam);float rim=pow(1.-N.z,3.);col=qc+rim*vec3(.25,.4,.8)*.4;}',
        ' return col;}',
        'void main(){',
        'vec3 d=normalize(vW-cameraPosition);',
        'vec3 quiet=sky(d);',
        'float lane=floor(uv0.x*100.);float n=h(vec2(lane,4.));',
        'float z=fract(uv0.y*(3.+n*8.)-clock*(1.3+n*2.5)+n*31.);',
        'float line=pow(max(0.,1.-abs(fract(uv0.x*100.)-.5)*2.),2.2);',
        'float tail=pow(max(0.,1.-z),2.4)*smoothstep(0.,.04,z)+1.2*pow(max(0.,1.-z*14.),2.);',
        'float lane2=floor(uv0.x*43.);float n2=h(vec2(lane2,9.));float z2=fract(uv0.y*(1.6+n2*4.)-clock*(2.+n2*3.)+n2*17.);',
        'float line2=pow(max(0.,1.-abs(fract(uv0.x*43.)-.5)*2.),3.);float tail2=pow(max(0.,1.-z2),2.4)*smoothstep(0.,.04,z2)+1.2*pow(max(0.,1.-z2*14.),2.);',
        'vec3 sc=n2<.7?vec3(.75,.85,1.):n2<.9?vec3(1.):vec3(.55,.7,1.);',
        'vec3 streak=line*tail*(.35+n*.8)*vec3(.75,.85,1.)+line2*tail2*(.5+n2*.8)*sc;',
        'vec3 fast=quiet*(1.-warp)+vec3(.004,.012,.035)*warp+streak*warp*.9;',
        'fast=fast*.9+vec3(.008,.014,.022);gl_FragColor=vec4(fast,1.);}'
      ].join('\n')
    });
    material.name = 'WayfarerSky';
    return material;
  };
})();
