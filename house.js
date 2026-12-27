'use strict';
const House=(()=>{
 const watch=2800,clear=4800,period=watch+clear,search=1900;
 function start(proof){
  if(!['customsSeal','watchword'].includes(proof))return null;
  return {entry:proof==='customsSeal'?'Front door':'Side hatch',pos:'entry',time:0,elapsed:null,paused:false,book:false,interrupted:false,result:null}
 }
 const watched=s=>s.time<watch;
 function advance(s,ms){
  if(s.paused||s.result!==null||s.book||ms<=0)return;
  // Compare both deadlines before wrapping, even if a frame spans a full patrol.
  if(s.pos==='desk'){
   const left=period-s.time;
   if(s.elapsed!==null&&search-s.elapsed<=Math.min(ms,left)){
    s.book=true;s.elapsed=null;return
   }
   if(ms>=left){s.pos='cover';s.interrupted=true;s.elapsed=null}
   else if(s.elapsed!==null)s.elapsed+=ms
  }
  s.time=(s.time+ms)%period
 }
 function next(s){
  if(s.book)return s.pos==='desk'?'cover':s.pos==='cover'?'entry':'exit';
  return s.pos==='entry'?'cover':s.pos==='cover'?'desk':'search'
 }
 function act(s,a){
  if(s.result!==null)return;
  if(a==='pause'){s.paused=!s.paused;return}
  if(a==='leave'){s.result=false;return}
  if(s.paused)return;
  if(a==='exit'&&s.pos==='entry'&&s.book)s.result=true;
  if(a==='search'&&s.pos==='desk'&&!s.book&&s.elapsed===null)s.elapsed=0;
  if(a==='cover'){s.pos='cover';s.elapsed=null;s.interrupted=false}
  else if(a==='entry'&&s.pos==='cover')s.pos='entry';
  else if(a==='desk'&&s.pos==='cover'&&!s.book&&!watched(s)){s.pos='desk';s.interrupted=false}
 }
 function room(front){
  return `<svg aria-hidden="true" viewBox="0 0 400 250">
  <defs>
   <pattern id="chGrain" width="120" height="20" patternUnits="userSpaceOnUse">
    <rect width="120" height="20" fill="#f2f3f0"/>
    <path stroke="#181a1b" stroke-width=".8" d="M0 0h120M42 0v20M48 16l36 -1 -22 -1M6 5h25M53 6q14 -3 29 0h38M0 6h8M10 14l23 1"/>
   </pattern>
   <pattern id="chInk" width="5" height="7" patternUnits="userSpaceOnUse"><rect width="5" height="7" fill="#181a1b"/><path stroke="#f2f3f0" stroke-width=".9" d="M0 6L5 1"/></pattern>
   <pattern id="chSight" width="7" height="7" patternUnits="userSpaceOnUse"><path stroke="#181a1b" stroke-width="2.2" d="M-1 8L8 -1M-1 1L1 -1M6 8L8 6"/></pattern>
   <g id="chCrate" stroke="#181a1b" stroke-width="3"><rect x="3" y="5" width="44" height="44" fill="#181a1b"/><rect width="44" height="44" fill="url(#chInk)"/><path stroke="#f2f3f0" d="M5 5h34v34H5zM5 5l34 34M5 39L39 5"/></g>
  </defs>
  <rect width="400" height="250" fill="#181a1b"/>
  <rect x="5" y="5" width="390" height="240" stroke="#f2f3f0" fill="url(#chInk)"/>
  <path fill="url(#chGrain)" stroke="#181a1b" stroke-width="4" d="M14 14H386V236H14Z"/>
  <path fill="#181a1b" d="M14 14h372v8H23v214l-9 1Z"/>
  <g stroke="#181a1b" stroke-width="3" fill="#f2f3f0" transform="${front?'translate(145 250) rotate(-90)':'translate(0 195)'}">
    <path d="M-2 -28H20V28H-2"/><path d="M20 -28V26A54 54 0 0 0 74 -28Z" fill="none" stroke-dasharray="2 5"/><path d="M20 -28h54v6H20Z" fill="url(#chInk)"/>
  </g>
  <use href="#chCrate" x="30" y="28"/><use href="#chCrate" x="78" y="28"/><use href="#chCrate" x="103" y="79"/><use href="#chCrate" x="150" y="79"/>
  <use href="#chCrate" x="28" y="120"/>
  <g stroke="#181a1b" stroke-width="3" fill="url(#chInk)">
   <rect x="244" y="34" width="118" height="62" fill="#181a1b"/><rect x="239" y="28" width="118" height="62"/>
   <path fill="#f2f3f0" d="M250 38l24 -5 6 24 -25 6zM323 35l26 5 -4 23 -26 -4z"/>
   <path id="chBook" fill="#f2f3f0" d="M283 32l17 3 16 -3v25l-16 3 -17 -3zM300 35v25"/>
  </g>
  <path stroke="#181a1b" stroke-width="3" stroke-dasharray="3 7" d="M${front?'145 212':'72 195'}L156 135 300 83"/>
  <g transform="translate(353 192)">
   <g id="chWatch">
    <path d="M0 0L-42 -154H42Z" fill="url(#chSight)" stroke="#181a1b" stroke-width="2.4"/>
    <path d="M0 0V-150" stroke="#181a1b" stroke-width="2"/>
    <path d="M-17 4Q-15 -16 0 -15Q15 -16 17 4L6 14H-6Z" fill="#181a1b" stroke="#f2f3f0" stroke-width="2"/>
    <circle cy="-5" r="8" fill="#f2f3f0" stroke="#181a1b"/><path d="M-9 -9H9L0 -18Z" fill="#181a1b"/>
   </g>
  </g></svg>`
 }
 const labels={cover:'Take cover',desk:'Go to desk',search:'Search desk',entry:'Return to exit',exit:'Leave with ledger'};
 function hint(s){
  if(s.paused)return 'Everyone holds still.';
  if(s.book)return s.pos==='entry'?'You are at the exit.':'Go back to the '+s.entry.toLowerCase()+'.';
  if(s.pos==='entry')return 'The ledger is in the desk. Take cover first.';
  if(s.pos==='desk')return s.elapsed===null?'Search now, before the watch turns.':'Searching the drawer…';
  return (s.interrupted?'Spotted! Back in cover. ':'')+(watched(s)?'Wait for the guard to turn.':'Desk clear. Move in and search.')
 }
 function open(proof,onExit){
  const s=start(proof),d=document.getElementById('countingHouse');
  if(!s||d.open)return false;
  const front=proof==='customsSeal';
  d.innerHTML=`<div class="chHead"><div><small>${front?'Customs seal':'Watchword'}</small><h2>Counting house</h2></div>
   <button data-do="pause" aria-keyshortcuts="P">Pause</button></div>
   <div class="chMap ${front?'front':'side'}">${room(front)}
   <button data-do="entry">${s.entry}</button><button data-do="cover">Cover</button><button data-do="desk">Desk</button></div>
   <div class="chState"><b></b><span></span></div><div class="chTrack"><i></i></div>
   <p role="status"></p>
   <div class="chFoot"><button class="primary" data-do="next" aria-keyshortcuts="E" autofocus></button><button data-do="leave">Leave early</button></div>`;
  const get=q=>d.querySelector(q),btn=a=>get('[data-do="'+a+'"]');
  const stops=['entry','cover','desk'],main=btn('next'),map=get('.chMap'),message=get('p'),title=get('.chState b'),clock=get('.chState span'),bar=get('.chTrack i');
  const put=(el,t)=>{if(el.textContent!==t)el.textContent=t};
  function draw(){
   const a=next(s),busy=s.elapsed!==null,wait=a==='desk'&&watched(s);
   map.classList.toggle('free',!watched(s));
   map.classList.toggle('taken',s.book);
   for(const k of stops){
    const b=btn(k);
    if(b.getAttribute('aria-current')!==String(k===s.pos))b.setAttribute('aria-current',String(k===s.pos));
    b.disabled=s.paused||k===s.pos||(k==='desk'&&(s.pos!=='cover'||s.book||wait))||(k==='entry'&&s.pos!=='cover')
   }
   btn('pause').hidden=s.paused;
   put(title,s.paused?'Paused':s.book?'Ledger secured':watched(s)?'Desk watched':'Desk clear');
   const left=(watched(s)?watch:period)-s.time;
   put(clock,s.book?'':(left/1000).toFixed(1)+' s');
   bar.style.transform='scaleX('+(s.book?1:busy?s.elapsed/search:left/(watched(s)?watch:clear))+')';
   put(message,hint(s));
   put(main,s.paused?'Resume':busy?'Searching…':wait?'Wait in cover':labels[a]);
   main.setAttribute('aria-disabled',String(!s.paused&&(busy||wait)));
   put(btn('leave'),s.book?'Abandon ledger':'Leave early')
  }
  let last=performance.now(),frame;
  function sync(){
   const now=performance.now();advance(s,now-last);last=now
  }
  function tick(){sync();draw();frame=requestAnimationFrame(tick)}
  function visibility(){if(document.hidden&&!s.paused)perform('pause')}
  function perform(a){
   sync();
   if(a==='next')a=s.paused?'pause':next(s);
   act(s,a);
   if(s.result!==null){
    cancelAnimationFrame(frame);document.removeEventListener('visibilitychange',visibility);
    d.onclick=d.onkeydown=d.oncancel=null;d.close();onExit(s.result);return
   }
   draw();
   if(stops.includes(a)||s.paused)main.focus({preventScroll:true})
  }
  d.onclick=e=>{if(e.target.dataset.do)perform(e.target.dataset.do)};
  d.onkeydown=e=>{
   e.stopPropagation();
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   const k=e.key.toLowerCase();
   if(k==='e'||k==='p'){e.preventDefault();if(!e.repeat)perform(k==='e'?'next':'pause')}
   if(e.repeat&&['enter',' '].includes(k))e.preventDefault()
  };
  d.oncancel=e=>{e.preventDefault();perform(s.book?'pause':'leave')};
  document.addEventListener('visibilitychange',visibility);
  draw();d.showModal();d.scrollTop=0;frame=requestAnimationFrame(tick);return true
 }
 return {open,start,act,next,advance,watched}
})();
if(typeof module!=='undefined')module.exports=House;
