/* Cyclon — the deep forest (WebGL2).
   Home: a tree in the foreground holds a target, and an arrow flies into it. Scrolling walks you deeper into the woods.
   Other pages: the same forest, dimmed, drifting slowly. */
(function(){
  var home=!!document.querySelector('.hero');
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  var cv=document.createElement('canvas');cv.className='forest';cv.setAttribute('aria-hidden','true');
  var gl=null;try{gl=cv.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance'})}catch(e){}
  if(!gl){root.classList.add('no-forest');return}
  document.body.insertBefore(cv,document.body.firstChild);
  var ov=document.createElement('canvas');ov.className='forest-ov';ov.setAttribute('aria-hidden','true');cv.parentNode.insertBefore(ov,cv.nextSibling);
  var X=ov.getContext('2d');

  var VS='#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  var COMMON=`#version 300 es
precision highp float;
uniform vec2 R;uniform float T;uniform vec3 C;uniform float HERO;uniform vec4 ARW;uniform vec2 LS;
#define F 1.25
#define DZ 1.65
#define TRAILX -.35
const vec3 HC=vec3(1.05,0.,2.45);
const float HR=.44;
const vec3 N0=vec3(-.548,0.,-.837);
const float TR=.23;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.3);a*=.5;}return s;}
vec3 fogC(vec2 p){
  float g=exp(-length((p-LS)*vec2(1.,1.15))*2.1);
  float hz=exp(-abs(p.y+.06)*4.);
  vec3 c=mix(vec3(.008,.017,.014),vec3(.060,.135,.110),clamp(hz*.8+g*.7,0.,1.));
  return c+vec3(.32,.66,.54)*g*g*.75;
}
float glowM(vec2 p){return exp(-length((p-LS)*vec2(1.,1.2))*3.);}
`;
  var FS1=COMMON+`
out vec4 o;
const vec3 LK=vec3(-.36,.55,-.75);
float bark(vec2 q){
  vec2 w=q+vec2(.035*vn(q*vec2(5.,1.1))+.012*vn(q*vec2(14.,4.)),0.);
  float f=vn(vec2(w.x*10.,w.y*.62)),g=vn(vec2(w.x*18.+3.,w.y*3.1));
  float cr=smoothstep(.02,.19,abs(f-.5))*(.45+.55*smoothstep(.0,.1,abs(g-.5)));
  float top=.7+.3*vn(w*vec2(40.,12.));
  return .85*cr*top+.15*vn(q*vec2(80.,30.));
}
vec4 cylCap(vec3 ro,vec3 rd,vec3 pa,vec3 pb,float ra){
  vec3 ba=pb-pa,oc=ro-pa;float baba=dot(ba,ba),bard=dot(ba,rd),baoc=dot(ba,oc);
  float k2=baba-bard*bard,k1=baba*dot(oc,rd)-baoc*bard,k0=baba*dot(oc,oc)-baoc*baoc-ra*ra*baba;
  float h=k1*k1-k2*k0;if(h<0.)return vec4(-1.);
  h=sqrt(h);float t=(-k1-h)/k2;float y=baoc+t*bard;
  if(y>0.&&y<baba)return vec4(t,(oc+t*rd-ba*y/baba)/ra);
  t=(((y<0.)?0.:baba)-baoc)/bard;
  if(abs(k1+k2*t)<h)return vec4(t,ba*sign(y)/sqrt(baba));
  return vec4(-1.);
}
vec3 prj(vec3 P){float dz=max(P.z-C.z,.05);return vec3((P.xy-C.xy)*F/dz,dz);}
// the foreground tree and its target: returns colour and depth
vec4 hero(vec2 p){
  vec3 ro=C,rd=normalize(vec3(p,F));
  vec3 TC=HC+N0*(HR*.96)+vec3(0.,1.72,0.);
  vec3 A=TC+N0*.075,B=TC-N0*.03;
  vec4 ti=cylCap(ro,rd,A,B,TR);
  vec2 oc=ro.xz-HC.xz;float a=dot(rd.xz,rd.xz),b=dot(oc,rd.xz),c=dot(oc,oc)-HR*HR,h=b*b-a*c;
  float tt=-1.;if(h>0.)tt=(-b-sqrt(h))/a;
  vec3 col;
  if(ti.x>0.&&(tt<0.||ti.x<tt)){
    vec3 P=ro+rd*ti.x,n=ti.yzw;
    vec3 q=P-A;float ax=dot(q,N0);vec3 rad=q-N0*ax;float rho=length(rad)/TR;
    vec3 up=vec3(0.,1.,0.),rt=normalize(cross(up,N0));float an=atan(dot(rad,up),dot(rad,rt));
    vec3 straw=vec3(.40,.32,.19)*(.55+.6*vn(vec2(an*38.,rho*5.+ax*40.)));
    float dap=smoothstep(.25,.8,fbm(P.xy*2.2+vec2(T*.02,T*.015)));
    if(dot(n,N0)>.7){
      vec3 cream=vec3(.80,.77,.68),ink=vec3(.05,.055,.052),mint=vec3(.24,.98,.71);
      vec3 alb=rho<.2?mint:rho<.4?ink:rho<.6?cream:rho<.8?ink:cream;
      float ln=smoothstep(.006,0.,abs(fract(rho*5.+.5)-.5)/5.)*step(rho,.985);
      alb=mix(alb,ink*.6,ln*.5);
      float wear=smoothstep(.6,.76,fbm(vec2(an*3.,rho*7.)+3.));
      alb=mix(alb,straw,wear*.5);
      alb*=.86+.28*vn(vec2(an*70.,rho*45.));
      float dif=max(dot(n,LK),0.);
      col=alb*(.26+dif*(.30+.85*dap))+(rho<.2?mint*.18:vec3(0.));
      col=mix(col,straw*(.25+.5*dif),smoothstep(.9,.95,rho));
    }else{
      col=straw*(.22+.6*max(dot(n,LK),0.)*(.4+.7*dap));
    }
    float dz=P.z-C.z;
    return vec4(mix(col,fogC(p),1.-exp(-dz*.075)),dz);
  }
  if(tt>0.){
    vec3 P=ro+rd*tt;vec3 N=normalize(vec3(P.x-HC.x,0.,P.z-HC.z));
    float an=atan(N.z,N.x);vec2 q=vec2(an*HR,P.y);
    float e=.004,h0=bark(q),hx=bark(q+vec2(e,0.)),hy=bark(q+vec2(0.,e));
    vec3 tg=vec3(-N.z,0.,N.x);
    float face=smoothstep(.0,.45,dot(N,-rd));
    vec3 Nb=normalize(N-(tg*(hx-h0)/e+vec3(0.,1.,0.)*(hy-h0)/e)*.016*face);
    vec3 alb=mix(vec3(.011,.010,.009),vec3(.19,.17,.145),h0);
    float lich=smoothstep(.62,.8,fbm(q*vec2(5.,3.)+7.))*smoothstep(.4,.8,h0);
    alb=mix(alb,vec3(.26,.29,.24),lich*.55);
    float moss=smoothstep(.5,.78,fbm(q*vec2(3.,1.6)+1.3))*smoothstep(-.2,.7,N.x)*smoothstep(2.6,.6,P.y);
    alb=mix(alb,vec3(.05,.085,.045)*(.6+.6*h0),moss*.8);
    float dt=length(cross(P-TC,N0));
    float ao=mix(.4,1.,smoothstep(TR*.95,TR*1.4,dt));
    float sh=smoothstep(TR*.85,TR*1.15,length(cross(P+LK*.13-TC,N0)));
    float dif=max(dot(Nb,LK),0.);
    float dap=smoothstep(.3,.8,fbm(vec2(an*2.2+T*.015,P.y*1.1+T*.02)));
    vec3 amb=fogC(p)*1.3+vec3(.010,.014,.012);
    float rim=pow(1.-max(dot(N,-rd),0.),3.)*smoothstep(.5,-.8,N.x)*(.45+.55*h0);
    col=alb*(amb*ao*(.5+.5*h0)+dif*(.35+1.4*dap)*sh)+vec3(.45,.85,.70)*rim*.4;
    float dz=P.z-C.z;
    return vec4(mix(col,fogC(p),1.-exp(-dz*.075)),dz);
  }
  return vec4(0.,0.,0.,1e9);
}
vec3 ground(vec2 p,float dz){
  vec2 g=vec2(C.x+p.x*dz/F,C.z+dz);
  float tr=1.-smoothstep(.45,1.25,abs(g.x-TRAILX-.3*sin(g.y*.33)));
  float far=smoothstep(5.,16.,dz);
  float n=mix(fbm(g*1.6),.5,far);
  vec3 c=mix(vec3(.016,.019,.014),vec3(.045,.040,.030),n);
  c=mix(c,vec3(.065,.072,.058)*(.7+.5*n),tr*.8);
  float dap=mix(smoothstep(.45,.8,vn(g*.9+vec2(T*.03,0.))),.4,far);
  c*=.55+.9*dap*(.35+tr);
  float mist=mix(vn(vec2(g.x*.35+T*.05,g.y*.3)),.5,far);
  vec3 fc=fogC(p)+vec3(.03,.065,.052)*mist;
  return mix(c,fc,1.-exp(-dz*.075));
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  float px=1./R.y;
  float dzG=p.y<-.002?C.y*F/(-p.y):1e9;
  vec4 H=HERO>.5?hero(p):vec4(0.,0.,0.,1e9);
  float stopDz=min(H.w,dzG);
  vec3 col=vec3(0.);float Tr=1.;
  float k0=floor(C.z/DZ)+1.;
  for(int i=0;i<18;i++){
    if(Tr<.01)break;
    float k=k0+float(i);float dz=k*DZ-C.z;
    if(dz>stopDz)break;
    if(HERO>.5&&k<1.5)continue;
    float wx=C.x+p.x*dz/F,wy=C.y+p.y*dz/F;
    float pw=dz/F*px*1.3;
    float fogA=1.-exp(-dz*.085);
    float near=smoothstep(.45,1.3,dz);
    float cw=2.4,ci=floor(wx/cw);
    float best=0.,bu=0.,bid=0.;
    for(int j=-1;j<=1;j++){
      float cell=ci+float(j);vec2 id=vec2(cell,k);
      if(h21(id)<.2)continue;
      float xc=(cell+.2+.6*h21(id+vec2(3.1,7.7)))*cw;
      if(abs(xc-TRAILX)<1.25)continue;
      float r=.13+.34*pow(h21(id+vec2(5.3,1.9)),1.8);
      float xcy=xc+(h21(id+vec2(9.,2.))-.5)*.05*wy;
      float rr=r*(1.+.9*exp(-max(wy,0.)*2.6));
      float a=1.-smoothstep(-pw,pw,abs(wx-xcy)-rr);
      if(a>best){best=a;bu=(wx-xcy)/rr;bid=h21(id+vec2(1.7,4.4));}
    }
    float can=0.,ch=6.2+2.2*h21(vec2(k,3.3));
    if(wy>ch-1.6){float n=fbm(vec2(wx*.45,wy*.7)+k*11.7+vec2(T*.01,0.));can=smoothstep(.5,.58,n+(wy-ch)*.09);}
    float bu2=0.;
    if(wy<1.1&&abs(wx-TRAILX)>.9){float n=fbm(vec2(wx*1.1,wy*2.2)+k*7.3);bu2=smoothstep(.5,.56,n+(.55-wy)*.7-smoothstep(1.6,.9,abs(wx-TRAILX))*.3);}
    can=max(can,bu2);
    float a=max(best,can)*near;
    if(a>0.){
      vec3 sc;
      if(best>=can){
        float u=clamp(bu,-1.,1.);vec3 n=vec3(u,0.,-sqrt(max(1.-u*u,0.)));
        vec3 alb=mix(vec3(.050,.043,.036),vec3(.040,.052,.038),bid);
        float bk=1.;if(dz<9.)bk=.6+.55*(.6*vn(vec2(asin(u)*4.+bid*30.,wy*1.4))+.4*vn(vec2(asin(u)*9.,wy*4.)));
        float key=max(dot(n,LK),0.);
        float dap=smoothstep(.35,.75,vn(vec2(wy*.8+bid*9.,k*3.+T*.05)));
        float rim=pow(max(-u*sign(p.x-LS.x),0.),5.)*(.3+1.1*glowM(p));
        sc=alb*bk*(.35+key*(.7+1.1*dap))+vec3(.35,.75,.6)*rim*.22*(1.-fogA);
      }else sc=vec3(.018,.032,.026);
      float mist=vn(vec2(wx*.35+T*.05,k*1.7))*exp(-max(wy,0.)*1.1);
      sc=mix(sc,fogC(p)+vec3(.03,.065,.052)*mist,fogA);
      col+=Tr*a*sc;Tr*=1.-a;
    }
  }
  float m=0.;
  if(H.w<dzG&&H.w<1e8){col+=Tr*H.rgb;}
  else if(dzG<1e8){col+=Tr*ground(p,dzG);}
  else{col+=Tr*fogC(p);m=Tr*glowM(p);}
  o=vec4(col,m);
}`;
  var FS2=COMMON+`
in vec2 v;out vec4 o;
uniform sampler2D S;uniform vec2 LSU;uniform float DIM;uniform float RAYS;
float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
const vec3 LK=vec3(-.36,.55,-.75);
// the arrow, drawn on top of the scene (it is always the nearest thing)
void arrow(vec2 p,inout vec3 col){
  vec3 up=vec3(0.,1.,0.);
  vec3 TC=HC+N0*(HR*.96)+vec3(0.,1.72,0.),rt=normalize(cross(up,N0));
  vec3 I=TC+N0*.075+rt*.035+up*.03;
  vec3 d0=normalize(vec3(-.80,.10,-.58));
  vec3 ax=normalize(cross(d0,up));float w=ARW.y;
  vec3 dir=normalize(d0*cos(w)+cross(ax,d0)*sin(w));
  float L=.64;vec3 P0=I+dir*ARW.x,P1=P0+dir*L;
  if(P1.z-C.z<.15)return;
  vec2 s0=(P0.xy-C.xy)*F/(P0.z-C.z),s1=(P1.xy-C.xy)*F/(P1.z-C.z);
  float z0=P0.z-C.z,z1=P1.z-C.z;
  vec2 ab=s1-s0;float l2=dot(ab,ab);
  float hu=dot(p-s0,ab)/l2,hh=clamp(hu,0.,1.);
  vec2 cp=s0+ab*hh,nr=normalize(vec2(-ab.y,ab.x));if(nr.y<0.)nr=-nr;
  float sd=dot(p-cp,nr);
  float dzh=1./mix(1./z0,1./z1,hh);
  float aa=1.3/R.y;
  // shadow of the arrow on the target / bark
  if(ARW.x<.01){
    vec3 A=TC+N0*.075;
    vec3 Xh=P0+dir*L*hh;float dist=dot(Xh-A,N0);vec3 Xs=Xh-LK*dist/dot(LK,N0);
    vec2 ss0=s0,ss1=(Xs.xy-C.xy)*F/(Xs.z-C.z);
    vec2 sb=ss1-ss0;float sh2=clamp(dot(p-ss0,sb)/dot(sb,sb),0.,1.);
    float sdist=length(p-ss0-sb*sh2);
    float hsx=1.-smoothstep(.0,.012+sh2*.01,sdist);
    vec2 tcs=((TC+N0*.075).xy-C.xy)*F/((TC+N0*.075).z-C.z);float trs=TR*F/((TC+N0*.075).z-C.z);
    col*=1.-.5*hsx*smoothstep(1.,.6,sh2)*smoothstep(trs*1.02,trs*.9,length((p-tcs)*vec2(1.15,1.)));
    col*=1.-.55*exp(-length(p-s0)*90.);
  }
  vec3 b1=normalize(cross(dir,up)),b2=cross(b1,dir);
  float roll=ARW.w;
  float q=(hu-.70)/.24;
  vec3 axp=P0+dir*L*hh;
  // three vanes: back ones first, then the shaft, then the front ones
  vec3 vcol[3];float vcov[3];float vz[3];
  for(int k=0;k<3;k++){
    float ak=roll+float(k)*2.0944;vec3 vd=cos(ak)*b1+sin(ak)*b2;
    float ht=(q>0.&&q<1.)?.026*(1.-pow(1.-q,2.2)):0.;
    vec3 E=axp+vd*ht;vec2 se=(E.xy-C.xy)*F/(E.z-C.z);
    float ve=dot(se-cp,nr);
    float c=0.;
    if(ht>0.){float lo=min(0.,ve),hi=max(0.,ve);c=smoothstep(lo-aa,lo+aa,sd)*(1.-smoothstep(hi-aa,hi+aa,sd));c*=smoothstep(0.,.04,q)*smoothstep(1.,.97,q);}
    vec3 vnrm=normalize(cross(dir,vd));
    float lit=.35+.65*abs(dot(vnrm,LK));
    vcol[k]=(k==0?vec3(.24,.98,.71):vec3(.82,.80,.72))*lit;
    vcov[k]=c;vz[k]=vd.z;
  }
  for(int k=0;k<3;k++)if(vz[k]>0.)col=mix(col,vcol[k],vcov[k]*.95);
  float sr=.0068*F/dzh;
  float cov=1.-smoothstep(sr-aa,sr+aa,abs(sd));
  cov*=step(0.,hu)*step(hu,1.);
  if(cov>0.){
    float u=clamp(sd/sr,-1.,1.);
    float lit=.18+.82*smoothstep(-1.,.9,u);
    vec3 sc=vec3(.045,.048,.047)*lit*1.6;
    sc+=vec3(.70,.95,.85)*exp(-pow((u-.45)*3.5,2.))*.35;
    if(hh>.60&&hh<.66)sc=vec3(.24,.98,.71)*lit;
    if(hh>.975)sc=vec3(.24,.98,.71)*(.55+.45*lit)+vec3(.05,.2,.14);
    col=mix(col,sc,cov);
  }
  for(int k=0;k<3;k++)if(vz[k]<=0.)col=mix(col,vcol[k],vcov[k]*.95);
}
void main(){
  vec4 s=texture(S,v);vec3 col=s.rgb;
  vec2 d=(v-LSU)*(.92/40.);vec2 uv=v-d*hs(gl_FragCoord.xy+fract(T));float il=1.,acc=0.;
  for(int i=0;i<40;i++){uv-=d;acc+=texture(S,uv).a*il;il*=.962;}
  col+=vec3(.55,.95,.80)*(acc/40.)*RAYS;
  vec2 p=(gl_FragCoord.xy-.5*R)/R.y;
  if(ARW.z>.5)arrow(p,col);
  vec2 qv=v-.5;col*=1.-dot(qv,qv)*.85;
  col=mix(col,col*.32+vec3(.003,.007,.005),DIM);
  col+=(hs(gl_FragCoord.xy*1.37+fract(T*7.)*91.)-.5)*.016;
  o=vec4(col,1.);
}`;
  function sh(t,s){var x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x}
  function prog(f){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p}
  var P1,P2;
  try{P1=prog(FS1);P2=prog(FS2)}catch(e){if(window.console)console.warn('forest',e);cv.remove();ov.remove();root.classList.add('no-forest');return}
  var buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  function U(p,names){var o={};names.forEach(function(n){o[n]=gl.getUniformLocation(p,n)});return o}
  var N1=['R','T','C','HERO','ARW','LS'],u1=U(P1,N1),u2=U(P2,N1.concat(['S','LSU','DIM','RAYS']));
  var tex=gl.createTexture(),fb=gl.createFramebuffer();
  var small=innerWidth<760;
  var W=0,H=0,RW=0,RH=0,OD=1,scale=1,budget=home?(small?4.2e5:9e5):(small?2.6e5:4.5e5),lowF=1;
  function size(){
    W=innerWidth;H=innerHeight;scale=Math.min(1.5,Math.sqrt(budget*lowF/(W*H)));RW=Math.max(2,Math.round(W*scale));RH=Math.max(2,Math.round(H*scale));
    cv.width=RW;cv.height=RH;
    gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,RW,RH,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    OD=Math.min(window.devicePixelRatio||1,1.5);ov.width=Math.round(W*OD);ov.height=Math.round(H*OD);
  }
  size();layout();addEventListener('load',layout);setTimeout(layout,1500);

  // ---------- camera, arrow, particles ----------
  var Fc=1.25,mx=0,my=0,tmx=0,tmy=0,camZ=0,shake=0;
  if(!rm)addEventListener('pointermove',function(e){tmx=e.clientX/innerWidth*2-1;tmy=e.clientY/innerHeight*2-1},{passive:true});
  // where the camera stands so the target sits well on this screen: right of the title on wide screens, under it on narrow ones
  // on narrow screens: centre the target in the gap between the buttons and the first cards
  var narY=-.25;
  function layout(){if(!home)return;var c=document.querySelector('.hero .cta'),f=document.querySelector('.facts');if(!c||!f)return;
    var y=(c.getBoundingClientRect().bottom+f.getBoundingClientRect().top)/2+scrollY;narY=Math.max(-.4,Math.min(.1,(H/2-y)/H))}
  function heroCam(){
    var asp=W/H,k=Math.max(0,Math.min(1,(1.25-asp)/.75));
    var dz0=2.03+k*1.5,xs=(1-k)*Math.min(.477,asp*.5-.2)+k*(asp*.5-.13),ys=(1-k)*.089+k*narY;
    return[.775-xs*dz0/Fc,1.745-ys*dz0/Fc,2.03-dz0];
  }
  var tStart=performance.now()/1000,arrowT=null,hit=false,burst=[];
  if(home){
    if(rm||scrollY>innerHeight*.5)arrowT=-1;
    else arrowT=tStart+(root.classList.contains('oc-arrive')?1.35:.7);
  }
  function arrowState(t){
    if(!home)return[0,0,0,0];
    if(arrowT===-1)return[0,0,1,.5];
    var d=t-arrowT,FL=.3;
    if(d<0)return[0,0,0,0];
    if(d<FL){var e=d/FL;return[2.4*(1-e),0,1,.5+(1-e)*7]}
    if(!hit){hit=true;impact()}
    var k=d-FL;return[0,.10*Math.exp(-5.2*k)*Math.sin(k*44),1,.5];
  }
  function rnd(a,b){return a+Math.random()*(b-a)}
  // screen position of a world point (CSS px)
  var cam=[0,1.6,0];
  function toScreen(x,y,z){var dz=z-cam[2];if(dz<.08)return null;return[W/2+(x-cam[0])*Fc/dz*H,H/2-(y-cam[1])*Fc/dz*H,dz]}
  function impact(){
    shake=1;
    var TC=[1.05-.548*.44*.96,1.72,2.45-.837*.44*.96];
    var I=[TC[0]-.548*.075+.837*.035,1.75,TC[2]-.837*.075-.548*.035];
    for(var i=0;i<18;i++)burst.push({x:I[0],y:I[1],z:I[2],vx:rnd(-.9,.1),vy:rnd(-.2,.9),vz:rnd(-.9,-.2),l:rnd(.5,1),a:0,r:rnd(.004,.01)});
  }
  function sprite(r,c){var s=document.createElement('canvas');s.width=s.height=r*2;var x=s.getContext('2d'),g=x.createRadialGradient(r,r,0,r,r,r);g.addColorStop(0,'rgba('+c+',1)');g.addColorStop(.18,'rgba('+c+',.55)');g.addColorStop(.5,'rgba('+c+',.12)');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(0,0,r*2,r*2);return s}
  var GLOW=sprite(32,'150,255,214'),DUST=sprite(16,'210,255,238');
  var FF=[],i;for(i=0;i<(small?34:64);i++)FF.push({x:rnd(-7,7),y:rnd(.25,3.4),z:rnd(0,24),ph:rnd(0,6.3),sp:rnd(.5,1.4),r:rnd(.6,1.4)});
  var MOTE=[];for(i=0;i<(small?20:40);i++)MOTE.push({x:Math.random(),y:Math.random(),s:rnd(.2,1),ph:rnd(0,6.3)});
  var LEAF=[];for(i=0;i<(small?4:8);i++)LEAF.push(newLeaf(true));
  function newLeaf(any){return{x:rnd(-2.5,3),y:any?rnd(-.2,3.6):rnd(3.2,4),z:rnd(.9,4.2),rot:rnd(0,6.3),vr:rnd(-1.5,1.5),ph:rnd(0,6.3),sz:rnd(.025,.05),sp:rnd(.12,.25)}}
  function leafPath(s){X.beginPath();X.moveTo(-s,0);X.quadraticCurveTo(-s*.2,-s*.55,s,0);X.quadraticCurveTo(-s*.2,s*.55,-s,0);X.closePath()}
  function particles(t,dt,dim,LSp){
    X.setTransform(OD,0,0,OD,0,0);X.clearRect(0,0,W,H);
    var fade=1-dim*.6;
    // falling leaves (dark, near the camera)
    LEAF.forEach(function(L){
      L.y-=L.sp*dt;L.x+=Math.sin(t*.9+L.ph)*.12*dt;L.rot+=L.vr*dt;
      if(L.y<-.3||L.z-cam[2]<.3){var n=newLeaf(false);n.z=cam[2]+rnd(.9,4.2);Object.assign(L,n)}
      var s=toScreen(L.x+Math.sin(t*.7+L.ph)*.15,L.y,L.z);if(!s)return;
      var sz=L.sz*Fc/s[2]*H;if(sz<1.5)return;
      X.save();X.translate(s[0],s[1]);X.rotate(L.rot);X.scale(1,.55+.45*Math.sin(t*2+L.ph));
      leafPath(sz);X.fillStyle='rgba(6,12,9,'+(.85*fade)+')';X.fill();X.lineWidth=1;X.strokeStyle='rgba(120,230,190,'+(.18*fade)+')';X.stroke();X.restore();
    });
    X.globalCompositeOperation='lighter';
    // fireflies
    FF.forEach(function(f){
      var dz=((f.z-cam[2])%24+24)%24+.7;
      var wx=f.x+Math.sin(t*.3*f.sp+f.ph)*.45,wy=f.y+Math.sin(t*.47*f.sp+f.ph*1.3)*.28;
      var s=toScreen(wx,wy,cam[2]+dz);if(!s)return;
      var bl=.5+.5*Math.sin(t*f.sp*1.7+f.ph);bl=bl*bl*bl;
      var a=bl*Math.min(1,(dz-.7)*1.5)*Math.max(0,1-dz/24)*fade;if(a<.02)return;
      var r=(5+34*f.r/dz)*(small?.8:1);
      X.globalAlpha=a;X.drawImage(GLOW,s[0]-r,s[1]-r,r*2,r*2);
    });
    // dust in the light shafts
    var lx=W/2+LSp[0]*H,ly=H/2-LSp[1]*H;
    MOTE.forEach(function(m){
      var x=((m.x+t*.004*m.s+Math.sin(t*.2+m.ph)*.01)%1)*W,y=((m.y+t*.006*m.s)%1)*H;
      var dl=Math.hypot(x-lx,(y-ly)*.8)/H,a=Math.max(0,.7-dl)*(.4+.6*Math.sin(t*1.3+m.ph))*fade;if(a<.03)return;
      var r=1.5+m.s*2.5;X.globalAlpha=a*.7;X.drawImage(DUST,x-r,y-r,r*2,r*2);
    });
    X.globalAlpha=1;X.globalCompositeOperation='source-over';
    // straw and wood bits when the arrow hits
    if(burst.length){
      burst=burst.filter(function(b){
        b.a+=dt;if(b.a>b.l)return false;
        b.vy-=2.4*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
        var s=toScreen(b.x,b.y,b.z);if(!s)return false;
        var r=Math.max(1,b.r*Fc/s[2]*H);X.globalAlpha=1-b.a/b.l;X.fillStyle=Math.random()<.2?'#3dfab4':'#cdbb8a';
        X.fillRect(s[0]-r/2,s[1]-r/2,r,r*.6);return true});
      X.globalAlpha=1;
    }
  }

  // ---------- depth gauge (home) ----------
  var gauge=null,gFill,gDot,gVal;
  if(home){
    gauge=document.createElement('div');gauge.className='oc-gauge';gauge.setAttribute('aria-hidden','true');
    gauge.innerHTML='<span class="g-lab">INTO THE WOODS</span><div class="g-bar"><i class="g-fill"></i><b class="g-dot"></b></div><span class="g-val">0 m</span>';
    document.body.appendChild(gauge);gFill=gauge.querySelector('.g-fill');gDot=gauge.querySelector('.g-dot');gVal=gauge.querySelector('.g-val');
  }

  // ---------- render loop ----------
  var last=performance.now(),acc=0,nfr=0,running=true,lowCount=0,first=true,adapt=true,prevMs=0;
  function frame(now){
    if(!running)return;
    now=performance.now();
    if(!home&&!rm&&now-last<30){requestAnimationFrame(frame);return} // other pages: about 30 frames a second is plenty
    var t=now/1000,dt=Math.min(.05,(now-last)/1000);last=now;
    mx+=(tmx-mx)*Math.min(1,dt*2.5);my+=(tmy-my)*Math.min(1,dt*2.5);
    var maxS=Math.max(1,document.documentElement.scrollHeight-innerHeight),sy=scrollY;
    var hc=home?heroCam():[0,1.6,0];
    var tz=home?hc[2]+(rm?0:sy/innerHeight*2.4):(rm?0:(t-tStart)*.03+4);
    if(first){camZ=tz;first=false}
    camZ+=(tz-camZ)*Math.min(1,dt*(home?5:1));
    shake*=Math.exp(-dt*9);
    var asp=W/H,cx=hc[0]+(rm?0:Math.sin(t*.07)*.06+mx*.14)+shake*.006*Math.sin(t*90);
    cam=[cx,hc[1]+(rm?0:Math.sin(t*.11)*.025-my*.05),camZ];
    var heroOn=home&&camZ<1.85?1:0;
    var A=arrowState(t);if(!heroOn)A[2]=0;
    var LSp=[Math.min(.1,asp*.5-.12),.42];
    var dim=home?Math.min(.62,Math.max(0,(sy/innerHeight-.3)*.75)):.55;
    // pass 1: scene
    gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,RW,RH);gl.useProgram(P1);
    gl.uniform2f(u1.R,RW,RH);gl.uniform1f(u1.T,rm?3:t);gl.uniform3f(u1.C,cam[0],cam[1],cam[2]);gl.uniform1f(u1.HERO,heroOn);gl.uniform4f(u1.ARW,A[0],A[1],A[2],A[3]);gl.uniform2f(u1.LS,LSp[0],LSp[1]);
    gl.drawArrays(gl.TRIANGLES,0,3);
    // pass 2: light shafts, arrow, grade
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,RW,RH);gl.useProgram(P2);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(u2.S,0);
    gl.uniform2f(u2.R,RW,RH);gl.uniform1f(u2.T,rm?3:t);gl.uniform3f(u2.C,cam[0],cam[1],cam[2]);gl.uniform1f(u2.HERO,heroOn);gl.uniform4f(u2.ARW,A[0],A[1],A[2],A[3]);gl.uniform2f(u2.LS,LSp[0],LSp[1]);
    gl.uniform2f(u2.LSU,LSp[0]*RH/RW+.5,LSp[1]+.5);gl.uniform1f(u2.DIM,dim);gl.uniform1f(u2.RAYS,1.7);
    gl.drawArrays(gl.TRIANGLES,0,3);
    particles(rm?3:t,rm?0:dt,dim,LSp);
    if(gauge){var k=Math.min(1,sy/maxS);gauge.classList.toggle('on',sy>innerHeight*.45);gFill.style.transform='scaleY('+k+')';gDot.style.top=(k*100)+'%';gVal.textContent=Math.max(0,Math.round((camZ-hc[2])*4))+' m'}
    // keep it smooth: lower the resolution if frames are slow, but only while that actually helps
    // (some screens and browsers cap the frame rate whatever the resolution)
    if(!rm){acc+=dt;nfr++;if(nfr>=40){var ms=acc/nfr*1000;acc=0;nfr=0;
      if(adapt){if(prevMs){if(ms>prevMs*.88){lowF=Math.min(1,lowF/.7);size();adapt=false}prevMs=0}
        else if(ms>21&&lowF>.3){if(++lowCount>=2){prevMs=ms;lowF*=.7;size();lowCount=0}}else lowCount=0}}}
    if(!rm)requestAnimationFrame(frame);
  }
  function start(){if(!running){running=true;last=performance.now();if(!rm)requestAnimationFrame(frame)}}
  document.addEventListener('visibilitychange',function(){if(document.hidden)running=false;else start()});
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){size();layout();if(rm)frame(performance.now())},150)});
  if(rm){addEventListener('scroll',function(){frame(performance.now())},{passive:true})}
  cv.addEventListener('webglcontextlost',function(e){e.preventDefault();running=false});
  requestAnimationFrame(frame);
  window.__forest={size:function(){size()},cam:function(){return cam}};
})();
