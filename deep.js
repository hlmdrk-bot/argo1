/* Cyclon — the iceberg: its tip floats in the hero sea; scrolling takes you down along the submerged mass. */
(function(){
  var scene=document.querySelector('.hero .scene');if(!scene)return;
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  // canvases: one fixed behind the page (underwater), one inside the hero (tip above the water)
  var cv=document.createElement('canvas');cv.className='deep';cv.setAttribute('aria-hidden','true');
  document.body.insertBefore(cv,document.body.firstChild);
  var ct=document.createElement('canvas');ct.className='bergtip';ct.setAttribute('aria-hidden','true');scene.appendChild(ct);
  var X=cv.getContext('2d'),XT=ct.getContext('2d');
  var DPR=Math.min(window.devicePixelRatio||1,1.5);
  var G=null; // geometry
  // ---------- caustic light tile (Worley F2-F1), bokeh and glow sprites ----------
  var CAU=(function(){var N=256,c=document.createElement('canvas');c.width=c.height=N;var x=c.getContext('2d'),im=x.createImageData(N,N),G2=7,cell=N/G2,R=rng(3),P=[];
    for(var j=0;j<G2;j++)for(var i=0;i<G2;i++)P.push([(i+R())*cell,(j+R())*cell]);
    for(var y=0;y<N;y++)for(var xx=0;xx<N;xx++){var f1=1e9,f2=1e9,ci=Math.floor(xx/cell),cj=Math.floor(y/cell);
      for(var dj=-1;dj<=1;dj++)for(var di=-1;di<=1;di++){var ii=(ci+di+G2)%G2,jj=(cj+dj+G2)%G2,p=P[jj*G2+ii],px=p[0]+(ci+di-ii)*cell,py=p[1]+(cj+dj-jj)*cell,d=Math.hypot(xx-px,y-py);
        if(d<f1){f2=f1;f1=d}else if(d<f2)f2=d}
      var e=Math.max(0,1-(f2-f1)/13),v=Math.pow(e,2.2)*200,o=(y*N+xx)*4;im.data[o]=170;im.data[o+1]=228;im.data[o+2]=255;im.data[o+3]=v}
    x.putImageData(im,0,0);var c2=document.createElement('canvas');c2.width=c2.height=N;var x2=c2.getContext('2d');if('filter' in x2)x2.filter='blur(1.6px)';x2.drawImage(c,0,0);return c2})();
  var CAUP=null;function cauPat(ctx){return ctx.createPattern(CAU,'repeat')}
  function sprite(r,stops){var c=document.createElement('canvas');c.width=c.height=r*2;var x=c.getContext('2d'),g=x.createRadialGradient(r,r,0,r,r,r);stops.forEach(function(s){g.addColorStop(s[0],s[1])});x.fillStyle=g;x.fillRect(0,0,r*2,r*2);return c}
  var BOKEH=sprite(64,[[0,'rgba(190,255,229,.55)'],[.55,'rgba(150,255,214,.22)'],[1,'rgba(150,255,214,0)']]);
  var JGLOW=sprite(64,[[0,'rgba(127,255,199,.55)'],[.35,'rgba(110,255,203,.18)'],[1,'rgba(100,255,211,0)']]);
  // depth gauge (decorative)
  var gauge=document.createElement('div');gauge.className='oc-gauge';gauge.setAttribute('aria-hidden','true');
  gauge.innerHTML='<span class="g-lab">DEPTH</span><div class="g-bar"><i class="g-fill"></i><b class="g-dot"></b></div><span class="g-val">0 m</span>';
  document.body.appendChild(gauge);var gFill=gauge.querySelector('.g-fill'),gDot=gauge.querySelector('.g-dot'),gVal=gauge.querySelector('.g-val');
  var lastSy=scrollY,V=0;
  // ---------- helpers ----------
  function rng(s){return function(){s=(s*16807)%2147483647;return (s-1)/2147483646}}
  function inside(p,poly){var c=false;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];if(((a[1]>p[1])!=(b[1]>p[1]))&&(p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]))c=!c}return c}
  function circ(P,a,b,c){var ax=P[a][0],ay=P[a][1],bx=P[b][0],by=P[b][1],cx=P[c][0],cy=P[c][1];var d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by));if(Math.abs(d)<1e-9)d=1e-9;
    var ux=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d,uy=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d;
    return{a:a,b:b,c:c,x:ux,y:uy,r:(ax-ux)*(ax-ux)+(ay-uy)*(ay-uy)}}
  function delaunay(pts){var P=pts.slice(),n=P.length,mnx=1e9,mny=1e9,mxx=-1e9,mxy=-1e9;
    P.forEach(function(p){mnx=Math.min(mnx,p[0]);mny=Math.min(mny,p[1]);mxx=Math.max(mxx,p[0]);mxy=Math.max(mxy,p[1])});
    var d=Math.max(mxx-mnx,mxy-mny)*20,mx=(mnx+mxx)/2,my=(mny+mxy)/2;P.push([mx-d,my-d],[mx,my+d],[mx+d,my-d]);
    var T=[circ(P,n,n+1,n+2)];
    for(var i=0;i<n;i++){var p=P[i],E=[],K=[];
      for(var k=0;k<T.length;k++){var t=T[k],dx=p[0]-t.x,dy=p[1]-t.y;if(dx*dx+dy*dy<t.r){E.push([t.a,t.b],[t.b,t.c],[t.c,t.a])}else K.push(t)}
      for(var e=0;e<E.length;e++){var u=E[e],dup=false;for(var f=0;f<E.length;f++){if(f!==e&&((E[f][0]===u[1]&&E[f][1]===u[0])||(E[f][0]===u[0]&&E[f][1]===u[1]))){dup=true;break}}if(!dup)K.push(circ(P,u[0],u[1],i))}
      T=K}
    return T.filter(function(t){return t.a<n&&t.b<n&&t.c<n})}
  function facets(pts,zs,poly,L){var T=delaunay(pts),out=[];
    T.forEach(function(t){var A=pts[t.a],B=pts[t.b],C=pts[t.c];var cen=[(A[0]+B[0]+C[0])/3,(A[1]+B[1]+C[1])/3];if(!inside(cen,poly))return;
      var ux=B[0]-A[0],uy=B[1]-A[1],uz=zs[t.b]-zs[t.a],vx=C[0]-A[0],vy=C[1]-A[1],vz=zs[t.c]-zs[t.a];
      var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(nz<0){nx=-nx;ny=-ny;nz=-nz}var l=Math.hypot(nx,ny,nz)||1;
      var s=Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/l);
      out.push({p:[A[0],A[1],B[0],B[1],C[0],C[1]],cy:cen[1],cx:cen[0],s:s,ph:Math.random()*6.28,y0:Math.min(A[1],B[1],C[1]),y1:Math.max(A[1],B[1],C[1])})});
    return out}
  // ---------- geometry (document coordinates) ----------
  function build(){
    var vw=document.documentElement.clientWidth,narrow=vw<861,R=rng(7);
    var r=scene.getBoundingClientRect(),sTop=r.top+scrollY,sH=r.height;
    var Yw=sTop+sH*(narrow?.62:.74),cx=vw*(narrow?.93:.9);
    var W0=Math.max(140,Math.min(340,vw*(narrow?.24:.17))),Ht=Math.max(90,Math.min(260,sH*(narrow?.36:.3)));
    var docH=document.documentElement.scrollHeight,endEl=document.querySelector('.final')||document.querySelector('.ft'),endY=endEl?endEl.getBoundingClientRect().top+scrollY-60:docH*.9,Hb=Math.max(700,endY-Yw);
    var Wmax=narrow?vw*1.05:Math.max(700,Math.min(1250,vw*.62));
    function width(v){var g=v<.3?1-Math.pow(1-v/.3,2.2):1;var w=W0+(Wmax-W0)*g;if(v>.42)w*=Math.pow(Math.max(0,1-(v-.42)/.58),.75);return w}
    function drift(v){return vw*(Math.sin(v*4.2)*.035-v*.06)}
    // body outline
    var steps=Math.ceil(Hb/80),Lp=[],Rp=[];
    for(var i=0;i<=steps;i++){var v=i/steps,y=Yw+v*Hb,w=width(v),c=cx+drift(v),j=(i>0&&i<steps)?1:0;
      Lp.push([c-w/2+(R()-.5)*.09*w*j,y+(R()-.5)*30*j]);Rp.push([c+w/2+(R()-.5)*.09*w*j,y+(R()-.5)*30*j])}
    Rp[steps]=Lp[steps];
    var poly=Lp.concat(Rp.slice(0,steps).reverse());
    var pts=poly.map(function(p){return p.slice()}),zs=pts.map(function(){return 0});
    var g=narrow?72:96;
    for(var y2=Yw+g*.5;y2<Yw+Hb;y2+=g){var v2=(y2-Yw)/Hb,w2=width(v2),c2=cx+drift(v2);
      for(var x2=c2-w2/2+g*.5;x2<c2+w2/2-g*.3;x2+=g){var q=[x2+(R()-.5)*g*.7,y2+(R()-.5)*g*.7];if(!inside(q,poly))continue;
        var dE=Math.min(q[0]-(c2-w2/2),(c2+w2/2)-q[0]);if(dE<g*.35)continue;pts.push(q);zs.push(Math.sqrt(dE)*9+(R()-.5)*g*.9)}}
    var body=facets(pts,zs,poly,[.25,-.9,.36]);
    // tip above the water
    var TP=[[-.5,0],[-.44,.16],[-.36,.28],[-.27,.33],[-.2,.58],[-.11,.7],[-.04,.95],[.03,1],[.09,.82],[.15,.76],[.22,.6],[.29,.64],[.35,.45],[.42,.28],[.47,.12],[.5,0]];
    var tpoly=TP.map(function(p,k){var jx=(k>0&&k<TP.length-1)?(R()-.5)*.03:0;return[cx+(p[0]+jx)*W0,Yw-p[1]*Ht]});
    var tp=tpoly.map(function(p){return p.slice()}),tz=tp.map(function(){return 0});
    var gt=Math.max(26,Ht/5);
    for(var y3=Yw-gt*.5;y3>Yw-Ht;y3-=gt)for(var x3=cx-W0/2;x3<cx+W0/2;x3+=gt){var q2=[x3+(R()-.5)*gt*.6,y3+(R()-.5)*gt*.6];if(!inside(q2,tpoly))continue;
      var dd=1e9;for(var m=0;m<tpoly.length;m++){dd=Math.min(dd,Math.hypot(q2[0]-tpoly[m][0],q2[1]-tpoly[m][1]))}tp.push(q2);tz.push(dd*1.1+(R()-.5)*gt)}
    var tip=facets(tp,tz,tpoly,[.55,-.55,.63]);
    G={vw:vw,narrow:narrow,Yw:Yw,Hb:Hb,cx:cx,W0:W0,Ht:Ht,sTop:sTop,sH:sH,poly:poly,tpoly:tpoly,docH:docH,
      snow:Array.from({length:narrow?14:34},function(){var z=Math.random();return{x:Math.random(),y:Math.random(),z:z,s:.4+z*1.4,a:.05+z*.16,sp:.15+z*.55}}),
      bokeh:Array.from({length:narrow?3:7},function(){return{x:Math.random(),y:Math.random(),r:16+Math.random()*30,a:.04+Math.random()*.06,sp:1.15+Math.random()*.4}}),
      schools:[{v:.27,n:narrow?12:22,dir:-1,spd:34,sz:1,R:rng(21)},{v:.6,n:narrow?8:14,dir:1,spd:26,sz:.8,R:rng(33)}].map(function(sc){sc.f=Array.from({length:sc.n},function(){return{ox:(sc.R()-.5)*240,oy:(sc.R()-.5)*80,ph:sc.R()*6.28,s:.7+sc.R()*.5}});return sc}),
      jelly:[{fx:.08,v:.44,r:30,ph:0},{fx:.93,v:.58,r:24,ph:2},{fx:.16,v:.72,r:40,ph:4},{fx:.86,v:.86,r:28,ph:1}]};
    bakeBody(body);bakeTip(tip);
  }
  // ---------- pre-rendered, softened ice (no facet lines) ----------
  function soft(src,px){var c=document.createElement('canvas');c.width=src.width;c.height=src.height;var x=c.getContext('2d');
    if('filter' in x){x.filter='blur('+px+'px)';x.drawImage(src,0,0);x.filter='none'}
    else{var t=document.createElement('canvas');t.width=Math.max(1,src.width>>2);t.height=Math.max(1,src.height>>2);t.getContext('2d').drawImage(src,0,0,t.width,t.height);x.imageSmoothingQuality='high';x.drawImage(t,0,0,c.width,c.height)}
    return c}
  function fillTris(x,T,col){T.forEach(function(f){var p=f.p;x.fillStyle=col(f);x.beginPath();x.moveTo(p[0],p[1]);x.lineTo(p[2],p[3]);x.lineTo(p[4],p[5]);x.closePath();x.fill()})}
  function bakeBody(T){
    var mnx=1e9,mxx=-1e9;G.poly.forEach(function(p){mnx=Math.min(mnx,p[0]);mxx=Math.max(mxx,p[0])});
    var k=.5,pad=30,W=Math.ceil((mxx-mnx+pad*2)*k),H=Math.ceil((G.Hb+pad*2)*k);
    var a=document.createElement('canvas');a.width=W;a.height=H;var x=a.getContext('2d');x.scale(k,k);x.translate(pad-mnx,pad-G.Yw);
    fillTris(x,T,function(f){var v=(f.cy-G.Yw)/G.Hb,l=Math.max(0,Math.min(1,(.3+.5*f.s)*(.45+.55*Math.exp(-v*2.4))+.04));
      return 'rgb('+((10+96*l)|0)+','+((34+196*l)|0)+','+((32+168*l)|0)+')'});
    // soft vertical melt texture (blurred with the ice, no hard lines)
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-atop';var R=rng(11);for(var i=0;i<W/10;i++){var sx=R()*W,len=H*(.05+R()*.25),sy=R()*H;x.fillStyle='rgba(200,255,233,'+(.03+R()*.04)+')';x.fillRect(sx,sy,2+R()*3,len)}x.globalCompositeOperation='source-over';
    var b=soft(a,5),y=b.getContext('2d');
    y.globalAlpha=.22;y.drawImage(a,0,0);y.globalAlpha=1;           // faint crystalline structure, no outlines
    y.globalCompositeOperation='source-atop';
    // volume: darker toward both sides, light from above-left
    var gx=y.createLinearGradient(0,0,W,0);gx.addColorStop(0,'rgba(11,21,17,.55)');gx.addColorStop(.35,'rgba(170,255,221,.10)');gx.addColorStop(.7,'rgba(11,21,17,0)');gx.addColorStop(1,'rgba(11,21,17,.6)');y.fillStyle=gx;y.fillRect(0,0,W,H);
    // depth: deeper = darker and more transparent
    var gy=y.createLinearGradient(0,0,0,H);gy.addColorStop(0,'rgba(150,255,213,.12)');gy.addColorStop(.25,'rgba(0,0,0,0)');gy.addColorStop(1,'rgba(8,15,13,.55)');y.fillStyle=gy;y.fillRect(0,0,W,H);
    y.globalCompositeOperation='destination-in';var ga=y.createLinearGradient(0,0,0,H);ga.addColorStop(0,'rgba(0,0,0,.95)');ga.addColorStop(1,'rgba(0,0,0,.5)');y.fillStyle=ga;y.fillRect(0,0,W,H);
    y.globalCompositeOperation='source-over';
    G.bimg=b;G.bk=k;G.bx=mnx-pad;G.by=G.Yw-pad}
  function bakeTip(T){
    var mnx=G.cx-G.W0*.6,mny=G.Yw-G.Ht-20,k=DPR,W=Math.ceil(G.W0*1.2*k),H=Math.ceil((G.Ht+24)*k);
    var a=document.createElement('canvas');a.width=W;a.height=H;var x=a.getContext('2d');x.scale(k,k);x.translate(-mnx,-mny);
    fillTris(x,T,function(f){var l=Math.min(1,f.s*.9+.12);return 'rgb('+((44+186*l)|0)+','+((62+186*l)|0)+','+((58+180*l)|0)+')'});
    var b=soft(a,1.8*k),y=b.getContext('2d');y.globalAlpha=.3;y.drawImage(a,0,0);y.globalAlpha=1;
    y.globalCompositeOperation='source-atop';
    var gx=y.createLinearGradient(0,0,W,0);gx.addColorStop(0,'rgba(21,34,29,.35)');gx.addColorStop(.55,'rgba(255,255,255,0)');gx.addColorStop(1,'rgba(220,255,242,.12)');y.fillStyle=gx;y.fillRect(0,0,W,H);
    var gv=y.createLinearGradient(0,0,0,H);gv.addColorStop(0,'rgba(255,255,255,.18)');gv.addColorStop(.6,'rgba(255,255,255,0)');gv.addColorStop(1,'rgba(33,67,55,.35)');y.fillStyle=gv;y.fillRect(0,0,W,H);
    y.globalCompositeOperation='source-over';
    // soft snow crest
    y.save();y.scale(k,k);y.translate(-mnx,-mny);y.filter&&(y.filter='blur(.6px)');y.strokeStyle='rgba(255,255,255,.45)';y.lineWidth=1.6;y.beginPath();
    G.tpoly.forEach(function(p,i){i?y.lineTo(p[0],p[1]):y.moveTo(p[0],p[1])});y.stroke();y.restore();
    G.timg=b;G.tk=k;G.tx=mnx;G.ty=mny}
  function fit(c,w,h){var W=Math.round(w*DPR),H=Math.round(h*DPR);if(c.width!==W||c.height!==H){c.width=W;c.height=H}}
  function polyPath(x,offY,bob){x.beginPath();G.poly.forEach(function(p,k){var yy=p[1]-offY+bob;k?x.lineTo(p[0],yy):x.moveTo(p[0],yy)});x.closePath()}
  // ---------- drawing ----------
  function drawBody(x,offY,t,vh){
    var bob=Math.sin(t*.7)*3,A=G.narrow?.55:.85,b=G.bimg,k=G.bk;
    var top=offY-G.by-bob,sy=Math.max(0,top*k),sh=Math.min(b.height-sy,(vh+2)*k);if(sh<=0)return;
    x.globalAlpha=A;x.drawImage(b,0,sy,b.width,sh,G.bx,(sy/k)+G.by-offY+bob,b.width/k,sh/k);x.globalAlpha=1;
    // moving caustic light network on the upper part of the ice
    var cTop=G.Yw-offY,cBot=G.Yw+G.Hb*.4-offY;if(cBot<0||cTop>vh)return;
    x.save();polyPath(x,offY,bob);x.clip();x.globalCompositeOperation='lighter';
    caustics(x,t,G.vw,cTop,cBot,.32,1.7);x.restore()}
  function caustics(x,t,w,y0,y1,amp,sc){var p=cauPat(x);if(!p||!p.setTransform)return;var bands=7,h=(y1-y0)/bands;
    for(var L=0;L<2;L++){var m=new DOMMatrix().translate(Math.sin(t*.13+L)*60+t*(L?-9:11),y0+t*(L?7:-5)).scale(sc*(L?1.35:1));p.setTransform(m);x.fillStyle=p;
      for(var b=0;b<bands;b++){var yy=y0+b*h;if(yy+h<0||yy>innerHeight)continue;x.globalAlpha=amp*(1-b/bands)*(L?.6:1)*(.75+.25*Math.sin(t*1.1+b+L));x.fillRect(0,Math.max(0,yy),w,h+1)}}
    x.globalAlpha=1}
  function fishes(t,sy,vh){var vw=G.vw;
    G.schools.forEach(function(sc){var span=vw+700,cx=sc.dir<0?vw+350-((t*sc.spd)%span):-350+((t*sc.spd)%span),cy=G.Yw+G.Hb*sc.v+Math.sin(t*.25+sc.v*9)*50-sy;
      if(cy<-120||cy>vh+120)return;
      sc.f.forEach(function(f){var x=cx+f.ox+Math.sin(t*1.4+f.ph)*8,y=cy+f.oy+Math.sin(t*1.9+f.ph)*5,z=f.s*sc.sz,tail=Math.sin(t*11+f.ph)*.45;
        X.save();X.translate(x,y);X.scale(sc.dir*-z,z);X.globalAlpha=.8;
        X.fillStyle='rgba(20,34,29,.9)';X.beginPath();X.ellipse(0,0,9,3.2,0,0,6.283);X.fill();
        X.save();X.translate(8,0);X.rotate(tail);X.beginPath();X.moveTo(0,0);X.lineTo(6,-3.6);X.lineTo(6,3.6);X.closePath();X.fill();X.restore();
        X.strokeStyle='rgba(150,255,214,.22)';X.lineWidth=.8;X.beginPath();X.ellipse(0,0,9,3.2,0,Math.PI*1.05,Math.PI*1.95);X.stroke();X.restore()})});
    X.globalAlpha=1}
  function jellies(t,sy,vh){var vw=G.vw;
    G.jelly.forEach(function(j){var x=vw*j.fx+Math.sin(t*.21+j.ph)*24,y=G.Yw+G.Hb*j.v+Math.sin(t*.33+j.ph)*40-sy,r=j.r*(G.narrow?.7:1);if(y<-r*5||y>vh+r*2)return;
      var p=Math.sin(t*1.7+j.ph),bw=r*(1+.09*p),bh=r*.78*(1-.12*p);
      X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.55+.15*p;X.drawImage(JGLOW,x-r*3,y-r*2.6,r*6,r*6);X.restore();
      // tentacles
      X.lineCap='round';for(var k=0;k<7;k++){var bx=x+(k/6-.5)*bw*1.6,len=r*(2+(k%3)*.5);X.strokeStyle='rgba(170,255,220,'+(k%2?.18:.26)+')';X.lineWidth=k%3?1:1.6;X.beginPath();X.moveTo(bx,y);
        for(var q=1;q<=8;q++){var u=q/8;X.lineTo(bx+Math.sin(t*1.3+k+u*5+j.ph)*r*.28*u,y+len*u)}X.stroke()}
      // bell
      var g=X.createLinearGradient(0,y-bh,0,y);g.addColorStop(0,'rgba(170,255,219,.42)');g.addColorStop(1,'rgba(120,255,215,.10)');X.fillStyle=g;
      X.beginPath();X.ellipse(x,y,bw,bh,0,Math.PI,0);X.quadraticCurveTo(x,y+bh*.25,x-bw,y);X.fill();
      X.strokeStyle='rgba(200,255,231,.55)';X.lineWidth=1.2;X.beginPath();X.ellipse(x,y,bw,bh,0,Math.PI,0);X.stroke();
      X.fillStyle='rgba(230,255,244,.18)';X.beginPath();X.ellipse(x-bw*.3,y-bh*.55,bw*.25,bh*.18,-.4,0,6.283);X.fill()});
    X.globalAlpha=1}
  function frameDeep(t){
    var vw=G.vw,vh=window.innerHeight,sy=scrollY;fit(cv,vw,vh);X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,vw,vh);
    var maxS=Math.max(1,G.docH-vh),depth=Math.min(1,Math.max(0,sy/maxS));
    X.globalAlpha=1;X.fillStyle='rgba(6,11,9,'+(.45*depth)+')';X.fillRect(0,0,vw,vh);
    var s=G.Yw-sy;
    if(s>-900){var gl=X.createLinearGradient(0,s,0,s+620);gl.addColorStop(0,'rgba(70,230,169,.24)');gl.addColorStop(1,'rgba(70,230,169,0)');X.fillStyle=gl;X.fillRect(0,Math.max(0,s),vw,620);
      X.save();X.globalCompositeOperation='lighter';
      for(var k=0;k<6;k++){var bx=vw*(.1+k*.16)+Math.sin(t*.22+k)*50,sw=70+30*Math.sin(k*2.1);var rg=X.createLinearGradient(0,s,0,s+760);rg.addColorStop(0,'rgba(140,255,211,'+(.05+.025*Math.sin(t*.6+k*1.7))+')');rg.addColorStop(1,'rgba(140,255,211,0)');
        X.fillStyle=rg;X.beginPath();X.moveTo(bx,s);X.lineTo(bx+sw,s);X.lineTo(bx+sw*2.2+160,s+760);X.lineTo(bx+120,s+760);X.closePath();X.fill()}
      X.restore()}
    // light ripples in the shallow water just under the surface
    if(s>-700&&s<vh){X.save();X.globalCompositeOperation='lighter';caustics(X,t,vw,Math.max(0,s),s+700,.05,2.4);X.restore()}
    drawBody(X,sy,t,vh);
    var dv=sy-lastSy;lastSy=sy;V=V*.82+dv*.18;var str=Math.max(-60,Math.min(60,V*2.2));
    jellies(t,sy,vh);fishes(t,sy,vh);
    // drifting particles in three depths; they streak when you dive fast
    X.lineCap='round';
    G.snow.forEach(function(p){var y=((p.y*vh-sy*p.sp-t*6*p.sp)%(vh+20)+vh+20)%(vh+20)-10;var x=p.x*vw+Math.sin(t*.4+p.y*20)*6;
      X.globalAlpha=p.a;if(Math.abs(str)>3){X.strokeStyle='#cfffed';X.lineWidth=p.s*1.6;X.beginPath();X.moveTo(x,y);X.lineTo(x,y+str*p.sp);X.stroke()}else{X.fillStyle='#cfffed';X.beginPath();X.arc(x,y,p.s,0,6.283);X.fill()}});
    X.save();X.globalCompositeOperation='lighter';
    G.bokeh.forEach(function(p){var y=((p.y*vh*1.6-sy*p.sp-t*4)%(vh+200)+vh+200)%(vh+200)-100;var x=p.x*vw+Math.sin(t*.25+p.y*9)*20;X.globalAlpha=p.a;X.drawImage(BOKEH,x-p.r,y-p.r-Math.abs(str)*.3,p.r*2,p.r*2+Math.abs(str)*.6)});
    X.restore();
    // depth gauge
    var u=Math.min(1,Math.max(0,(sy+vh*.5-G.Yw)/G.Hb)),on=sy+vh*.5>G.Yw;
    gauge.classList.toggle('on',on);if(on){gFill.style.transform='scaleY('+u+')';gDot.style.top=(u*100)+'%';gVal.textContent='−'+Math.round(u*240)+' m'}
    X.globalAlpha=1}
  function frameTip(t){
    var r=scene.getBoundingClientRect();if(r.bottom<0||r.top>window.innerHeight)return;
    var w=r.width,h=r.height;fit(ct,w,h);XT.setTransform(DPR,0,0,DPR,0,0);XT.clearRect(0,0,w,h);
    var off=G.sTop,bob=Math.sin(t*.7)*3,wy=G.Yw-off+bob;
    // submerged mass seen through the water, fading in toward the bottom of the hero
    drawBody(XT,off,t,h);
    XT.globalCompositeOperation='destination-in';var ga=XT.createLinearGradient(0,wy,0,h);ga.addColorStop(0,'rgba(0,0,0,.22)');ga.addColorStop(1,'rgba(0,0,0,.75)');XT.fillStyle=ga;XT.fillRect(0,0,w,h);
    XT.globalCompositeOperation='source-over';
    // tip above the water
    XT.drawImage(G.timg,G.tx,G.ty-off+bob,G.timg.width/G.tk,G.timg.height/G.tk);
    // slow moonlight sheen
    XT.save();XT.beginPath();G.tpoly.forEach(function(p,k){var yy=p[1]-off+bob;k?XT.lineTo(p[0],yy):XT.moveTo(p[0],yy)});XT.closePath();XT.clip();
    var sx=G.cx-G.W0*.7+((t*.05)%1)*G.W0*1.6,sg=XT.createLinearGradient(sx-60,0,sx+60,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(230,255,246,.10)');sg.addColorStop(1,'rgba(255,255,255,0)');XT.fillStyle=sg;XT.fillRect(sx-60,wy-G.Ht-10,120,G.Ht+10);XT.restore();
    // waterline: dark contact band + soft foam
    var x0=G.cx-G.W0*.56,x1=G.cx+G.W0*.56;
    XT.fillStyle='rgba(10,18,15,.45)';XT.beginPath();XT.moveTo(x0,wy);for(var x=x0;x<=x1;x+=6)XT.lineTo(x,wy+Math.sin(x*.05+t*2)*1.5);XT.lineTo(x1,wy+8);XT.lineTo(x0,wy+8);XT.closePath();XT.fill();
    XT.strokeStyle='rgba(235,255,247,.6)';XT.lineWidth=1.4;XT.beginPath();for(var x4=x0;x4<=x1;x4+=5){var yy4=wy+Math.sin(x4*.06+t*2.2)*1.6+Math.sin(x4*.17-t*3)*.8;x4===x0?XT.moveTo(x4,yy4):XT.lineTo(x4,yy4)}XT.stroke();
    XT.save();XT.globalCompositeOperation='lighter';for(var k=0;k<12;k++){var gx2=x0+(k/11)*(x1-x0)+Math.sin(t*1.3+k)*6,gy2=wy+12+((k*37)%40)+Math.sin(t*2+k)*2;XT.fillStyle='rgba(190,255,231,'+(.08+.07*Math.sin(t*3+k*1.7))+')';XT.fillRect(gx2,gy2,10+(k%3)*8,1.2)}XT.restore()}
  // ---------- loop ----------
  function all(t){if(!G)return;frameDeep(t);frameTip(t)}
  var t0=performance.now(),last=0,lastDraw=0,lastY=-1;
  function loop(now){var t=(now-t0)/1000;if(scrollY!==lastY||now-lastDraw>32){lastY=scrollY;lastDraw=now;all(t)}
    if(now-last>1500){last=now;var dh=document.documentElement.scrollHeight;if(Math.abs(dh-G.docH)>40||document.documentElement.clientWidth!==G.vw)build()}
    requestAnimationFrame(loop)}
  function start(){build();if(rm){all(0);addEventListener('scroll',function(){all(0)},{passive:true});addEventListener('resize',function(){build();all(0)})}else{addEventListener('resize',build);requestAnimationFrame(loop)}}
  if(document.readyState==='complete')start();else addEventListener('load',start);
})();
