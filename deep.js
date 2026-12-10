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
    var Yw=sTop+sH*(narrow?.62:.74),cx=vw*(narrow?.84:.86);
    var W0=Math.max(150,Math.min(380,vw*(narrow?.3:.2))),Ht=Math.max(90,Math.min(260,sH*(narrow?.36:.3)));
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
      snow:Array.from({length:narrow?10:22},function(){return{x:Math.random(),y:Math.random(),s:.5+Math.random()*1.1,a:.06+Math.random()*.14,sp:.2+Math.random()*.5}})};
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
      return 'rgb('+((12+118*l)|0)+','+((36+170*l)|0)+','+((78+170*l)|0)+')'});
    // soft vertical melt texture (blurred with the ice, no hard lines)
    x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='source-atop';var R=rng(11);for(var i=0;i<W/10;i++){var sx=R()*W,len=H*(.05+R()*.25),sy=R()*H;x.fillStyle='rgba(200,235,255,'+(.03+R()*.04)+')';x.fillRect(sx,sy,2+R()*3,len)}x.globalCompositeOperation='source-over';
    var b=soft(a,5),y=b.getContext('2d');
    y.globalAlpha=.22;y.drawImage(a,0,0);y.globalAlpha=1;           // faint crystalline structure, no outlines
    y.globalCompositeOperation='source-atop';
    // volume: darker toward both sides, light from above-left
    var gx=y.createLinearGradient(0,0,W,0);gx.addColorStop(0,'rgba(2,12,30,.55)');gx.addColorStop(.35,'rgba(170,225,255,.10)');gx.addColorStop(.7,'rgba(2,12,30,0)');gx.addColorStop(1,'rgba(2,12,30,.6)');y.fillStyle=gx;y.fillRect(0,0,W,H);
    // depth: deeper = darker and more transparent
    var gy=y.createLinearGradient(0,0,0,H);gy.addColorStop(0,'rgba(150,215,255,.12)');gy.addColorStop(.25,'rgba(0,0,0,0)');gy.addColorStop(1,'rgba(1,8,22,.55)');y.fillStyle=gy;y.fillRect(0,0,W,H);
    y.globalCompositeOperation='destination-in';var ga=y.createLinearGradient(0,0,0,H);ga.addColorStop(0,'rgba(0,0,0,.95)');ga.addColorStop(1,'rgba(0,0,0,.5)');y.fillStyle=ga;y.fillRect(0,0,W,H);
    y.globalCompositeOperation='source-over';
    G.bimg=b;G.bk=k;G.bx=mnx-pad;G.by=G.Yw-pad}
  function bakeTip(T){
    var mnx=G.cx-G.W0*.6,mny=G.Yw-G.Ht-20,k=DPR,W=Math.ceil(G.W0*1.2*k),H=Math.ceil((G.Ht+24)*k);
    var a=document.createElement('canvas');a.width=W;a.height=H;var x=a.getContext('2d');x.scale(k,k);x.translate(-mnx,-mny);
    fillTris(x,T,function(f){var l=Math.min(1,f.s*.9+.12);return 'rgb('+((40+185*l)|0)+','+((56+182*l)|0)+','+((96+156*l)|0)+')'});
    var b=soft(a,1.8*k),y=b.getContext('2d');y.globalAlpha=.3;y.drawImage(a,0,0);y.globalAlpha=1;
    y.globalCompositeOperation='source-atop';
    var gx=y.createLinearGradient(0,0,W,0);gx.addColorStop(0,'rgba(10,20,45,.35)');gx.addColorStop(.55,'rgba(255,255,255,0)');gx.addColorStop(1,'rgba(220,235,255,.12)');y.fillStyle=gx;y.fillRect(0,0,W,H);
    var gv=y.createLinearGradient(0,0,0,H);gv.addColorStop(0,'rgba(255,255,255,.18)');gv.addColorStop(.6,'rgba(255,255,255,0)');gv.addColorStop(1,'rgba(20,40,80,.35)');y.fillStyle=gv;y.fillRect(0,0,W,H);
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
    // moving caustic light on the upper part of the ice
    var cTop=G.Yw-offY,cBot=G.Yw+G.Hb*.35-offY;if(cBot<0||cTop>vh)return;
    x.save();polyPath(x,offY,bob);x.clip();x.globalCompositeOperation='lighter';
    for(var i=0;i<9;i++){var u=(i*.37+t*.018*(1+i%3))%1,cx=G.cx+Math.sin(t*.3+i*1.9)*G.W0*1.4,cy=G.Yw+u*G.Hb*.35-offY+bob,r=90+40*Math.sin(i*2.3);
      var a=.10*(1-u)*(.6+.4*Math.sin(t*1.3+i));var g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(170,230,255,'+a+')');g.addColorStop(1,'rgba(170,230,255,0)');x.fillStyle=g;x.fillRect(cx-r,cy-r,r*2,r*2)}
    x.restore()}
  function frameDeep(t){
    var vw=G.vw,vh=window.innerHeight,sy=scrollY;fit(cv,vw,vh);X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,vw,vh);
    var maxS=Math.max(1,G.docH-vh),depth=Math.min(1,Math.max(0,sy/maxS));
    X.globalAlpha=1;X.fillStyle='rgba(1,6,16,'+(.45*depth)+')';X.fillRect(0,0,vw,vh);
    var s=G.Yw-sy;
    if(s>-900){var gl=X.createLinearGradient(0,s,0,s+620);gl.addColorStop(0,'rgba(70,150,230,.24)');gl.addColorStop(1,'rgba(70,150,230,0)');X.fillStyle=gl;X.fillRect(0,Math.max(0,s),vw,620);
      X.save();X.globalCompositeOperation='lighter';
      for(var k=0;k<6;k++){var bx=vw*(.1+k*.16)+Math.sin(t*.22+k)*50,sw=70+30*Math.sin(k*2.1);var rg=X.createLinearGradient(0,s,0,s+760);rg.addColorStop(0,'rgba(140,200,255,'+(.05+.025*Math.sin(t*.6+k*1.7))+')');rg.addColorStop(1,'rgba(140,200,255,0)');
        X.fillStyle=rg;X.beginPath();X.moveTo(bx,s);X.lineTo(bx+sw,s);X.lineTo(bx+sw*2.2+160,s+760);X.lineTo(bx+120,s+760);X.closePath();X.fill()}
      X.restore()}
    drawBody(X,sy,t,vh);
    X.fillStyle='#cfe6ff';
    G.snow.forEach(function(p){var y=((p.y*vh-sy*p.sp-t*6*p.sp)%(vh+20)+vh+20)%(vh+20)-10;var x=p.x*vw+Math.sin(t*.4+p.y*20)*6;X.globalAlpha=p.a;X.beginPath();X.arc(x,y,p.s,0,6.283);X.fill()});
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
    var sx=G.cx-G.W0*.7+((t*.05)%1)*G.W0*1.6,sg=XT.createLinearGradient(sx-60,0,sx+60,0);sg.addColorStop(0,'rgba(255,255,255,0)');sg.addColorStop(.5,'rgba(230,240,255,.10)');sg.addColorStop(1,'rgba(255,255,255,0)');XT.fillStyle=sg;XT.fillRect(sx-60,wy-G.Ht-10,120,G.Ht+10);XT.restore();
    // waterline: dark contact band + soft foam
    var x0=G.cx-G.W0*.56,x1=G.cx+G.W0*.56;
    XT.fillStyle='rgba(2,10,26,.45)';XT.beginPath();XT.moveTo(x0,wy);for(var x=x0;x<=x1;x+=6)XT.lineTo(x,wy+Math.sin(x*.05+t*2)*1.5);XT.lineTo(x1,wy+8);XT.lineTo(x0,wy+8);XT.closePath();XT.fill();
    XT.strokeStyle='rgba(235,245,255,.6)';XT.lineWidth=1.4;XT.beginPath();for(var x4=x0;x4<=x1;x4+=5){var yy4=wy+Math.sin(x4*.06+t*2.2)*1.6+Math.sin(x4*.17-t*3)*.8;x4===x0?XT.moveTo(x4,yy4):XT.lineTo(x4,yy4)}XT.stroke();
    XT.save();XT.globalCompositeOperation='lighter';for(var k=0;k<12;k++){var gx2=x0+(k/11)*(x1-x0)+Math.sin(t*1.3+k)*6,gy2=wy+12+((k*37)%40)+Math.sin(t*2+k)*2;XT.fillStyle='rgba(190,220,255,'+(.08+.07*Math.sin(t*3+k*1.7))+')';XT.fillRect(gx2,gy2,10+(k%3)*8,1.2)}XT.restore()}
  // ---------- loop ----------
  function all(t){if(!G)return;frameDeep(t);frameTip(t)}
  var t0=performance.now(),last=0,lastDraw=0,lastY=-1;
  function loop(now){var t=(now-t0)/1000;if(scrollY!==lastY||now-lastDraw>32){lastY=scrollY;lastDraw=now;all(t)}
    if(now-last>1500){last=now;var dh=document.documentElement.scrollHeight;if(Math.abs(dh-G.docH)>40||document.documentElement.clientWidth!==G.vw)build()}
    requestAnimationFrame(loop)}
  function start(){build();if(rm){all(0);addEventListener('scroll',function(){all(0)},{passive:true});addEventListener('resize',function(){build();all(0)})}else{addEventListener('resize',build);requestAnimationFrame(loop)}}
  if(document.readyState==='complete')start();else addEventListener('load',start);
})();
