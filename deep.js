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
    G={vw:vw,narrow:narrow,Yw:Yw,Hb:Hb,cx:cx,W0:W0,Ht:Ht,sTop:sTop,sH:sH,poly:poly,tpoly:tpoly,body:body,tip:tip,docH:docH,
      snow:Array.from({length:narrow?40:80},function(){return{x:Math.random(),y:Math.random(),s:.6+Math.random()*1.6,a:.12+Math.random()*.3,sp:.2+Math.random()*.5}})};
  }
  function fit(c,w,h){var W=Math.round(w*DPR),H=Math.round(h*DPR);if(c.width!==W||c.height!==H){c.width=W;c.height=H}}
  // ---------- drawing ----------
  function drawBody(x,offY,t,alphaFn,yMin,yMax){
    var bob=Math.sin(t*.7)*3,A=G.narrow?.55:.8;
    for(var i=0;i<G.body.length;i++){var f=G.body[i];if(f.y1+bob<yMin||f.y0+bob>yMax)continue;
      var v=(f.cy-G.Yw)/G.Hb,cau=v<.32?.16*(1-v/.32)*Math.sin(t*1.5+f.ph+f.cx*.01):0;
      var lit=Math.max(0,Math.min(1,f.s*(.4+.6*Math.exp(-v*2.6))+cau+.06));
      var r=10+(120-10)*lit,gg=32+(196-32)*lit,b=74+(244-74)*lit;
      x.globalAlpha=A*(.95-.4*v)*alphaFn(f.cy);x.fillStyle='rgb('+(r|0)+','+(gg|0)+','+(b|0)+')';
      var p=f.p;x.beginPath();x.moveTo(p[0],p[1]-offY+bob);x.lineTo(p[2],p[3]-offY+bob);x.lineTo(p[4],p[5]-offY+bob);x.closePath();x.fill();
      x.globalAlpha*=.5;x.strokeStyle='rgba(190,235,255,'+(.18*(1-v))+')';x.lineWidth=.8;x.stroke()}
    // rim light
    x.globalAlpha=1;var gr=x.createLinearGradient(0,G.Yw-offY,0,G.Yw+G.Hb*.7-offY);gr.addColorStop(0,'rgba(170,230,255,.55)');gr.addColorStop(1,'rgba(120,190,255,0)');
    x.strokeStyle=gr;x.lineWidth=1.6;x.beginPath();G.poly.forEach(function(p,k){var yy=p[1]-offY+bob;k?x.lineTo(p[0],yy):x.moveTo(p[0],yy)});x.closePath();x.stroke()}
  function frameDeep(t){
    var vw=G.vw,vh=window.innerHeight,sy=scrollY;fit(cv,vw,vh);X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,vw,vh);
    var maxS=Math.max(1,G.docH-vh),depth=Math.min(1,Math.max(0,sy/maxS));
    // deepening water
    X.globalAlpha=1;X.fillStyle='rgba(1,6,16,'+(.45*depth)+')';X.fillRect(0,0,vw,vh);
    // light just under the surface + god rays
    var s=G.Yw-sy;
    if(s>-900){var gl=X.createLinearGradient(0,s,0,s+620);gl.addColorStop(0,'rgba(70,150,230,.28)');gl.addColorStop(1,'rgba(70,150,230,0)');X.fillStyle=gl;X.fillRect(0,Math.max(0,s),vw,620);
      X.save();X.globalCompositeOperation='lighter';
      for(var k=0;k<7;k++){var bx=vw*(.08+k*.14)+Math.sin(t*.25+k)*40,sw=60+30*Math.sin(k*2.1);var rg=X.createLinearGradient(0,s,0,s+760);rg.addColorStop(0,'rgba(140,200,255,'+(.07+.03*Math.sin(t*.6+k*1.7))+')');rg.addColorStop(1,'rgba(140,200,255,0)');
        X.fillStyle=rg;X.beginPath();X.moveTo(bx,s);X.lineTo(bx+sw,s);X.lineTo(bx+sw*2.2+160,s+760);X.lineTo(bx+120,s+760);X.closePath();X.fill()}
      X.restore()}
    drawBody(X,sy,t,function(){return 1},sy-40,sy+vh+40);
    // marine snow
    X.globalAlpha=1;X.fillStyle='#cfe6ff';
    G.snow.forEach(function(p){var y=((p.y*vh-sy*p.sp-t*8*p.sp)%(vh+20)+vh+20)%(vh+20)-10;var x=p.x*vw+Math.sin(t*.4+p.y*20)*6;X.globalAlpha=p.a*(.4+.6*depth+.3);X.beginPath();X.arc(x,y,p.s,0,6.283);X.fill()});
    X.globalAlpha=1}
  function frameTip(t){
    var r=scene.getBoundingClientRect();if(r.bottom<0||r.top>window.innerHeight)return;
    var w=r.width,h=r.height;fit(ct,w,h);XT.setTransform(DPR,0,0,DPR,0,0);XT.clearRect(0,0,w,h);
    var off=G.sTop,bob=Math.sin(t*.7)*3;
    // submerged mass seen through the water
    drawBody(XT,off,t,function(y){var u=(y-G.Yw)/Math.max(1,(G.sTop+G.sH-G.Yw));return .22+.5*Math.min(1,u)},G.Yw,G.sTop+G.sH);
    // water tint over the submerged part
    XT.globalAlpha=1;var wy=G.Yw-off+bob;
    // tip facets (moonlit)
    for(var i=0;i<G.tip.length;i++){var f=G.tip[i],l=Math.min(1,f.s*1.05+.06+.04*Math.sin(t*.8+f.ph));
      var rr=34+(228-34)*l,gg=50+(238-50)*l,bb=88+(252-88)*l,p=f.p;
      XT.fillStyle='rgb('+(rr|0)+','+(gg|0)+','+(bb|0)+')';XT.beginPath();XT.moveTo(p[0],p[1]-off+bob);XT.lineTo(p[2],p[3]-off+bob);XT.lineTo(p[4],p[5]-off+bob);XT.closePath();XT.fill();
      XT.strokeStyle='rgba(235,245,255,.16)';XT.lineWidth=.8;XT.stroke()}
    // snowy crest
    XT.strokeStyle='rgba(255,255,255,.55)';XT.lineWidth=1.4;XT.beginPath();G.tpoly.forEach(function(p,k){var yy=p[1]-off+bob;k?XT.lineTo(p[0],yy):XT.moveTo(p[0],yy)});XT.stroke();
    // glow on the moon side
    var gx=G.cx+G.W0*.15,gyy=wy-G.Ht*.6;var rg=XT.createRadialGradient(gx,gyy,0,gx,gyy,G.W0*.9);rg.addColorStop(0,'rgba(160,200,255,.10)');rg.addColorStop(1,'rgba(160,200,255,0)');XT.fillStyle=rg;XT.fillRect(gx-G.W0,gyy-G.W0,G.W0*2,G.W0*2);
    // waterline: dark contact band + foam
    var x0=G.cx-G.W0*.56,x1=G.cx+G.W0*.56;
    XT.fillStyle='rgba(2,10,26,.55)';XT.beginPath();XT.moveTo(x0,wy);for(var x=x0;x<=x1;x+=6)XT.lineTo(x,wy+Math.sin(x*.05+t*2)*1.5);XT.lineTo(x1,wy+9);XT.lineTo(x0,wy+9);XT.closePath();XT.fill();
    XT.strokeStyle='rgba(235,245,255,.75)';XT.lineWidth=1.6;XT.beginPath();for(var x4=x0;x4<=x1;x4+=5){var yy4=wy+Math.sin(x4*.06+t*2.2)*1.6+Math.sin(x4*.17-t*3)*.8;x4===x0?XT.moveTo(x4,yy4):XT.lineTo(x4,yy4)}XT.stroke();
    XT.strokeStyle='rgba(200,225,255,.35)';XT.lineWidth=1;XT.beginPath();for(var x5=x0-24;x5<=x1+24;x5+=5){var yy5=wy+7+Math.sin(x5*.045-t*1.7)*2;x5===x0-24?XT.moveTo(x5,yy5):XT.lineTo(x5,yy5)}XT.stroke();
    // shimmering reflection glints
    XT.save();XT.globalCompositeOperation='lighter';for(var k=0;k<14;k++){var gx2=x0+(k/13)*(x1-x0)+Math.sin(t*1.3+k)*6,gy2=wy+12+((k*37)%40)+Math.sin(t*2+k)*2;XT.fillStyle='rgba(190,220,255,'+(.12+.1*Math.sin(t*3+k*1.7))+')';XT.fillRect(gx2,gy2,10+(k%3)*8,1.4)}XT.restore()}
  // ---------- loop ----------
  function all(t){if(!G)return;frameDeep(t);frameTip(t)}
  var t0=performance.now(),last=0,lastDraw=0,lastY=-1;
  function loop(now){var t=(now-t0)/1000;if(scrollY!==lastY||now-lastDraw>32){lastY=scrollY;lastDraw=now;all(t)}
    if(now-last>1500){last=now;var dh=document.documentElement.scrollHeight;if(Math.abs(dh-G.docH)>40||document.documentElement.clientWidth!==G.vw)build()}
    requestAnimationFrame(loop)}
  function start(){build();if(rm){all(0);addEventListener('scroll',function(){all(0)},{passive:true});addEventListener('resize',function(){build();all(0)})}else{addEventListener('resize',build);requestAnimationFrame(loop)}}
  if(document.readyState==='complete')start();else addEventListener('load',start);
})();
