/* Cyclon — ocean theme motion */
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  // rising bubbles
  if(!rm){var b=document.createElement('div');b.className='oc-bub';b.setAttribute('aria-hidden','true');
    var n=window.innerWidth<700?4:8;
    for(var i=0;i<n;i++){var e=document.createElement('i');var s=3+Math.random()*9;
      e.style.cssText='left:'+(Math.random()*100)+'%;width:'+s+'px;height:'+s+'px;animation-duration:'+(14+Math.random()*18)+'s;animation-delay:-'+(Math.random()*30)+'s;opacity:.6';
      b.appendChild(e)}
    document.body.insertBefore(b,document.body.firstChild)}
  // header shadow on scroll
  var h=document.querySelector('header');
  function sc(){if(h)h.classList.toggle('oc-sc',window.scrollY>8)}
  window.addEventListener('scroll',sc,{passive:true});sc();
  // scroll reveal (staggered)
  var sel='main section h2, main .lede, .facts>div, .ledger, .card, .step, .opt, .sim, .chartbox, .tbl, .kp, .call, .doc h2, .doc p, .ft-col, .ft-brand';
  var els=[].slice.call(document.querySelectorAll(sel)).filter(function(el){return !el.closest('.hero')&&!el.closest('.modal')});
  if(!rm&&'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
    els.forEach(function(el){var p=el.parentElement,k=p?[].indexOf.call(p.children,el):0;
      var r=el.getBoundingClientRect();if(r.top<window.innerHeight*.9)return; // already visible: no hide
      el.classList.add('oc-rv');el.style.setProperty('--d',Math.min(k,6)*0.08+'s');io.observe(el)});
  }
  // slider fill
  [].forEach.call(document.querySelectorAll('input[type=range]'),function(r){function u(){var mn=+r.min||0,mx=+r.max||100;r.style.setProperty('--p',((r.value-mn)/(mx-mn)*100)+'%')}r.addEventListener('input',u);u()});
  // cursor glow on cards
  [].forEach.call(document.querySelectorAll('.ledger,.facts>div,.card,.step,.opt,.kp,.call,.sim'),function(c){
    c.classList.add('oc-glow');
    c.addEventListener('pointermove',function(ev){var r=c.getBoundingClientRect();c.style.setProperty('--mx',(ev.clientX-r.left)+'px');c.style.setProperty('--my',(ev.clientY-r.top)+'px')});
  });
})();
