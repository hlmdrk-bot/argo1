/* Cyclon — ocean page transitions: the sea floods in when you leave a page, then drains to reveal the next one. */
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  var NAMES={'index.html':'Home','':'Home','lancer.html':'Launch a project','fonctionnement.html':'How it works','claim.html':'Claim fees','docs.html':'Docs'};
  function nameOf(u){var f=u.pathname.split('/').pop();return NAMES[f]||''}
  var cv=document.createElement('canvas');cv.className='oc-tx';cv.setAttribute('aria-hidden','true');
  var X=cv.getContext('2d'),DPR=Math.min(window.devicePixelRatio||1,2),W=0,H=0;
  function size(){W=innerWidth;H=innerHeight;cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR)}
  var LAYERS=[ // back to front
    {top:'#6fd6ff',bot:'#2a6fd6',amp:1.15,k:.0105,sp:3.1,foam:.55},
    {top:'#1f5fc0',bot:'#0b2f6e',amp:.9,k:.0082,sp:-2.4,foam:.35},
    {top:'#0a2a5e',bot:'#041530',amp:.7,k:.0064,sp:1.8,foam:.22}];
  var bubbles=[];for(var i=0;i<46;i++)bubbles.push({x:Math.random(),y:Math.random(),r:1+Math.random()*3.5,s:.25+Math.random()*.6,w:Math.random()*6.28});
  function ease(t){return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
  function crest(x,lv,L,t){var a=(10+34*Math.sin(Math.PI*Math.min(1,Math.max(0,lv))))*L.amp;return H*(1-lv)+Math.sin(x*L.k+t*L.sp)*a+Math.sin(x*L.k*2.3-t*L.sp*1.4)*a*.35}
  function ship(x,y,s,a){X.save();X.globalAlpha=a;X.translate(x,y);X.scale(s,s);X.translate(-200,-200);
    X.lineCap='round';X.lineWidth=26;X.strokeStyle='#7aa7ff';X.beginPath();X.arc(200,200,136,-10*Math.PI/180,320*Math.PI/180);X.stroke();
    X.fillStyle='#dfe9ff';X.beginPath();X.moveTo(283.4,122.1);X.lineTo(317.2,93.9);X.lineTo(322.4,134.4);X.fill();
    X.beginPath();X.moveTo(210,108);X.bezierCurveTo(246,152,266,200,272,248);X.lineTo(210,248);X.fill();
    X.fillStyle='#7aa7ff';X.beginPath();X.moveTo(194,128);X.bezierCurveTo(172,168,154,208,142,248);X.lineTo(194,248);X.fill();
    X.beginPath();X.moveTo(120,262);X.lineTo(288,262);X.bezierCurveTo(282,280,268,296,244,300);X.lineTo(158,300);X.bezierCurveTo(140,296,126,282,120,262);X.fill();X.restore()}
  // levels: array of 3 water levels (0 = empty, 1 = full screen); label alpha
  function draw(lv,t,lab,la){
    X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,W,H);
    for(var i=0;i<3;i++){var L=LAYERS[i],l=lv[i];if(l<=0)continue;
      var g=X.createLinearGradient(0,H*(1-l)-60,0,H);g.addColorStop(0,L.top);g.addColorStop(1,L.bot);X.fillStyle=g;
      X.beginPath();X.moveTo(0,H+2);for(var x=0;x<=W+12;x+=12)X.lineTo(x,crest(x,l,L,t));X.lineTo(W,H+2);X.closePath();X.fill();
      // foam on the crest
      if(l<1){X.strokeStyle='rgba(235,248,255,'+L.foam+')';X.lineWidth=2;X.beginPath();for(var x2=0;x2<=W+12;x2+=12){var y2=crest(x2,l,L,t);x2?X.lineTo(x2,y2):X.moveTo(x2,y2)}X.stroke();
        X.strokeStyle='rgba(200,235,255,'+(L.foam*.4)+')';X.lineWidth=6;X.stroke()}}
    // light rays and bubbles inside the water
    var top=Math.max(lv[0],lv[1],lv[2]);if(top>0){var sy=H*(1-top);
      X.save();X.globalCompositeOperation='lighter';
      for(var r=0;r<5;r++){var bx=W*(.12+r*.2)+Math.sin(t*.8+r)*30;var rg=X.createLinearGradient(0,sy,0,H);rg.addColorStop(0,'rgba(150,215,255,.10)');rg.addColorStop(1,'rgba(150,215,255,0)');X.fillStyle=rg;
        X.beginPath();X.moveTo(bx,sy);X.lineTo(bx+50,sy);X.lineTo(bx+170,H);X.lineTo(bx+60,H);X.closePath();X.fill()}
      bubbles.forEach(function(b){var y=H-((b.y*H+t*120*b.s)%(H+40))+20;if(y<sy+6)return;var x=b.x*W+Math.sin(t*2+b.w)*8;
        X.strokeStyle='rgba(220,245,255,.5)';X.lineWidth=1;X.beginPath();X.arc(x,y,b.r,0,6.283);X.stroke();X.fillStyle='rgba(255,255,255,.25)';X.beginPath();X.arc(x-b.r*.35,y-b.r*.35,b.r*.3,0,6.283);X.fill()});
      X.restore()}
    // the ship riding the front crest, then the page name
    if(la>0){var bob=Math.sin(t*3)*4;ship(W/2,H/2-36+bob,.2,la);
      X.save();X.globalAlpha=la;X.textAlign='center';X.fillStyle='#eef5ff';X.font='italic 400 '+Math.round(Math.min(64,W*.09))+'px "Instrument Serif", Georgia, serif';X.fillText(lab||'Cyclon',W/2,H/2+52);
      X.font='500 11px "JetBrains Mono", monospace';X.fillStyle='rgba(127,242,255,.8)';X.letterSpacing='5px';X.fillText('CYCLON',W/2,H/2+80);X.restore()}
  }
  function run(dur,fn,done){var t0=performance.now();(function step(now){var p=Math.min(1,(now-t0)/dur);fn(p,(now-t0)/1000);if(p<1)requestAnimationFrame(step);else done&&done()})(t0)}
  function mount(){if(!cv.parentNode)document.body.appendChild(cv);size()}
  // ---------- leaving: the sea floods in ----------
  function leave(url){
    mount();cv.style.pointerEvents='auto';cv.style.opacity=1;var lab=nameOf(url);
    try{sessionStorage.setItem('oc-tx',lab||'-')}catch(e){}
    run(720,function(p,t){var lv=[0,1,2].map(function(i){return ease(Math.min(1,Math.max(0,(p*720-i*80)/560)))});
      var la=Math.max(0,(lv[2]-.75)/.25);draw(lv,t,lab,la)},function(){location.href=url.href});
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
  // ---------- arriving: the water drains away ----------
  var arriving=root.classList.contains('oc-arrive'),lab='';
  try{lab=sessionStorage.getItem('oc-tx')||'';sessionStorage.removeItem('oc-tx')}catch(e){}
  if(arriving&&!rm){
    mount();cv.style.opacity=1;draw([1,1,1],0,lab==='-'?'':lab,1);root.classList.add('oc-cv');
    setTimeout(function(){root.classList.remove('oc-arrive');
      run(860,function(p,t){var lv=[2,1,0].map(function(i){return 1-ease(Math.min(1,Math.max(0,(p*860-i*90)/600)))});
        draw(lv,t+1,lab==='-'?'':lab,Math.max(0,1-p*3.2))},function(){cv.style.opacity=0;cv.style.pointerEvents='none';X.clearRect(0,0,cv.width,cv.height)})},140);
  }else{root.classList.remove('oc-arrive')}
  window.addEventListener('resize',function(){if(cv.parentNode)size()});
  window.addEventListener('pageshow',function(e){if(e.persisted){cv.style.opacity=0;cv.style.pointerEvents='none';root.classList.remove('oc-arrive')}});
})();
