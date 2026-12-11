/* Cyclon hero: live night sea (WebGL2) + ship. Static frame if reduced motion. */
(() => {
  const host = document.querySelector('.hero .sea');
  if (!host) return;
  const cg = host.querySelector('.seagl'), co = host.querySelector('.seaov');
  const gl = cg.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  const x = co.getContext('2d');
  const FS = "#version 300 es\nprecision highp float;\nuniform vec2 R;uniform float T;uniform vec3 C;uniform vec3 F;uniform vec3 RT;uniform vec3 UP;uniform float FOC;\nuniform vec4 L1;uniform vec4 L2;uniform float GLOW;uniform vec3 GP;uniform float BIO;uniform float FADE;\nout vec4 o;\nconst vec3 MD=normalize(vec3(.42,.20,1.));\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\nfloat fbm(vec2 p,int oc){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){if(i>=oc)break;s+=a*n2(p);p=m*p;a*=.5;}return s;}\nvec3 flashL(vec3 rd,vec4 L){ // distant lightning lighting clouds around direction L.xy (azimuth x, elev y), L.z intensity\n  vec3 ld=normalize(vec3(L.x,L.y,1.));float a=max(dot(rd,ld),0.);return vec3(.75,.82,1.)*L.z*(pow(a,40.)*4.+pow(a,6.)*.6);}\nvec3 sky(vec3 rd,int oc){\n  float y=max(rd.y,0.);\n  vec3 col=mix(vec3(.022,.036,.075),vec3(.003,.006,.016),pow(y,.45));\n  col+=vec3(.03,.045,.08)*exp(-y*9.);\n  float md=max(dot(rd,MD),0.);\n  col+=vec3(.35,.42,.6)*pow(md,22.)*.45+vec3(.2,.26,.4)*pow(md,4.)*.06;\n  vec3 fl=flashL(rd,L1)+flashL(rd,L2);\n  if(rd.y>0.003){\n    vec2 cp=rd.xz/(rd.y+.06)*1.6+vec2(T*.035,T*.012);\n    float d=fbm(cp,oc);float d2=fbm(cp*2.1+3.,max(oc-2,2));\n    float cov=smoothstep(.42,.78,d*.85+d2*.3);\n    float edge=smoothstep(.2,.0,abs(d-.6))*.4;\n    vec3 cc=mix(vec3(.008,.012,.024),vec3(.07,.09,.15),clamp((d2-.3)*1.4,0.,1.))*(.6+1.1*pow(md,3.));\n    cc+=vec3(.45,.52,.7)*pow(md,10.)*edge;\n    cc+=fl*1.2*(.4+d);\n    float horizonFade=smoothstep(0.,.25,rd.y);\n    col=mix(col,cc,cov*mix(.6,.95,horizonFade));\n    // moon disc through thin cloud\n    float disc=smoothstep(.99955,.9997,md);col+=vec3(.92,.95,1.)*disc*(1.-cov*.85);\n    // stars\n    vec2 sp=rd.xz/(rd.y+.2)*180.;vec2 cid=floor(sp),cf=fract(sp)-.5;float st=step(.9975,h21(cid))*smoothstep(.22,.0,length(cf))*(1.-cov)*smoothstep(.05,.3,rd.y);col+=vec3(.8,.85,1.)*st*(.5+.5*sin(T*2.+h21(cid)*40.));\n  }\n  col+=fl*.25;\n  return col;\n}\nvec2 wv(vec2 p,float dist,out float h){ // returns gradient\n  vec2 g=vec2(0);h=0.;float a=.22,w=.55,s=1.;\n  for(int i=0;i<7;i++){\n    float an=float(i)*1.7+.4;vec2 d=vec2(cos(an),sin(an)*.6+.4);d=normalize(d);\n    float k=w;float ph=dot(d,p)*k+T*sqrt(9.8*k)*.55+float(i)*2.1;\n    float fade=exp(-dist*k*.004);\n    h+=a*sin(ph)*fade;g+=a*k*cos(ph)*d*fade;\n    a*=.72;w*=1.42;\n  }\n  float nn=n2(p*1.3+T*.25)-.5,nn2=n2(p*1.3+vec2(.07,0)+T*.25)-.5,nn3=n2(p*1.3+vec2(0,.07)+T*.25)-.5;\n  g+=vec2(nn2-nn,nn3-nn)/.07*.05*exp(-dist*.02);\n  return g;\n}\nvoid main(){\n  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;\n  vec3 rd=normalize(F*FOC+RT*uv.x+UP*uv.y);\n  vec3 col;\n  if(rd.y>-.0008){col=sky(rd,5);}\n  else{\n    float t=-C.y/rd.y;vec3 p=C+rd*t;float h;\n    vec2 g=wv(p.xz,t,h);\n    vec3 n=normalize(vec3(-g.x,1.,-g.y));\n    vec3 r=reflect(rd,n);r.y=abs(r.y)+.002;\n    float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);\n    vec3 refl=sky(r,3);\n    vec3 deep=vec3(.001,.004,.01)+vec3(.004,.014,.028)*max(h+.15,0.);\n    col=mix(deep,refl,fr);\n    // moon glitter\n    float sp=pow(max(dot(r,MD),0.),900.)*7.+pow(max(dot(r,MD),0.),90.)*.25;col+=vec3(.85,.9,1.)*sp;\n    // AI light glitter + column\n    vec3 gd=GP-p;float gl=length(gd);gd/=gl;float gs=pow(max(dot(r,gd),0.),300.)*14.+pow(max(dot(r,gd),0.),25.)*.25;\n    col+=vec3(.55,.72,1.)*gs*GLOW*min(60./gl,1.);\n    col+=(flashL(r,L1)+flashL(r,L2))*.5*fr;\n    // bioluminescence\n    if(BIO>0.){float b=n2(p.xz*2.5-T*.6);float b2=n2(p.xz*7.+T);float lines=smoothstep(.62,.8,b)*smoothstep(.3,.9,b2);\n      float toward=exp(-length(p.xz-GP.xz)*.02);col+=vec3(.15,.55,1.)*lines*BIO*(.9+2.*toward)*exp(-t*.006);}\n    float fog=1.-exp(-t*.0018);col=mix(col,sky(normalize(vec3(rd.x,.002,rd.z)),3)*.9,fog);\n  }\n  col*=FADE;\n  col=col/(1.+col*.25);col=pow(col,vec3(.5));col=mix(col,col*col*(3.-2.*col),.35);col*=vec3(.88,.95,1.08);\n  o=vec4(col,1.);\n}";
  const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return[a[0]/l,a[1]/l,a[2]/l]};
  let W=0,H=0,CAM,FW,RTv,UPv,FOC=1.55,SHIP=[0,0,70],prog=null,U=()=>null;
  function proj(P){const d=sub(P,CAM);const z=dot(d,FW);if(z<=.1)return null;return[W/2+dot(d,RTv)/z*FOC*H,H/2-dot(d,UPv)/z*FOC*H,FOC*H/z]}
  const glowS=(()=>{const g=document.createElement('canvas');g.width=g.height=256;const c=g.getContext('2d');const r=c.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(220,235,255,1)');r.addColorStop(.15,'rgba(150,190,255,.6)');r.addColorStop(.5,'rgba(90,140,255,.12)');r.addColorStop(1,'rgba(90,140,255,0)');c.fillStyle=r;c.fillRect(0,0,256,256);return g})();
function glow(px,py,r,a){if(a<=0||r<=0)return;x.save();x.globalCompositeOperation='lighter';x.globalAlpha=cl(a);x.drawImage(glowS,px-r,py-r,r*2,r*2);x.restore()}
function reflGlow(px,py,r,a,t){ // stretched shimmering reflection
  if(a<=0)return;x.save();x.globalCompositeOperation='lighter';for(let i=0;i<14;i++){const yy=py+i*r*.22;const w=r*(.5+.5*Math.sin(t*6+i*1.9))*(1-i/16);x.globalAlpha=cl(a)*(1-i/14)*.5;x.drawImage(glowS,px-w+Math.sin(t*3+i)*r*.08,yy-r*.08,w*2,r*.16)}x.restore()}
function shipPts(t){const roll=Math.sin(t*1.1)*.035,pitch=Math.sin(t*.8+1)*.02,heave=Math.sin(t*.9)*.18;return{roll,pitch,heave}}
function W2(px,py,b,m){ // ship-local to world -> screen
  const c=Math.cos(m.roll),s=Math.sin(m.roll);const lx=px,ly=py*c,lz=py*s;return proj([SHIP[0]+lx,SHIP[1]+ly+m.heave,SHIP[2]+lz])}
function drawShip(t,ai,lantern,alpha){
  // Ancient galley (bow and ram on the left, curled stern on the right), crewless.
  const m=shipPts(t);const P=(a,b)=>W2(a,b,0,m);
  const base=P(0,0);if(!base)return null;const s=base[2];
  const path=(cmds)=>{x.beginPath();cmds.forEach(c=>{const p=P(c[1],c[2]);if(c[0]==='M')x.moveTo(p[0],p[1]);else if(c[0]==='L')x.lineTo(p[0],p[1]);else{const q=P(c[3],c[4]);x.quadraticCurveTo(p[0],p[1],q[0],q[1])}})};
  const line=(a,b,c,d,w,col)=>{const p=P(a,b),q=P(c,d);x.strokeStyle=col;x.lineWidth=Math.max(.6,w*s);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke()};
  x.save();x.globalAlpha=alpha;x.lineCap='round';x.lineJoin='round';
  // ---- hull
  path([['M',-12.6,.1],['L',-10.6,.55],['Q',-10.4,.8,-10.1,1.2],['Q',-10.2,2.8,-11.2,4.15],['L',-10.65,4.25],['Q',-9.85,3.0,-9.6,2.0],
        ['Q',0,1.7,8.6,2.2],['Q',9.6,2.6,10.0,4.6],['L',10.6,4.8],['Q',11.5,2.6,10.6,1.2],['Q',2,-.85,-8.5,-.45],['Q',-11,-.2,-12.6,.1]]);
  const hb=P(0,2),hl=P(0,-.6);const hg=x.createLinearGradient(0,hb[1],0,hl[1]);hg.addColorStop(0,'#1a2236');hg.addColorStop(.3,'#0a0e18');hg.addColorStop(1,'#030409');x.fillStyle=hg;x.fill();
  x.strokeStyle='rgba(120,145,195,.35)';x.lineWidth=Math.max(.7,.05*s);x.stroke();
  // painted bands along the hull (meander hint)
  x.save();x.clip();
  for(const [y0,col] of [[1.55,'rgba(122,167,255,.16)'],[.95,'rgba(122,167,255,.10)']]){path([['M',-10.5,y0],['Q',0,y0-.35,9.8,y0+.25],['L',9.8,y0+.55],['Q',0,y0-.05,-10.5,y0+.3]]);x.fillStyle=col;x.fill()}
  x.strokeStyle='rgba(160,190,240,.22)';x.lineWidth=Math.max(.6,.04*s);x.beginPath();
  for(let k=0;k<40;k++){const u=-9.6+k*.48,yb=1.62-.35*(1-Math.pow((u+.4)/10.2,2))*.6;const a=P(u,yb),b=P(u+.24,yb+.18),c=P(u+.48,yb);k?x.lineTo(a[0],a[1]):x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(c[0],c[1])}x.stroke();
  x.restore();
  // the eye on the bow — glows: the agent watches the sea
  const e=P(-9.35,.95),er=.42*s;x.fillStyle='rgba(225,235,250,.85)';x.beginPath();x.ellipse(e[0],e[1],er*1.25,er*.72,0,0,7);x.fill();
  x.fillStyle='#0a1430';x.beginPath();x.arc(e[0],e[1],er*.5,0,7);x.fill();x.fillStyle='#7ff2ff';x.beginPath();x.arc(e[0],e[1],er*.24,0,7);x.fill();glow(e[0],e[1],er*3.2,.45+.15*Math.sin(t*2));
  // ---- oars over the hull side: a slow rowing stroke, blades dipping at the waterline
  const ph=t*1.35,dip=Math.max(0,Math.cos(ph));
  for(let i=0;i<7;i++){const ox=-6.4+i*1.85,oy=1.25,bx=ox+2.4+Math.sin(ph)*1.1,by=.05+(1-dip)*.55;
    line(ox,oy,bx,by,.17,'#1a2133');line(ox,oy+.07,bx,by+.07,.06,'rgba(170,195,240,.55)');const op=P(ox,oy);x.fillStyle='#04060c';x.beginPath();x.arc(op[0],op[1],.16*s,0,7);x.fill();
    const b0=P(bx-.15,by+.25),b1=P(bx+.5,by-.05);x.strokeStyle='#1d2538';x.lineWidth=Math.max(1,.36*s);x.beginPath();x.moveTo(b0[0],b0[1]);x.lineTo(b1[0],b1[1]);x.stroke();
    if(dip>.6){const w=P(bx+.2,0);x.fillStyle=`rgba(200,220,250,${.22*dip})`;x.beginPath();x.ellipse(w[0],w[1],.7*s,.12*s,0,0,7);x.fill()}}
  // ram highlight
  line(-12.5,.15,-10.6,.6,.06,'rgba(170,195,235,.5)');
  // stern scroll (curls forward over the deck) with dotted ornament
  x.strokeStyle='#0b101c';x.lineWidth=Math.max(1.2,.42*s);x.beginPath();
  for(let k=0;k<=24;k++){const a=-.2+k/24*3.6,r=.8*(1-k/24*.55),p=P(10.0-Math.sin(a)*r,4.75+(1-Math.cos(a))*r*.8);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.stroke();
  x.strokeStyle='rgba(150,175,225,.45)';x.lineWidth=Math.max(.6,.06*s);x.stroke();
  for(let k=0;k<9;k++){const p=P(10.25+(k%3)*.28-.1,2.3+Math.floor(k/3)*.65);x.fillStyle='rgba(200,215,245,.35)';x.beginPath();x.arc(p[0],p[1],.07*s,0,7);x.fill()}
  // bow post top ornament
  const bp=P(-10.95,4.25);x.fillStyle='#0b101c';x.beginPath();x.arc(bp[0],bp[1],.22*s,0,7);x.fill();
  // deck lattice rail
  line(-8.6,3.05,3.4,2.85,.07,'rgba(140,165,210,.45)');
  for(let k=0;k<=12;k++){const u=-8.6+k*1.0;line(u,2.0-.0015*u*u,u,3.05-.017*(u+8.6),.05,'rgba(120,145,195,.4)')}
  for(let k=0;k<12;k++){const u=-8.6+k*1.0;line(u,2.05,u+1,2.98-.017*(u+9.6),.035,'rgba(120,145,195,.22)')}
  // steering oar
  line(8.2,2.7,9.9,-.05,.2,'#0b1020');const so=P(9.55,.4),so2=P(10.1,-.1);x.strokeStyle='#0d1324';x.lineWidth=Math.max(1,.45*s);x.beginPath();x.moveTo(so[0],so[1]);x.lineTo(so2[0],so2[1]);x.stroke();
  // ---- mast, yard and square sail
  const m0=P(0,2),m1=P(0,17.5);x.strokeStyle='#0c111d';x.lineWidth=.38*s;x.beginPath();x.moveTo(m0[0],m0[1]);x.lineTo(m1[0],m1[1]);x.stroke();
  x.strokeStyle='rgba(140,165,210,.35)';x.lineWidth=Math.max(.8,.06*s);x.beginPath();x.moveTo(m0[0]+.12*s,m0[1]);x.lineTo(m1[0]+.12*s,m1[1]);x.stroke();
  const tb=P(0,17.2);x.fillStyle='#0c111d';x.fillRect(tb[0]-.32*s,tb[1]-.5*s,.64*s,.9*s);
  // stays
  x.strokeStyle='rgba(120,140,180,.3)';x.lineWidth=Math.max(.6,.04*s);[[-10.9,4.2],[9.8,4.4]].forEach(q=>{const p=P(q[0],q[1]);x.beginPath();x.moveTo(m1[0],m1[1]);x.lineTo(p[0],p[1]);x.stroke()});
  const bil=Math.sin(t*1.2)*.3,yl=-6.6,yr=6.8,yy=15.6;
  // sail body (billows toward the camera, moonlit from the right)
  path([['M',yl,yy-.35],['Q',0,yy+.25,yr,yy],['Q',yr+1.2+bil,10,6.2+bil,4.4],['Q',0,3.4+bil*.5,-5.6,4.6],['Q',yl-.6-bil*.5,10,yl,yy-.35]]);
  let sg=x.createLinearGradient(P(yl,10)[0],0,P(yr,10)[0],0);sg.addColorStop(0,'#232c44');sg.addColorStop(.5,'#56648a');sg.addColorStop(1,'#a4b2d2');x.fillStyle=sg;x.fill();
  x.save();x.clip();
  const vg=x.createLinearGradient(0,P(0,yy)[1],0,P(0,4)[1]);vg.addColorStop(0,'rgba(5,8,18,.35)');vg.addColorStop(.4,'rgba(5,8,18,0)');vg.addColorStop(1,'rgba(5,8,18,.3)');x.fillStyle=vg;x.fillRect(0,P(0,yy+1)[1],W,P(0,3)[1]-P(0,yy+1)[1]);
  // vertical brails converging toward the lower stern corner
  x.lineWidth=Math.max(.7,.07*s);
  for(let k=0;k<11;k++){const u=k/10,top=lerp(yl+.4,yr-.3,u),bot=lerp(-5.2,6.0+bil,.25+.75*u),mid=lerp(top,bot,.5)+(.6+bil)*Math.sin(u*Math.PI);
    const a=P(top,yy+(u<.5?-.2:0)),c=P(mid,10),b=P(bot,4.3+(1-u)*.4);x.strokeStyle=k%2?'rgba(15,22,40,.45)':'rgba(220,230,250,.16)';x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(c[0],c[1],b[0],b[1]);x.stroke()}
  x.restore();
  // yard with scalloped fringe
  x.strokeStyle='#0c111d';x.lineWidth=.3*s;path([['M',yl-.4,yy-.45],['Q',0,yy+.3,yr+.4,yy]]);x.stroke();
  x.strokeStyle='rgba(190,205,235,.45)';x.lineWidth=Math.max(.7,.07*s);x.beginPath();
  for(let k=0;k<9;k++){const u0=lerp(yl,yr,k/9),u1=lerp(yl,yr,(k+1)/9),yA=yy-.35+.35*(k/9),yB=yy-.35+.35*((k+1)/9);const a=P(u0,yA),c=P((u0+u1)/2,yA-.75),b=P(u1,yB);x.moveTo(a[0],a[1]);x.quadraticCurveTo(c[0],c[1],b[0],b[1])}x.stroke();
  // stern lantern
  const sl=P(9.4,3.6);x.fillStyle=`rgba(255,200,140,${.9*lantern})`;x.beginPath();x.arc(sl[0],sl[1],.18*s,0,7);x.fill();glow(sl[0],sl[1],2.2*s,.5*lantern);
  // AI masthead light
  const top=P(0,18.3);
  if(ai>0){const pl=1+.06*Math.sin(t*5);glow(top[0],top[1],7*s*ai*pl,.9*ai);glow(top[0],top[1],1.5*s,ai);x.fillStyle=`rgba(255,255,255,${ai})`;x.beginPath();x.arc(top[0],top[1],.28*s,0,7);x.fill();
    x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.55*ai;const fl=x.createLinearGradient(top[0]-30*s,0,top[0]+30*s,0);fl.addColorStop(0,'rgba(120,160,255,0)');fl.addColorStop(.5,'rgba(210,225,255,.9)');fl.addColorStop(1,'rgba(120,160,255,0)');x.fillStyle=fl;x.fillRect(top[0]-30*s,top[1]-.08*s,60*s,.16*s);x.restore()}
  x.restore();
  // waterline foam + bow wave at the ram
  x.save();x.globalAlpha=alpha*.55;const w1=P(-12.4,-.05),w2=P(10.8,0);for(let i=0;i<36;i++){const u=i/35;const px=lerp(w1[0],w2[0],u),py=lerp(w1[1],w2[1],u)+Math.sin(t*3+i)*.12*s;x.fillStyle='rgba(190,210,240,.25)';x.fillRect(px,py,.5*s,.08*s)}
  const rw=P(-12.6,.05);x.globalAlpha=alpha*(.35+.15*Math.sin(t*2.4));x.fillStyle='rgba(220,235,255,.5)';x.beginPath();x.ellipse(rw[0]+.3*s,rw[1],1.1*s,.16*s,0,0,7);x.fill();x.restore();
  return{top,s,base,sl,m};
}

  if (gl) {
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return gl.getShaderParameter(o,gl.COMPILE_STATUS)?o:null};
    const v=sh(gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'),f=sh(gl.FRAGMENT_SHADER,FS);
    if(v&&f){prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);
      if(gl.getProgramParameter(prog,gl.LINK_STATUS)){gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);U=n=>gl.getUniformLocation(prog,n)}else prog=null}
  }
  if (!prog) host.classList.add('nogl');
  let scale = 1;
  function size(){const r=host.getBoundingClientRect();const dpr=Math.min(window.devicePixelRatio||1,2);W=Math.max(1,Math.round(r.width*dpr));H=Math.max(1,Math.round(r.height*dpr));co.width=W;co.height=H;
    scale=Math.min(1,1100/Math.max(r.width,1))*.75;cg.width=Math.round(r.width*scale);cg.height=Math.round(r.height*scale)}
  let flashAt=4, flashX=-.3;
  function frame(t){
    const narrow=W/H<1.25;
    SHIP=[narrow?0:-10,0,70];
    const cx=-6+Math.sin(t*.05)*1.5, cy=3.1+Math.sin(t*.9)*.15;
    CAM=[cx,cy,0];const tgt=[narrow?0:-28+Math.sin(t*.06),7.5+Math.sin(t*.7)*.2,70];
    FW=norm(sub(tgt,CAM));RTv=norm(cross([0,1,0],FW));UPv=cross(FW,RTv);
    if(t>flashAt+1.5){flashAt=t+7+Math.random()*9;flashX=(Math.random()-.5)*.9}
    const d=t-flashAt;let fv=0;if(d>0&&d<1.1)fv=(Math.exp(-d*9)+.6*Math.exp(-Math.max(d-.18,0)*14)*(d>.18)+.4*Math.exp(-Math.max(d-.42,0)*10)*(d>.42))*.8;
    const m=shipPts(t),topW=[SHIP[0],18.3+m.heave,SHIP[2]];
    if(prog){gl.viewport(0,0,cg.width,cg.height);gl.uniform2f(U('R'),cg.width,cg.height);gl.uniform1f(U('T'),t);gl.uniform3fv(U('C'),CAM);gl.uniform3fv(U('F'),FW);gl.uniform3fv(U('RT'),RTv);gl.uniform3fv(U('UP'),UPv);gl.uniform1f(U('FOC'),FOC);
      gl.uniform4f(U('L1'),flashX,.05,fv,0);gl.uniform4f(U('L2'),0,.1,0,0);gl.uniform1f(U('GLOW'),1);gl.uniform3fv(U('GP'),topW);gl.uniform1f(U('BIO'),0);gl.uniform1f(U('FADE'),1);gl.drawArrays(gl.TRIANGLES,0,3)}
    x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,W,H);
    const S=drawShip(t,1,1,1);
    if(S){const rp=proj([topW[0],-topW[1],topW[2]]),wl=proj([topW[0],0,topW[2]]);if(rp&&wl)reflGlow(rp[0],wl[1],S.s*4,.5,t);
      const sr=proj([SHIP[0]+9.4,-3.6,SHIP[2]]),sw=proj([SHIP[0]+9.4,0,SHIP[2]]);if(sr&&sw)reflGlow(sr[0],sw[1]+4,S.s*1.4,.3,t)}
  }
  size();addEventListener('resize',size);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let on=true,t0=performance.now();
  new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on&&!still)requestAnimationFrame(loop)}).observe(host);
  function loop(now){if(!on)return;frame((now-t0)/1000+3);requestAnimationFrame(loop)}
  if(still)frame(6);else requestAnimationFrame(loop);
})();
