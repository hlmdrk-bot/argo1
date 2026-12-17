/* Cyclon — page transitions: the trees close in when you leave a page, then part to reveal the next one. */
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  var NAMES={'index.html':'Home','':'Home','lancer.html':'Launch a project','fonctionnement.html':'How it works','claim.html':'Claim fees','docs.html':'Docs'};
  function nameOf(u){var f=u.pathname.split('/').pop();return NAMES[f]||''}
  var cv=document.createElement('canvas');cv.className='oc-tx';cv.setAttribute('aria-hidden','true');
  var X=cv.getContext('2d'),DPR=Math.min(window.devicePixelRatio||1,2),W=0,H=0,PAN=[];
  function rng(s){return function(){s=(s*16807)%2147483647;return(s-1)/2147483646}}
  // three depths of trees on each side: far (misty), middle, near (almost black)
  var LAY=[
    {n:7,w:[.03,.06],dark:'#1b3d33',mid:'#2e6052',rim:'rgba(160,235,210,.5)',bg:true,span:1,fog:.55},
    {n:3,w:[.05,.08],dark:'#0b1814',mid:'#1a362e',rim:'rgba(127,255,199,.45)',span:.8,fog:.4},
    {n:2,w:[.08,.12],dark:'#030605',mid:'#0c1814',rim:'rgba(127,255,199,.55)',span:.4,fog:.3}];
  function size(){W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);build()}
  function trunk(x,cx,w,L,side,R){
    var lean=(R()-.5)*w*.16,lit=side<0,ex=lit?1:-1;
    function edge(sg){x.lineTo(cx+sg*w*.5,H+4)}
    x.save();x.beginPath();x.moveTo(cx-w*.42+lean,-4);x.lineTo(cx+w*.42+lean,-4);edge(1);x.lineTo(cx-w*.5,H+4);x.closePath();
    // round trunk: dark on the far side, a lit band on the side facing the middle of the screen
    var g=x.createLinearGradient(cx-w*.5,0,cx+w*.5,0);
    if(lit){g.addColorStop(0,L.dark);g.addColorStop(.4,L.dark);g.addColorStop(.78,L.mid);g.addColorStop(.93,L.mid);g.addColorStop(1,L.dark)}
    else{g.addColorStop(0,L.dark);g.addColorStop(.07,L.mid);g.addColorStop(.22,L.mid);g.addColorStop(.6,L.dark);g.addColorStop(1,L.dark)}
    x.fillStyle=g;x.fill();
    var sg=x.createLinearGradient(0,0,0,H);sg.addColorStop(0,L.rim);sg.addColorStop(.75,L.rim);sg.addColorStop(.97,'rgba(0,0,0,0)');
    x.strokeStyle=sg;x.lineWidth=Math.max(1.2,w*.016);x.beginPath();x.moveTo(cx+ex*w*.42+lean,-4);edge(ex);x.stroke();
    x.clip();
    // bark: long furrows and short cracks between the plates
    var nf=4+Math.round(w/14);
    for(var k=0;k<nf;k++){var bx=cx-w*.48+(k+R()*.6)/nf*w*.96,ph=R()*6,lw=w*(.02+R()*.03);
      x.strokeStyle='rgba(0,0,0,'+(.18+R()*.2)+')';x.lineWidth=lw;x.beginPath();x.moveTo(bx,-4);
      for(var y=0;y<=H+8;y+=18)x.lineTo(bx+Math.sin(y*.011+ph)*w*.035+Math.sin(y*.047+ph*2)*w*.012,y);x.stroke()}
    x.lineWidth=Math.max(1,w*.012);x.strokeStyle='rgba(0,0,0,.25)';
    for(k=0;k<Math.round(H/22);k++){var yy=R()*H,xx=cx-w*.45+R()*w*.9;x.beginPath();x.moveTo(xx,yy);x.lineTo(xx+w*(.05+R()*.08),yy+R()*4-2);x.stroke()}
    x.restore();
  }
  function build(){
    PAN=[];var R=rng(11),pw=Math.ceil(W*.58);
    LAY.forEach(function(L,li){[-1,1].forEach(function(side){
      var c=document.createElement('canvas');c.width=Math.round(pw*DPR);c.height=Math.round(H*DPR);var x=c.getContext('2d');x.scale(DPR,DPR);
      if(L.bg){var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c1f19');g.addColorStop(.55,'#1f4639');g.addColorStop(1,'#0a1814');x.fillStyle=g;x.fillRect(0,0,pw,H);
        var sx=side<0?pw:0,mg=x.createRadialGradient(sx,H*.42,0,sx,H*.42,H*.75);mg.addColorStop(0,'rgba(110,235,195,.20)');mg.addColorStop(1,'rgba(110,235,195,0)');x.fillStyle=mg;x.fillRect(0,0,pw,H)}
      for(var i=0;i<L.n;i++){var w=W*(L.w[0]+R()*(L.w[1]-L.w[0])),f=(i+.2+R()*.6)/L.n*L.span;trunk(x,side<0?f*pw:pw-f*pw,Math.max(22,w),L,side,R)}
      var fg=x.createLinearGradient(0,H*.62,0,H);fg.addColorStop(0,'rgba(24,58,48,0)');fg.addColorStop(1,'rgba(24,58,48,'+L.fog+')');x.fillStyle=fg;x.fillRect(0,H*.62,pw,H*.38);
      PAN.push({c:c,li:li,side:side,pw:pw})})});
  }
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
  function clamp(v){return Math.max(0,Math.min(1,v))}
  // the target with an arrow in it, then the page name
  function emblem(a,lab,hitK){
    if(a<=0)return;
    X.save();X.globalAlpha=a;var cx=W/2,cy=H/2-34;
    var g=X.createRadialGradient(cx,cy,0,cx,cy,150);g.addColorStop(0,'rgba(61,250,180,.16)');g.addColorStop(1,'rgba(61,250,180,0)');X.fillStyle=g;X.fillRect(cx-150,cy-150,300,300);
    var RS=[30,24,18,12,6],CS=['#d8d2c2','#0b0f0d','#d8d2c2','#0b0f0d','#3dfab4'];
    X.beginPath();X.arc(cx,cy,32.5,0,6.283);X.fillStyle='#5c4b30';X.fill();
    for(var i=0;i<5;i++){X.beginPath();X.arc(cx,cy,RS[i],0,6.283);X.fillStyle=CS[i];X.fill()}
    var off=(1-hitK)*90,ang=-.2,dx=Math.cos(ang),dy=Math.sin(ang);
    var tx=cx+2-dx*off,ty=cy-1-dy*off,ex=tx-dx*72,ey=ty-dy*72;
    X.lineCap='round';X.strokeStyle='#e6efe9';X.lineWidth=3;X.beginPath();X.moveTo(tx,ty);X.lineTo(ex,ey);X.stroke();
    X.strokeStyle='#3dfab4';X.beginPath();X.moveTo(ex+dx*20,ey+dy*20);X.lineTo(ex+dx*24,ey+dy*24);X.stroke();
    function vane(sgn,col){X.fillStyle=col;X.beginPath();X.moveTo(ex+dx*16,ey+dy*16);X.quadraticCurveTo(ex+dx*6-dy*sgn*10,ey+dy*6+dx*sgn*10,ex+dx*1-dy*sgn*11,ey+dy*1+dx*sgn*11);X.lineTo(ex+dx*2,ey+dy*2);X.closePath();X.fill()}
    vane(1,'#3dfab4');vane(-1,'#d8d2c2');
    X.fillStyle='#3dfab4';X.beginPath();X.arc(ex,ey,2.6,0,6.283);X.fill();
    X.textAlign='center';X.fillStyle='#eefff9';X.font='700 '+Math.round(Math.min(58,W*.08))+'px "Inter Tight", Inter, sans-serif';X.fillText(lab||'Cyclon',W/2,H/2+60);
    X.font='500 11px "JetBrains Mono", monospace';X.fillStyle='rgba(127,255,199,.8)';X.letterSpacing='5px';X.fillText('CYCLON',W/2,H/2+88);X.restore();
  }
  // e: how far each depth has closed in (0 = open, 1 = closed)
  function draw(e,lab,la,hitK){
    X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,W,H);
    PAN.forEach(function(P){var k=e[P.li];if(k<=0)return;
      var x=P.side<0?-P.pw+k*P.pw:W-k*P.pw;X.drawImage(P.c,x,0,P.pw,H)});
    emblem(la,lab,hitK);
  }
  function run(dur,fn,done){var t0=performance.now();(function step(now){var p=Math.min(1,(now-t0)/dur);fn(p);if(p<1)requestAnimationFrame(step);else done&&done()})(t0)}
  function mount(){if(!cv.parentNode)document.body.appendChild(cv);if(cv.width!==Math.round(innerWidth*DPR)||!PAN.length)size()}
  // ---------- leaving: the trees close in ----------
  function leave(url){
    mount();cv.style.pointerEvents='auto';cv.style.opacity=1;var lab=nameOf(url);
    try{sessionStorage.setItem('oc-tx',lab||'-')}catch(e){}
    run(760,function(p){var e=[0,1,2].map(function(i){return ease(clamp((p*760-i*70)/540))});
      var la=clamp((e[2]-.6)/.4);draw(e,lab,la,clamp((p-.72)/.2))},function(){location.href=url.href});
  }
  if(!rm){
    window.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a[href]');
      if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
      var url=new URL(a.href,location.href);
      if(url.origin!==location.origin||url.pathname===location.pathname||!/(\.html|\/)$/.test(url.pathname))return;
      e.preventDefault();e.stopPropagation();leave(url);
    },true);
  }
  // ---------- arriving: the trees part ----------
  var arriving=root.classList.contains('oc-arrive'),lab='';
  try{lab=sessionStorage.getItem('oc-tx')||'';sessionStorage.removeItem('oc-tx')}catch(e){}
  if(arriving&&!rm){
    mount();cv.style.opacity=1;var L=lab==='-'?'':lab;draw([1,1,1],L,1,1);root.classList.add('oc-cv');
    setTimeout(function(){root.classList.remove('oc-arrive');
      run(900,function(p){var e=[2,1,0].map(function(i){return 1-ease(clamp((p*900-i*80)/620))});
        draw(e,L,Math.max(0,1-p*3.2),1)},function(){cv.style.opacity=0;cv.style.pointerEvents='none';X.clearRect(0,0,cv.width,cv.height)})},140);
  }else{root.classList.remove('oc-arrive')}
  window.addEventListener('resize',function(){if(cv.parentNode)size()});
  window.addEventListener('pageshow',function(e){if(e.persisted){cv.style.opacity=0;cv.style.pointerEvents='none';root.classList.remove('oc-arrive')}});
})();
