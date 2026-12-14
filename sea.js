/* Cyclon hero: live night sea (WebGL2) + ship. Static frame if reduced motion. */
(() => {
  const host = document.querySelector('.hero .sea');
  if (!host) return;
  const cg = host.querySelector('.seagl'), co = host.querySelector('.seaov');
  const gl = cg.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'low-power' });
  const x = co.getContext('2d');
  const FS = "#version 300 es\nprecision highp float;\nuniform vec2 R;uniform float T;uniform vec3 C;uniform vec3 F;uniform vec3 RT;uniform vec3 UP;uniform float FOC;\nuniform vec4 L1;uniform vec4 L2;uniform float GLOW;uniform vec3 GP;uniform float BIO;uniform float FADE;\nout vec4 o;\nconst vec3 MD=normalize(vec3(.42,.20,1.));\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}\nfloat fbm(vec2 p,int oc){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<6;i++){if(i>=oc)break;s+=a*n2(p);p=m*p;a*=.5;}return s;}\nvec3 flashL(vec3 rd,vec4 L){ // distant lightning lighting clouds around direction L.xy (azimuth x, elev y), L.z intensity\n  vec3 ld=normalize(vec3(L.x,L.y,1.));float a=max(dot(rd,ld),0.);return vec3(.78,.9,.88)*L.z*(pow(a,40.)*4.+pow(a,6.)*.6);}\nvec3 sky(vec3 rd,int oc){\n  float y=max(rd.y,0.);\n  vec3 col=mix(vec3(.016,.034,.03),vec3(.002,.006,.005),pow(y,.45));\n  col+=vec3(.022,.045,.038)*exp(-y*9.);\n  float md=max(dot(rd,MD),0.);\n  col+=vec3(.38,.46,.44)*pow(md,22.)*.45+vec3(.2,.28,.26)*pow(md,4.)*.06;\n  vec3 fl=flashL(rd,L1)+flashL(rd,L2);\n  if(rd.y>0.003){\n    vec2 cp=rd.xz/(rd.y+.06)*1.6+vec2(T*.035,T*.012);\n    float d=fbm(cp,oc);float d2=fbm(cp*2.1+3.,max(oc-2,2));\n    float cov=smoothstep(.42,.78,d*.85+d2*.3);\n    float edge=smoothstep(.2,.0,abs(d-.6))*.4;\n    vec3 cc=mix(vec3(.007,.012,.011),vec3(.06,.09,.085),clamp((d2-.3)*1.4,0.,1.))*(.6+1.1*pow(md,3.));\n    cc+=vec3(.45,.55,.52)*pow(md,10.)*edge;\n    cc+=fl*1.2*(.4+d);\n    float horizonFade=smoothstep(0.,.25,rd.y);\n    col=mix(col,cc,cov*mix(.6,.95,horizonFade));\n    // moon disc through thin cloud\n    float disc=smoothstep(.99955,.9997,md);col+=vec3(.92,.97,.95)*disc*(1.-cov*.85);\n    // stars\n    vec2 sp=rd.xz/(rd.y+.2)*180.;vec2 cid=floor(sp),cf=fract(sp)-.5;float st=step(.9975,h21(cid))*smoothstep(.22,.0,length(cf))*(1.-cov)*smoothstep(.05,.3,rd.y);col+=vec3(.82,.9,.88)*st*(.5+.5*sin(T*2.+h21(cid)*40.));\n  }\n  col+=fl*.25;\n  return col;\n}\nvec2 wv(vec2 p,float dist,out float h){ // returns gradient\n  vec2 g=vec2(0);h=0.;float a=.22,w=.55,s=1.;\n  for(int i=0;i<7;i++){\n    float an=float(i)*1.7+.4;vec2 d=vec2(cos(an),sin(an)*.6+.4);d=normalize(d);\n    float k=w;float ph=dot(d,p)*k+T*sqrt(9.8*k)*.55+float(i)*2.1;\n    float fade=exp(-dist*k*.004);\n    h+=a*sin(ph)*fade;g+=a*k*cos(ph)*d*fade;\n    a*=.72;w*=1.42;\n  }\n  float nn=n2(p*1.3+T*.25)-.5,nn2=n2(p*1.3+vec2(.07,0)+T*.25)-.5,nn3=n2(p*1.3+vec2(0,.07)+T*.25)-.5;\n  g+=vec2(nn2-nn,nn3-nn)/.07*.05*exp(-dist*.02);\n  return g;\n}\nvoid main(){\n  vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;\n  vec3 rd=normalize(F*FOC+RT*uv.x+UP*uv.y);\n  vec3 col;\n  if(rd.y>-.0008){col=sky(rd,5);}\n  else{\n    float t=-C.y/rd.y;vec3 p=C+rd*t;float h;\n    vec2 g=wv(p.xz,t,h);\n    vec3 n=normalize(vec3(-g.x,1.,-g.y));\n    vec3 r=reflect(rd,n);r.y=abs(r.y)+.002;\n    float fr=.02+.98*pow(1.-max(dot(n,-rd),0.),5.);\n    vec3 refl=sky(r,3);\n    vec3 deep=vec3(.001,.005,.004)+vec3(.003,.016,.013)*max(h+.15,0.);\n    col=mix(deep,refl,fr);\n    // moon glitter\n    float sp=pow(max(dot(r,MD),0.),900.)*7.+pow(max(dot(r,MD),0.),90.)*.25;col+=vec3(.88,.95,.93)*sp;\n    // AI light glitter + column\n    vec3 gd=GP-p;float gl=length(gd);gd/=gl;float gs=pow(max(dot(r,gd),0.),300.)*14.+pow(max(dot(r,gd),0.),25.)*.25;\n    col+=vec3(.35,1.,.75)*gs*GLOW*min(60./gl,1.);\n    col+=(flashL(r,L1)+flashL(r,L2))*.5*fr;\n    // bioluminescence\n    if(BIO>0.){float b=n2(p.xz*2.5-T*.6);float b2=n2(p.xz*7.+T);float lines=smoothstep(.62,.8,b)*smoothstep(.3,.9,b2);\n      float toward=exp(-length(p.xz-GP.xz)*.02);col+=vec3(.08,.8,.55)*lines*BIO*(.9+2.*toward)*exp(-t*.006);}\n    float fog=1.-exp(-t*.0018);col=mix(col,sky(normalize(vec3(rd.x,.002,rd.z)),3)*.9,fog);\n  }\n  col*=FADE;\n  col=col/(1.+col*.25);col=pow(col,vec3(.5));col=mix(col,col*col*(3.-2.*col),.35);col*=vec3(.9,1.03,.98);\n  o=vec4(col,1.);\n}";
  const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t;
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a);return[a[0]/l,a[1]/l,a[2]/l]};
  let W=0,H=0,CAM,FW,RTv,UPv,FOC=1.55,SHIP=[0,0,70],prog=null,U=()=>null;
  function proj(P){const d=sub(P,CAM);const z=dot(d,FW);if(z<=.1)return null;return[W/2+dot(d,RTv)/z*FOC*H,H/2-dot(d,UPv)/z*FOC*H,FOC*H/z]}
  const glowS=(()=>{const g=document.createElement('canvas');g.width=g.height=256;const c=g.getContext('2d');const r=c.createRadialGradient(128,128,0,128,128,128);r.addColorStop(0,'rgba(220,255,242,1)');r.addColorStop(.15,'rgba(150,255,217,.6)');r.addColorStop(.5,'rgba(90,255,197,.12)');r.addColorStop(1,'rgba(90,255,197,0)');c.fillStyle=r;c.fillRect(0,0,256,256);return g})();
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
  const hb=P(0,2),hl=P(0,-.6);const hg=x.createLinearGradient(0,hb[1],0,hl[1]);hg.addColorStop(0,'#20302a');hg.addColorStop(.3,'#0f1312');hg.addColorStop(1,'#050706');x.fillStyle=hg;x.fill();
  x.strokeStyle='rgba(120,195,168,.35)';x.lineWidth=Math.max(.7,.05*s);x.stroke();
  // painted bands along the hull (meander hint)
  x.save();x.clip();
  for(const [y0,col] of [[1.55,'rgba(122,255,208,.16)'],[.95,'rgba(122,255,208,.10)']]){path([['M',-10.5,y0],['Q',0,y0-.35,9.8,y0+.25],['L',9.8,y0+.55],['Q',0,y0-.05,-10.5,y0+.3]]);x.fillStyle=col;x.fill()}
  x.strokeStyle='rgba(160,240,211,.22)';x.lineWidth=Math.max(.6,.04*s);x.beginPath();
  for(let k=0;k<40;k++){const u=-9.6+k*.48,yb=1.62-.35*(1-Math.pow((u+.4)/10.2,2))*.6;const a=P(u,yb),b=P(u+.24,yb+.18),c=P(u+.48,yb);k?x.lineTo(a[0],a[1]):x.moveTo(a[0],a[1]);x.lineTo(b[0],b[1]);x.lineTo(c[0],c[1])}x.stroke();
  x.restore();
  // the eye on the bow — glows: the agent watches the sea
  const e=P(-9.35,.95),er=.42*s;x.fillStyle='rgba(225,250,241,.85)';x.beginPath();x.ellipse(e[0],e[1],er*1.25,er*.72,0,0,7);x.fill();
  x.fillStyle='#16241f';x.beginPath();x.arc(e[0],e[1],er*.5,0,7);x.fill();x.fillStyle='#7fffc7';x.beginPath();x.arc(e[0],e[1],er*.24,0,7);x.fill();glow(e[0],e[1],er*3.2,.45+.15*Math.sin(t*2));
  // ---- oars over the hull side: a slow rowing stroke, blades dipping at the waterline
  const ph=t*1.35,dip=Math.max(0,Math.cos(ph));
  for(let i=0;i<7;i++){const ox=-6.4+i*1.85,oy=1.25,bx=ox+2.4+Math.sin(ph)*1.1,by=.05+(1-dip)*.55;
    line(ox,oy,bx,by,.17,'#202d29');line(ox,oy+.07,bx,by+.07,.06,'rgba(170,240,215,.55)');const op=P(ox,oy);x.fillStyle='#070908';x.beginPath();x.arc(op[0],op[1],.16*s,0,7);x.fill();
    const b0=P(bx-.15,by+.25),b1=P(bx+.5,by-.05);x.strokeStyle='#23322d';x.lineWidth=Math.max(1,.36*s);x.beginPath();x.moveTo(b0[0],b0[1]);x.lineTo(b1[0],b1[1]);x.stroke();
    if(dip>.6){const w=P(bx+.2,0);x.fillStyle=`rgba(200,250,232,${.22*dip})`;x.beginPath();x.ellipse(w[0],w[1],.7*s,.12*s,0,0,7);x.fill()}}
  // ram highlight
  line(-12.5,.15,-10.6,.6,.06,'rgba(170,235,211,.5)');
  // stern scroll (curls forward over the deck) with dotted ornament
  x.strokeStyle='#111614';x.lineWidth=Math.max(1.2,.42*s);x.beginPath();
  for(let k=0;k<=24;k++){const a=-.2+k/24*3.6,r=.8*(1-k/24*.55),p=P(10.0-Math.sin(a)*r,4.75+(1-Math.cos(a))*r*.8);k?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])}x.stroke();
  x.strokeStyle='rgba(150,225,198,.45)';x.lineWidth=Math.max(.6,.06*s);x.stroke();
  for(let k=0;k<9;k++){const p=P(10.25+(k%3)*.28-.1,2.3+Math.floor(k/3)*.65);x.fillStyle='rgba(200,245,229,.35)';x.beginPath();x.arc(p[0],p[1],.07*s,0,7);x.fill()}
  // bow post top ornament
  const bp=P(-10.95,4.25);x.fillStyle='#111614';x.beginPath();x.arc(bp[0],bp[1],.22*s,0,7);x.fill();
  // deck lattice rail
  line(-8.6,3.05,3.4,2.85,.07,'rgba(140,210,185,.45)');
  for(let k=0;k<=12;k++){const u=-8.6+k*1.0;line(u,2.0-.0015*u*u,u,3.05-.017*(u+8.6),.05,'rgba(120,195,168,.4)')}
  for(let k=0;k<12;k++){const u=-8.6+k*1.0;line(u,2.05,u+1,2.98-.017*(u+9.6),.035,'rgba(120,195,168,.22)')}
  // steering oar
  line(8.2,2.7,9.9,-.05,.2,'#121917');const so=P(9.55,.4),so2=P(10.1,-.1);x.strokeStyle='#141d1a';x.lineWidth=Math.max(1,.45*s);x.beginPath();x.moveTo(so[0],so[1]);x.lineTo(so2[0],so2[1]);x.stroke();
  // ---- mast, yard and square sail
  const m0=P(0,2),m1=P(0,17.5);x.strokeStyle='#121715';x.lineWidth=.38*s;x.beginPath();x.moveTo(m0[0],m0[1]);x.lineTo(m1[0],m1[1]);x.stroke();
  x.strokeStyle='rgba(140,210,185,.35)';x.lineWidth=Math.max(.8,.06*s);x.beginPath();x.moveTo(m0[0]+.12*s,m0[1]);x.lineTo(m1[0]+.12*s,m1[1]);x.stroke();
  const tb=P(0,17.2);x.fillStyle='#121715';x.fillRect(tb[0]-.32*s,tb[1]-.5*s,.64*s,.9*s);
  // stays
  x.strokeStyle='rgba(120,180,159,.3)';x.lineWidth=Math.max(.6,.04*s);[[-10.9,4.2],[9.8,4.4]].forEach(q=>{const p=P(q[0],q[1]);x.beginPath();x.moveTo(m1[0],m1[1]);x.lineTo(p[0],p[1]);x.stroke()});
  const bil=Math.sin(t*1.2)*.3,yl=-6.6,yr=6.8,yy=15.6;
  // sail body (billows toward the camera, moonlit from the right)
  path([['M',yl,yy-.35],['Q',0,yy+.25,yr,yy],['Q',yr+1.2+bil,10,6.2+bil,4.4],['Q',0,3.4+bil*.5,-5.6,4.6],['Q',yl-.6-bil*.5,10,yl,yy-.35]]);
  let sg=x.createLinearGradient(P(yl,10)[0],0,P(yr,10)[0],0);sg.addColorStop(0,'#2a3d36');sg.addColorStop(.5,'#568a78');sg.addColorStop(1,'#a4d2c2');x.fillStyle=sg;x.fill();
  x.save();x.clip();
  const vg=x.createLinearGradient(0,P(0,yy)[1],0,P(0,4)[1]);vg.addColorStop(0,'rgba(9,14,12,.35)');vg.addColorStop(.4,'rgba(9,14,12,0)');vg.addColorStop(1,'rgba(9,14,12,.3)');x.fillStyle=vg;x.fillRect(0,P(0,yy+1)[1],W,P(0,3)[1]-P(0,yy+1)[1]);
  // vertical brails converging toward the lower stern corner
  x.lineWidth=Math.max(.7,.07*s);
  for(let k=0;k<11;k++){const u=k/10,top=lerp(yl+.4,yr-.3,u),bot=lerp(-5.2,6.0+bil,.25+.75*u),mid=lerp(top,bot,.5)+(.6+bil)*Math.sin(u*Math.PI);
    const a=P(top,yy+(u<.5?-.2:0)),c=P(mid,10),b=P(bot,4.3+(1-u)*.4);x.strokeStyle=k%2?'rgba(23,32,29,.45)':'rgba(220,250,239,.16)';x.beginPath();x.moveTo(a[0],a[1]);x.quadraticCurveTo(c[0],c[1],b[0],b[1]);x.stroke()}
  x.restore();
  // yard with scalloped fringe
  x.strokeStyle='#121715';x.lineWidth=.3*s;path([['M',yl-.4,yy-.45],['Q',0,yy+.3,yr+.4,yy]]);x.stroke();
  x.strokeStyle='rgba(190,235,219,.45)';x.lineWidth=Math.max(.7,.07*s);x.beginPath();
  for(let k=0;k<9;k++){const u0=lerp(yl,yr,k/9),u1=lerp(yl,yr,(k+1)/9),yA=yy-.35+.35*(k/9),yB=yy-.35+.35*((k+1)/9);const a=P(u0,yA),c=P((u0+u1)/2,yA-.75),b=P(u1,yB);x.moveTo(a[0],a[1]);x.quadraticCurveTo(c[0],c[1],b[0],b[1])}x.stroke();
  // stern lantern
  const sl=P(9.4,3.6);x.fillStyle=`rgba(255,200,140,${.9*lantern})`;x.beginPath();x.arc(sl[0],sl[1],.18*s,0,7);x.fill();glow(sl[0],sl[1],2.2*s,.5*lantern);
  // AI masthead light
  const top=P(0,18.3);
  if(ai>0){const pl=1+.06*Math.sin(t*5);glow(top[0],top[1],7*s*ai*pl,.9*ai);glow(top[0],top[1],1.5*s,ai);x.fillStyle=`rgba(255,255,255,${ai})`;x.beginPath();x.arc(top[0],top[1],.28*s,0,7);x.fill();
    x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.55*ai;const fl=x.createLinearGradient(top[0]-30*s,0,top[0]+30*s,0);fl.addColorStop(0,'rgba(120,255,208,0)');fl.addColorStop(.5,'rgba(210,255,239,.9)');fl.addColorStop(1,'rgba(120,255,208,0)');x.fillStyle=fl;x.fillRect(top[0]-30*s,top[1]-.08*s,60*s,.16*s);x.restore()}
  x.restore();
  // waterline foam + bow wave at the ram
  x.save();x.globalAlpha=alpha*.55;const w1=P(-12.4,-.05),w2=P(10.8,0);for(let i=0;i<36;i++){const u=i/35;const px=lerp(w1[0],w2[0],u),py=lerp(w1[1],w2[1],u)+Math.sin(t*3+i)*.12*s;x.fillStyle='rgba(190,240,222,.25)';x.fillRect(px,py,.5*s,.08*s)}
  const rw=P(-12.6,.05);x.globalAlpha=alpha*(.35+.15*Math.sin(t*2.4));x.fillStyle='rgba(220,255,242,.5)';x.beginPath();x.ellipse(rw[0]+.3*s,rw[1],1.1*s,.16*s,0,0,7);x.fill();x.restore();
  return{top,s,base,sl,m};
}

  if (gl) {
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return gl.getShaderParameter(o,gl.COMPILE_STATUS)?o:null};
    const v=sh(gl.VERTEX_SHADER,'#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'),f=sh(gl.FRAGMENT_SHADER,FS);
    if(v&&f){prog=gl.createProgram();gl.attachShader(prog,v);gl.attachShader(prog,f);gl.linkProgram(prog);
      if(gl.getProgramParameter(prog,gl.LINK_STATUS)){gl.useProgram(prog);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const al=gl.getAttribLocation(prog,'a');gl.enableVertexAttribArray(al);gl.vertexAttribPointer(al,2,gl.FLOAT,false,0,0);U=n=>gl.getUniformLocation(prog,n)}else prog=null}
  }
  // ================= 3D galley (WebGL2 on its own transparent canvas) =================
  const SHIP3D=(()=>{
    const cs=document.createElement('canvas');cs.className='seaship';cg.after(cs);
    const g=cs.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true});
    if(!g){cs.remove();return null}
    const PI=Math.PI,sm=(a,b,v)=>{const t=cl((v-a)/(b-a));return t*t*(3-2*t)};
    // ---- hull lines (ship-local: x along the hull, bow at -x; y up; z across, camera side is -z)
    const XB=-10.6,XS=10.6;
    const hu=x=>cl((x-XB)/(XS-XB));
    const BEAM=u=>Math.max(.04,1.32*Math.pow(Math.max(Math.sin(PI*Math.pow(u,.92)),0),.55));
    const SHEER=u=>1.95+.55*Math.pow(sm(.18,0,u),2)+2.6*Math.pow(sm(.78,1,u),2.2);
    const KEEL=u=>-.55+.45*sm(.12,0,u)+.9*Math.pow(sm(.7,1,u),1.5);
    const V=[];// x y z  nx ny nz  mat  u v
    const push=(p,n,m,uv)=>V.push(p[0],p[1],p[2],n[0],n[1],n[2],m,uv[0],uv[1]);
    const sb=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nz=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
    function grid(P,UV,m){const R=P.length,Cn=P[0].length;const N=P.map((row,i)=>row.map((p,j)=>{const a=sb(P[Math.min(R-1,i+1)][j],P[Math.max(0,i-1)][j]),b=sb(row[Math.min(Cn-1,j+1)],row[Math.max(0,j-1)]);return nz(cr(a,b))}));
      for(let i=0;i<R-1;i++)for(let j=0;j<Cn-1;j++){const q=[[i,j],[i+1,j],[i+1,j+1],[i,j],[i+1,j+1],[i,j+1]];q.forEach(([a,b])=>push(P[a][b],N[a][b],m,UV[a][b]))}}
    function tube(pts,r0,r1,sides,m){const n=pts.length,P=[],UV=[];let up=[0,1,0];
      for(let i=0;i<n;i++){const t=nz(sb(pts[Math.min(n-1,i+1)],pts[Math.max(0,i-1)]));if(Math.abs(t[1])>.9)up=[1,0,0];else up=[0,1,0];const a=nz(cr(t,up)),b=cr(a,t),r=r0+(r1-r0)*i/(n-1),row=[],uvr=[];
        for(let k=0;k<=sides;k++){const an=k/sides*2*PI;row.push([pts[i][0]+(a[0]*Math.cos(an)+b[0]*Math.sin(an))*r,pts[i][1]+(a[1]*Math.cos(an)+b[1]*Math.sin(an))*r,pts[i][2]+(a[2]*Math.cos(an)+b[2]*Math.sin(an))*r]);uvr.push([i/(n-1),k/sides])}
        P.push(row);UV.push(uvr)}
      grid(P,UV,m)}
    const qb=(a,c,b,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[u*u*a[0]+2*u*t*c[0]+t*t*b[0],u*u*a[1]+2*u*t*c[1]+t*t*b[1],u*u*a[2]+2*u*t*c[2]+t*t*b[2]]});
    // hull shell
    {const NS=72,NM=22,P=[],UV=[];
      for(let i=0;i<=NS;i++){const x=XB+(XS-XB)*i/NS,u=hu(x),B=BEAM(u),S=SHEER(u),K=KEEL(u),row=[],uvr=[];
        for(let j=0;j<=NM;j++){const s=j/NM,th=-PI/2*(1-Math.abs(2*s-1)),sg=s<.5?1:-1;row.push([x,K+(S-K)*(1-Math.pow(-Math.sin(th),1.8)),sg*B*Math.pow(Math.max(Math.cos(th),0),.5)]);uvr.push([u,s])}
        P.push(row);UV.push(uvr)}
      grid(P,UV,0)}
    // deck
    {const P=[],UV=[];for(let i=0;i<=40;i++){const x=-9.4+18.6*i/40,u=hu(x),B=BEAM(u)*.94,y=SHEER(u)-.32;P.push([[x,y,B],[x,y,-B]]);UV.push([[x,0],[x,1]])}grid(P,UV,1)}
    // bronze ram, stem post, stern volute
    tube([[-10.1,.32,0],[-11.3,.26,0],[-12.65,.17,0]],.36,.08,4,5);
    tube(qb([-10.42,.7,0],[-10.22,2.9,0],[-11.15,4.15,0],14),.24,.11,8,3);
    {const pts=[[10.55,3.9,0],[10.62,4.55,0]];for(let k=0;k<=26;k++){const a=-.2+k/26*3.9,r=.8*(1-k/26*.6);pts.push([10.0-Math.sin(a)*r+.45,4.75+(1-Math.cos(a))*r*.8,0])}tube(pts,.22,.06,8,3)}
    // lattice rails on both sides
    for(const sd of [-1,1]){const tops=[];for(let k=0;k<=12;k++){const x=-8.6+k,u=hu(x),z=sd*BEAM(u)*.97,y=SHEER(u);tops.push([x,y+.85,z]);tube([[x,y-.05,z],[x,y+.85,z]],.045,.045,4,3);if(k<12){const x2=x+1,u2=hu(x2);tube([[x,y+.05,z],[x2,SHEER(u2)+.8,sd*BEAM(u2)*.97]],.025,.025,4,3)}}tube(tops,.055,.055,5,3)}
    // mast, masthead block and yard
    tube([[0,1.6,0],[0,17.65,0]],.21,.14,10,3);tube([[0,16.95,0],[0,17.85,0]],.3,.26,4,3);
    const YZ=-.34,yard=qb([-7.0,15.25,YZ],[0,15.95,YZ],[7.25,15.6,YZ],24);tube(yard,.15,.08,8,3);
    // square sail: billows toward the camera; uv = (across, down)
    {const NU=30,NV=22,P=[],UV=[];const yt=u=>{const t=u,w=1-t;return w*w*15.25+2*w*t*15.95+t*t*15.6};
      for(let i=0;i<=NU;i++){const u=i/NU,row=[],uvr=[];
        for(let j=0;j<=NV;j++){const v=j/NV,top=yt(u)-.32,bot=4.45+.55*Math.sin(PI*u),y=top+(bot-top)*v,xl=-6.6+1.0*v,xr=6.85-.6*v,
          belly=Math.pow(Math.sin(PI*u),.8)*Math.pow(Math.sin(PI*Math.min(1,v*1.08+.04)),.75);
          row.push([xl+(xr-xl)*u+.5*v*belly,y,YZ-.08-1.9*belly]);uvr.push([u,v])}
        P.push(row);UV.push(uvr)}
      grid(P,UV,2)}
    // dyed fringe hanging from the yard
    {const P=[],UV=[];for(let i=0;i<=40;i++){const u=i/40,p=yard[Math.round(1+u*22)];P.push([[p[0],p[1]-.1,YZ-.16],[p[0],p[1]-.85,YZ-.2]]);UV.push([[u,0],[u,1]])}grid(P,UV,6)}
    // steering oars at the stern
    for(const sd of [-1,1]){tube([[8.5,3.25,sd*1.05],[10.15,-.35,sd*1.55]],.09,.08,6,4);tube([[9.7,.55,sd*1.42],[10.25,-.45,sd*1.58]],.26,.2,4,4)}
    const STATIC=V.length/9;
    // ---- GL setup
    const vs=`#version 300 es
layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in float m;layout(location=3) in vec2 uv;
uniform vec3 C,F,RT,UP,SP;uniform float FOC,ASP,T,MIR,ROLL,PITCH,HEAVE;
out vec3 wp,wn,lp;out vec2 vuv;flat out int mat;
vec3 rot(vec3 v){float cp=cos(PITCH),sp=sin(PITCH);v=vec3(v.x*cp-v.y*sp,v.x*sp+v.y*cp,v.z);float c=cos(ROLL),s=sin(ROLL);return vec3(v.x,v.y*c-v.z*s,v.y*s+v.z*c);}
void main(){vec3 q=p;int mm=int(m+.5);
  if(mm==2){float b=sin(3.14159*uv.x);q.z-=b*b*uv.y*(.18+.16*sin(T*.9+uv.x*2.5));q.x+=sin(T*1.3+uv.y*4.)*.05*uv.y;}
  if(mm==6){q.z+=sin(T*2.2+uv.x*18.)*.05*uv.y;}
  vec3 w=SP+rot(q)+vec3(0.,HEAVE,0.),nn=rot(n);
  if(MIR>.5){w.y=-w.y;nn.y=-nn.y;w.x+=sin(w.y*3.1+T*2.4+w.x*.6)*.05*(-w.y)+sin(T*1.7+w.y*9.)*.04*(-w.y);}
  wp=w;wn=nn;lp=p;mat=mm;vuv=uv;
  vec3 d=w-C;float z=dot(d,F);
  gl_Position=vec4(dot(d,RT)*FOC*2./ASP,dot(d,UP)*FOC*2.,(2.*(z-2.)/600.-1.)*z,z);}`;
    const fs=`#version 300 es
precision highp float;
in vec3 wp,wn,lp;in vec2 vuv;flat in int mat;
uniform vec3 C,AIP,LNP;uniform float T,MIR,FL,FADE;
out vec4 o;
const vec3 MD=normalize(vec3(.42,.20,1.));
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
  float wave=.06*sin(wp.x*.8+T*1.5)+.04*sin(wp.z*1.3-T*1.1);
  if(MIR<.5&&wp.y<wave-.02)discard;
  if(MIR>.5&&wp.y>0.)discard;
  vec3 Vd=normalize(C-wp),N=normalize(wn);if(dot(N,Vd)<0.)N=-N;
  vec3 base=vec3(.05);float rough=.8,spec=.03,trans=0.;vec3 em=vec3(0.);
  if(mat==0){ // tarred planks, painted bands, the eye, oar ports
    float pl=floor(lp.y*3.3),f=fract(lp.y*3.3);
    base=vec3(.050,.036,.026)*(.7+.6*h1(pl))*(.8+.4*n2(vec2(lp.x*1.3,pl*7.)));
    base*=mix(.45,1.,smoothstep(0.,.07,f)*smoothstep(1.,.93,f));
    if(lp.y>1.33&&lp.y<1.64){base=vec3(.03,.13,.1)*(.85+.3*n2(lp.xy*6.));float mz=abs(fract(lp.x*1.1)-.5)*2.;if(abs(lp.y-(1.39+mz*.19))<.024)base=vec3(.16,.17,.18);}
    if(lp.y>.78&&lp.y<.99)base=vec3(.2,.07,.03)*(.8+.4*n2(lp.xy*5.));
    if(lp.y<.45){base*=.6;rough=.25;spec=.12;}else{rough=.55;spec=.05;}
    vec2 e=lp.xy-vec2(-9.3,.95);float ee=(e.x*e.x)/(.56*.56)+(e.y*e.y)/(.33*.33);
    if(ee<1.){base=vec3(.5,.5,.46);float ir=length(e);if(ir<.2)base=vec3(.015,.03,.08);if(ir<.1){base=vec3(.08,.35,.25);em=vec3(.2,1.,.7)*.9;}if(ee>.82)base=vec3(.03);}
    for(int i=0;i<7;i++){float ox=-6.4+float(i)*1.85;if(length(lp.xy-vec2(ox,1.25))<.13){base*=.12;}}
  }else if(mat==1){float pl=floor(lp.z*6.);base=vec3(.075,.055,.04)*(.75+.5*h1(pl));rough=.7;}
  else if(mat==2){ // linen sail: panels, brails, weave, backlight
    float u=vuv.x,v=vuv.y;base=vec3(.40,.375,.32)*(.9+.2*n2(vec2(u*60.,v*90.)));
    float seam=abs(fract(u*11.)-.5);base*=mix(.72,1.,smoothstep(0.,.06,seam));
    float br=abs(fract(u*7.+.5)-.5);base=mix(vec3(.05,.04,.03),base,smoothstep(.012,.03,br));
    if(v>.085&&v<.12)base=vec3(.04,.22,.15);
    base*=mix(1.,.75,smoothstep(.7,1.,v));base*=.82+.18*smoothstep(0.,.08,u)*smoothstep(1.,.92,u);trans=.6;rough=1.;spec=0.;
    N=normalize(N+vec3(.32*sin(u*46.+v*4.)+.12*sin(u*130.),.12*sin(v*28.+u*6.),0.));
  }else if(mat==3){base=vec3(.045,.034,.026)*(.8+.4*n2(vec2(vuv.x*30.,vuv.y*3.)));rough=.6;spec=.05;}
  else if(mat==4){base=vec3(.15,.115,.08)*(.85+.3*n2(vec2(vuv.x*20.,1.)));if(wp.y<.25){base*=.55;rough=.2;spec=.15;}}
  else if(mat==5){base=vec3(.24,.14,.055);rough=.3;spec=.45;}
  else if(mat==6){float cx=fract(vuv.x*16.)-.5;if(vuv.y>.5+.5*sqrt(max(0.,1.-4.*cx*cx)))discard;base=vec3(.04,.2,.14)*(.9+.2*n2(vec2(vuv.x*80.,vuv.y*9.)));trans=.6;rough=1.;spec=0.;}
  vec3 moon=vec3(.55,.62,.6)*1.3;
  vec3 amb=mix(vec3(.012,.018,.016),vec3(.045,.07,.065),N.y*.5+.5);
  vec3 LF=normalize(vec3(-.3,.32,-1.));vec3 fill=vec3(.12,.17,.16)*max(dot(N,LF),0.)+vec3(.05,.07,.065)*max(-N.y,0.);
  float nd=max(dot(N,MD),0.);
  vec3 col=base*(amb+fill+moon*nd);
  if(trans>0.)col+=base*moon*max(dot(-N,MD),0.)*trans*.9;
  vec3 ad=AIP-wp;float al=length(ad);ad/=al;float ai=22./(al*al+6.);
  col+=base*vec3(.3,1.,.7)*(max(dot(N,ad),0.)+trans*max(dot(-N,ad),0.)*.8)*ai;
  vec3 ld=LNP-wp;float ll=length(ld);ld/=ll;col+=base*vec3(1.,.6,.3)*max(dot(N,ld),0.)*4./(ll*ll+.8);
  vec3 Hh=normalize(MD+Vd);float sp=pow(max(dot(N,Hh),0.),mix(10.,120.,1.-rough))*spec*6.;
  vec3 sc=mat==5?base*4.:vec3(1.);
  col+=moon*sp*sc+vec3(.05,.09,.08)*pow(1.-max(dot(N,Vd),0.),4.)*(1.-rough*.6)*.8;
  col+=base*vec3(.62,.8,.75)*FL;
  col+=em;
  float dist=length(wp-C);col=mix(col,vec3(.016,.034,.03),1.-exp(-dist*.0018));
  col*=FADE;
  col=col/(1.+col*.25);col=pow(max(col,0.),vec3(.5));col=mix(col,col*col*(3.-2.*col),.35);col*=vec3(.9,1.03,.98);
  float a=1.;
  if(MIR>.5){float rip=n2(vec2(wp.x*1.6,wp.y*9.-T*1.4))*.6+n2(vec2(wp.x*4.,wp.y*22.+T))*.4;a=.42*smoothstep(.25,.75,rip)*exp(wp.y*.09);col*=.6;}
  o=vec4(col*a,a);}`;
    const sh=(t,s)=>{const o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(o));return null}return o};
    const a=sh(g.VERTEX_SHADER,vs),b=sh(g.FRAGMENT_SHADER,fs);if(!a||!b){cs.remove();return null}
    const pr=g.createProgram();g.attachShader(pr,a);g.attachShader(pr,b);g.linkProgram(pr);if(!g.getProgramParameter(pr,g.LINK_STATUS)){cs.remove();return null}
    const u={};['C','F','RT','UP','SP','FOC','ASP','T','MIR','ROLL','PITCH','HEAVE','AIP','LNP','FL','FADE'].forEach(k=>u[k]=g.getUniformLocation(pr,k));
    const OARMAX=40000;const data=new Float32Array(V.length+OARMAX);data.set(V);
    const buf=g.createBuffer(),vao=g.createVertexArray();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,data.byteLength,g.DYNAMIC_DRAW);g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(V));
    [[0,3,0],[1,3,12],[2,1,24],[3,2,28]].forEach(([l,s,o])=>{g.enableVertexAttribArray(l);g.vertexAttribPointer(l,s,g.FLOAT,false,36,o)});
    // ---- rowing oars, rebuilt every frame
    function oars(t){V.length=STATIC*9;const ph=t*1.35,dip=Math.max(0,Math.cos(ph)),tips=[];
      for(const sd of [-1,1])for(let i=0;i<7;i++){const ox=-6.4+i*1.85,uu=hu(ox),z0=sd*BEAM(uu)*1.02,L=6.2;
        let dx=.55+.45*Math.sin(ph),dy=-(.16+.36*dip),dz=sd*.6;const dl=Math.hypot(dx,dy,dz);dx/=dl;dy/=dl;dz/=dl;
        const p0=[ox,1.25,z0],pin=[ox-dx*1.1,1.25-dy*1.1,z0-dz*1.1],p2=[ox+dx*L,1.25+dy*L,z0+dz*L];
        tube([pin,p0,p2],.07,.055,6,4);const bl=[p2[0]+dx*.1,p2[1]+dy*.1,p2[2]+dz*.1],bb=[p2[0]-dx*1.3,p2[1]-dy*1.3,p2[2]-dz*1.3];tube([bb,bl],.2,.16,4,4);
        if(sd<0){const k=1.25/Math.max(.05,-dy);tips.push(k<L?[ox+dx*k,0,z0+dz*k]:[bl[0],bl[1],bl[2]])}}
      g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferSubData(g.ARRAY_BUFFER,STATIC*36,new Float32Array(V.slice(STATIC*9)));return tips}
    let CW=0,CH=0;
    function size(){const r=host.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,1.5);CW=Math.max(1,Math.round(r.width*d));CH=Math.max(1,Math.round(r.height*d));if(cs.width!==CW||cs.height!==CH){cs.width=CW;cs.height=CH}}
    return{draw(t,m,fl){size();const tips=oars(t);const n=V.length/9;
      g.viewport(0,0,CW,CH);g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
      g.useProgram(pr);g.bindVertexArray(vao);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
      g.uniform3fv(u.C,CAM);g.uniform3fv(u.F,FW);g.uniform3fv(u.RT,RTv);g.uniform3fv(u.UP,UPv);g.uniform3fv(u.SP,SHIP);g.uniform1f(u.FOC,FOC);g.uniform1f(u.ASP,CW/CH);g.uniform1f(u.T,t);
      g.uniform1f(u.ROLL,m.roll);g.uniform1f(u.PITCH,m.pitch);g.uniform1f(u.HEAVE,m.heave);g.uniform3fv(u.AIP,[SHIP[0],18.3+m.heave,SHIP[2]]);g.uniform3fv(u.LNP,[SHIP[0]+9.4,3.6+m.heave,SHIP[2]-.4]);g.uniform1f(u.FL,fl);g.uniform1f(u.FADE,1);
      g.uniform1f(u.MIR,1);g.depthMask(false);g.drawArrays(g.TRIANGLES,0,n);
      g.depthMask(true);g.clear(g.DEPTH_BUFFER_BIT);g.uniform1f(u.MIR,0);g.drawArrays(g.TRIANGLES,0,n);
      return tips},beam:BEAM,hu}
  })();
  // ship-local point -> screen, same pose as the 3D mesh (pitch then roll, plus heave)
  function P3(px,py,pz,m){const cp=Math.cos(m.pitch),sp=Math.sin(m.pitch);let X=px*cp-py*sp,Y=px*sp+py*cp,Z=pz;const c=Math.cos(m.roll),s=Math.sin(m.roll);return proj([SHIP[0]+X,SHIP[1]+Y*c-Z*s+m.heave,SHIP[2]+Y*s+Z*c])}
  // overlay for the 3D ship: rigging, lights, splashes and foam
  function drawShipFX(t,tips,fl){
    const m=shipPts(t),P=(a,b,c)=>P3(a,b,c||0,m);const base=P(0,0);if(!base)return null;const s=base[2];
    x.save();x.lineCap='round';
    const rope=(a,b,al)=>{const p=P(...a),q=P(...b);if(!p||!q)return;x.strokeStyle=`rgba(150,210,189,${al})`;x.lineWidth=Math.max(.6,.035*s);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(q[0],q[1]);x.stroke()};
    const top=[0,17.6,0];rope(top,[-11.1,4.1,0],.32);rope(top,[10.5,4.4,0],.32);
    for(const sd of [-1,1]){const z=sd*1.2;rope([0,17.2,0],[-1.2,2.1,z],.22);rope([0,17.2,0],[1.4,2.1,z],.22)}
    rope([-5.6,4.5,-.4],[-7.4,2.3,-1.0],.28);rope([6.25,4.5,-.4],[7.8,2.6,-1.0],.28);
    for(let k=0;k<6;k++){const xx=-5+k*2.1;rope([xx*1.05,15.7,-.4],[xx,4.9,-2.1],.12)}
    // oar splashes where blades meet the water
    (tips||[]).forEach((b,i)=>{if(b[1]>.05)return;const w=P(b[0],0,b[2]);if(!w)return;const k=.5+.5*Math.sin(t*6+i*1.7);x.fillStyle=`rgba(205,255,237,${.1+.1*k})`;x.beginPath();x.ellipse(w[0]+Math.sin(i*2.3)*.2*s,w[1],(.4+.25*k)*s,.09*s,0,0,7);x.fill();
      for(let d=0;d<3;d++){x.fillStyle='rgba(230,255,246,.35)';x.beginPath();x.arc(w[0]+(d-1)*.35*s,w[1]-(.2+.25*k)*s*(d%2?1:.6),.06*s,0,7);x.fill()}});
    // the eye glows, the stern lantern and the AI masthead light
    const e=P(-9.3,.95,-SHIP3D.beam(SHIP3D.hu(-9.3))-.02);if(e)glow(e[0],e[1],1.4*s,.4+.15*Math.sin(t*2));
    const sl=P(9.4,3.6,-.4);glow(sl[0],sl[1],2.2*s,.5);x.fillStyle='rgba(255,205,150,.95)';x.beginPath();x.arc(sl[0],sl[1],.16*s,0,7);x.fill();
    const tp=P(0,18.3,0),ai=1,pl=1+.06*Math.sin(t*5);glow(tp[0],tp[1],7*s*pl,.9);glow(tp[0],tp[1],1.5*s,1);x.fillStyle='#fff';x.beginPath();x.arc(tp[0],tp[1],.28*s,0,7);x.fill();
    x.save();x.globalCompositeOperation='lighter';x.globalAlpha=.55;const fg=x.createLinearGradient(tp[0]-30*s,0,tp[0]+30*s,0);fg.addColorStop(0,'rgba(120,255,208,0)');fg.addColorStop(.5,'rgba(210,255,239,.9)');fg.addColorStop(1,'rgba(120,255,208,0)');x.fillStyle=fg;x.fillRect(tp[0]-30*s,tp[1]-.08*s,60*s,.16*s);x.restore();
    // waterline foam and bow wave
    x.globalAlpha=.5;for(let i=0;i<44;i++){const u=i/43,xx=-12.4+u*23,w=P(xx,.02,-SHIP3D.beam(SHIP3D.hu(xx))-.05);if(!w)continue;x.fillStyle='rgba(195,245,227,.28)';x.fillRect(w[0],w[1]+Math.sin(t*3+i)*.1*s,.55*s,.07*s)}
    const rw=P(-12.6,.05,0);x.globalAlpha=.35+.15*Math.sin(t*2.4);x.fillStyle='rgba(220,255,242,.55)';x.beginPath();x.ellipse(rw[0]+.3*s,rw[1],1.3*s,.17*s,0,0,7);x.fill();
    x.restore();
    return{top:tp,s,base,sl,m}}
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
    let S;if(SHIP3D){const tips=SHIP3D.draw(t,m,fv);S=drawShipFX(t,tips,fv)}else S=drawShip(t,1,1,1);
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
