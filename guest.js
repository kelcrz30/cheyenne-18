import {updateCalendarLink} from './event-calendar.js';
// OPEN-GUEST-COUNT v1
import {guestFetch as fetch} from './cloud.js';
﻿const el=id=>document.getElementById(id);
const text=(id,v)=>{el(id).textContent=v??'';};
const show=(id,v)=>{el(id).hidden=!v;};
const make=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};
const route='invite',slug='aurelia-18',preview=false,embedded=false;
const guestToken=new URLSearchParams(location.search).get('g')||'',query=guestToken?'?g='+encodeURIComponent(guestToken):'';
const apiPath='/api/'+(preview?'preview':'public')+'/'+encodeURIComponent(slug);
const publicPath='/api/public/'+encodeURIComponent(slug);
const clamp=n=>Math.min(1,Math.max(0,Number.isFinite(n)?n:0));
const media=v=>typeof v==='string'&&/^\/(assets|media)\/[a-z0-9.-]+$/i.test(v)?v.slice(1):'';
const validColor=(v,f)=>/^#[0-9a-f]{6}$/i.test(v||'')?v:f;
let config=null,identity=null,eventTime=0,opening=false,opened=false,gateTimer=0,fadeTimer=0,raf=0;
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

// Art and typography zoom with native scroll; the content always remains readable.
function zoomState(top,height,vh,noMotion=false){
  const p=clamp((vh-top)/Math.max(1,vh+height));
  const entered=clamp((vh-top)/Math.max(1,vh*.57));
  return noMotion?{zoom:1,drift:0,scale:1,alpha:1}:{zoom:1.015+p*.16,drift:(p-.5)*22,scale:.93+entered*.07,alpha:.62+entered*.38};
}
function updateZoom(){
  raf=0;if(!opened)return;const vh=window.innerHeight,noMotion=reduced();
  for(const panel of document.querySelectorAll('.zoom-panel')){
    const r=panel.getBoundingClientRect();if(r.bottom<-vh*.3||r.top>vh*1.3)continue;
    const q=zoomState(r.top,r.height,vh,noMotion);
    panel.style.setProperty('--zoom',String(q.zoom));panel.style.setProperty('--drift',q.drift+'px');
    panel.style.setProperty('--reveal-scale',String(q.scale));panel.style.setProperty('--reveal-alpha',String(q.alpha));
  }
}
function queueZoom(){if(!opened||raf)return;raf=requestAnimationFrame(updateZoom);}
window.addEventListener('scroll',queueZoom,{passive:true});window.addEventListener('resize',queueZoom);
matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',queueZoom);

function finishOpening(){
  clearTimeout(gateTimer);clearTimeout(fadeTimer);show('cover',false);show('site',true);el('site').inert=false;el('cover').inert=true;
  document.body.style.overflow='';opening=false;opened=true;window.scrollTo({top:0,behavior:'instant'});queueZoom();el('title').focus({preventScroll:true});
}
function openInvitation({animate=true}={}){
  if(opening||opened)return;opening=true;el('openBtn').disabled=true;el('cover').classList.add('opening');
  show('site',true);el('site').inert=true;
  if(!animate||reduced()){finishOpening();return;}
  gateTimer=setTimeout(()=>{el('cover').classList.add('departing');fadeTimer=setTimeout(finishOpening,370);},1720);
}
function replayInvitation(){
  clearTimeout(gateTimer);clearTimeout(fadeTimer);opening=false;opened=false;
  el('cover').classList.remove('opening','departing');el('cover').inert=false;el('openBtn').disabled=false;
  window.scrollTo({top:0,behavior:'instant'});el('site').inert=true;show('site',false);show('cover',true);document.body.style.overflow='hidden';el('openBtn').focus({preventScroll:true});
}
el('openBtn').addEventListener('click',()=>openInvitation());el('cover').addEventListener('click',e=>{if(!e.target.closest?.('button'))openInvitation();});el('replay').addEventListener('click',replayInvitation);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&opening)finishOpening();});

function buildSparks(){
  const layer=el('gateSparks');
  for(let i=0;i<18;i++){const s=make('span',null,'spark');s.style.left=((i*37+4)%100)+'%';s.style.top=((i*23+10)%85)+'%';s.style.animationDelay=(-i*.83)+'s';s.style.animationDuration=(6+i%5)+'s';layer.append(s);}
  const petals=el('paperPetals');for(let i=0;i<14;i++){const p=make('span',null,'petal');p.style.left=((i*37+9)%100)+'%';p.style.animationDelay=(-i*2.7)+'s';p.style.animationDuration=(15+(i%5)*3)+'s';petals.append(p);}
}
buildSparks();
function formatDate(d){
  const day=new Date(d.date+'T12:00:00Z'),date=Number.isFinite(day.getTime())?new Intl.DateTimeFormat('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric',timeZone:'UTC'}).format(day):d.date;
  const [h,m]=String(d.time||'').split(':').map(Number);
  const time=Number.isFinite(h)&&Number.isFinite(m)?(h%12||12)+':'+String(m).padStart(2,'0')+' '+(h>=12?'PM':'AM'):d.time;
  return {date,time};
}
function tick(){
  const delta=eventTime-Date.now(),seconds=Number.isFinite(delta)?Math.max(0,Math.floor(delta/1000)):0;
  const vals=[Math.floor(seconds/86400),Math.floor(seconds%86400/3600),Math.floor(seconds%3600/60),seconds%60];
  ['days','hours','minutes','seconds'].forEach((k,i)=>text(k,String(vals[i]).padStart(2,'0')));
  text('countdownMessage',Number.isFinite(delta)&&delta<=0?'The special day has arrived.':'');
}
function applyIdentity(){
  const personal=!!identity;
  show('personalCover',personal);show('personalWelcome',personal);show('reservationNote',false);
  if(personal){text('personalCover','For '+identity.name);text('personalWelcome','Dear '+identity.name+', this invitation is for you.');el('guest').value=identity.name;el('guest').readOnly=true;el('guests').max='100';el('guests').value='1';el('wishName').value=identity.name;el('wishName').readOnly=true;}
  else{el('guest').readOnly=false;el('guests').max='100';el('wishName').readOnly=false;}
  const restricted=!!config?.personalGuestOnly&&!personal;show('privateRSVP',restricted);show('rsvpForm',!restricted);show('wishForm',personal);if(!personal){let note=document.getElementById('privateWishNote');if(!note){note=document.createElement('p');note.id='privateWishNote';note.className='prose';note.textContent='Please use your personal invitation link to send a birthday wish.';el('wishForm').before(note);}note.hidden=false;}else{const note=document.getElementById('privateWishNote');if(note)note.hidden=true;}
}
function photoTile(url,alt){
  const fig=make('figure'),btn=make('button',null,'photo-button'),img=make('img');btn.type='button';btn.setAttribute('aria-label','Enlarge '+alt);img.alt=alt;img.src=url;img.loading='lazy';img.decoding='async';
  btn.addEventListener('click',()=>{el('largePhoto').src=url;el('largePhoto').alt=alt;el('lightbox').showModal();});btn.append(img);fig.append(btn);return fig;
}
el('closeLightbox').addEventListener('click',()=>el('lightbox').close());el('lightbox').addEventListener('click',e=>{if(e.target===el('lightbox'))el('lightbox').close();});
el('lightbox').addEventListener('close',()=>el('largePhoto').removeAttribute('src'));
function renderGallery(d){
  const milestones=el('milestones'),gallery=el('gallery');milestones.replaceChildren();gallery.replaceChildren();const used=new Set();
  for(const c of d.storyChapters||[]){
    const photos=(c.lifePhotos||[]).map(media).filter(Boolean);
    if(!photos.length)continue;const section=make('article',null,'milestone reveal'),grid=make('div',null,'milestone-photos');
    section.append(make('h3',c.lifeLabel||c.title));if(c.lifeCaption)section.append(make('p',c.lifeCaption,'milestone-caption'));
    photos.forEach((v,i)=>{used.add(v);grid.append(photoTile(v,(c.lifeLabel||c.title)+' photo '+(i+1)));});
    section.append(grid);milestones.append(section);
  }
  (d.gallery||[]).map(media).filter(v=>v&&!used.has(v)).forEach((v,i)=>gallery.append(photoTile(v,'Celebration photo '+(i+1))));
  show('milestones',!!milestones.childElementCount);show('gallery',!!gallery.childElementCount);
  const has=!!milestones.childElementCount||!!gallery.childElementCount;show('gallerySection',has);show('galleryNav',has);
}
function render(d){
  config=d;document.title=d.name+' — '+d.title;
  const root=document.documentElement;root.style.setProperty('--accent',validColor(d.accent,'#876487'));root.style.setProperty('--gold',validColor(d.gold,'#b08a55'));root.style.setProperty('--paper',validColor(d.background,'#f8f3ef'));
  const {date,time}=formatDate(d);eventTime=new Date(d.date+'T'+d.time+':00'+d.timezone).getTime();
  const bg=media(d.cover)&&d.cover!=='/assets/castle.webp'?media(d.cover):'assets/life-ballroom.webp';
  el('welcomeImage').src=bg;
  const bookArt=media(d.cover)&&d.cover!=='/assets/castle.webp'?media(d.cover):'assets/life-doors.webp';
  const pageArt=(window.innerWidth<=720&&media(d.mobileCover))||bookArt;
  el('prologueIllustration').src=pageArt;
  const mobile=media(d.mobileCover);if(mobile)el('mobileSource').srcset=mobile;else el('mobileSource').removeAttribute('srcset');
  const portrait=media(d.portrait);show('welcomeFrame',!!portrait);if(portrait)el('portrait').src=portrait;else el('portrait').removeAttribute('src');
  text('coverTitle',d.name);text('coverOccasion',d.occasion);text('coverLine',d.inviteLine);text('inviteLine',d.inviteLine);text('name',d.name);text('title',d.title);text('occasion',d.occasion);text('tagline',d.tagline);text('dateHero',date+' · '+time);text('monogram',String(d.name||'C').trim().charAt(0)||'C');text('introTitle',d.introTitle||d.title);text('intro',d.intro);
  text('dateDetail',date);text('timeDetail',time);text('venue',d.venue||'To be announced');text('address',d.address);text('dress',d.dress||'To be announced');text('dressNote',d.dressNote);text('footerName',d.name+' · '+d.occasion);
  updateCalendarLink(el('calendarLink'),d,"e33bd956-b9de-4d49-bce9-4a2eb4ef2a0b@royal-invitation");show('mapLink',!!d.mapEnabled&&!!(d.venue||d.address));
  if(d.mapEnabled&&(d.venue||d.address))el('mapLink').href='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent([d.venue,d.address].filter(Boolean).join(', '));
  const palette=el('palette');palette.replaceChildren();const colors=d.dressColors?.length===4?d.dressColors:[d.accent,d.gold,d.background,'#a38bbe'];
  colors.forEach((v,i)=>{const s=make('span',null,'palette-color'),value=validColor(v,'#e7ded7');s.style.background=value;s.title=value;s.setAttribute('aria-label','Suggested attire color '+(i+1)+': '+value);palette.append(s);});
  const timeline=el('timeline');timeline.replaceChildren();for(const p of d.program||[]){const item=make('article',null,'event reveal'),t=make('time',p.time),copy=make('div');copy.append(make('h3',p.title),make('p',p.detail));item.append(t,copy);timeline.append(item);}
  show('programSection',!!timeline.childElementCount);show('programNav',!!timeline.childElementCount);
  renderGallery(d);
  show('rsvp',!!d.rsvp);document.querySelectorAll('.rsvp-link').forEach(a=>a.hidden=!d.rsvp);show('guestbookSection',d.guestbook!==false);show('wishesNav',d.guestbook!==false);
  document.querySelectorAll('.demo-badge').forEach(a=>a.hidden=!(preview||d.demo));
  text('rsvpButton',preview||d.demo?'Preview RSVP':'Confirm RSVP');text('rsvpNotice',preview||d.demo?'Preview only. Your response is not saved.':'Your response is private to the event organizer.');
  applyIdentity();tick();queueZoom();
}
el('attendance').addEventListener('change',()=>{const decline=el('attendance').value==='decline';show('guestCount',!decline);el('guests').disabled=decline;});
el('rsvpForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=el('rsvpButton'),box=el('rsvpResult');btn.disabled=true;box.classList.remove('error');
  try{const payload={name:el('guest').value,answer:el('attendance').value,guests:el('guests').value,message:el('message').value};
    if(!preview&&!config.demo){const r=await fetch(publicPath+'/rsvp'+query,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not save RSVP.');}
    text('rsvpResult',preview||config.demo?'Preview only — RSVP was not saved.':payload.answer==='accept'?'Thank you! We look forward to celebrating with you.':'Thank you for letting us know.');
    if(!preview&&!config.demo){e.target.reset();show('guestCount',true);el('guests').disabled=false;applyIdentity();}
  }catch(err){text('rsvpResult',err.message);box.classList.add('error');}finally{btn.disabled=false;}
});
async function loadWishes(){
  if(preview||config.guestbook===false)return;
  try{const r=await fetch(publicPath+'/wishes');if(!r.ok)return;const wishes=await r.json(),wall=el('wishWall');wall.replaceChildren();
    for(const w of wishes){const card=make('article',null,'wish-card');card.append(make('p',w.message),make('strong','— '+w.name));wall.append(card);}
    show('wishWall',!!wall.childElementCount);
  }catch{}
}
el('wishForm').addEventListener('submit',async e=>{
  e.preventDefault();const btn=el('wishSubmit'),box=el('wishResult');btn.disabled=true;box.classList.remove('error');
  try{if(preview||config.demo){text('wishResult','Preview only — wish was not saved.');return;}
    const payload={name:el('wishName').value,message:el('wishMessage').value,consent:el('wishConsent').checked};
    const r=await fetch(publicPath+'/wishes'+query,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)}),d=await r.json();if(!r.ok)throw Error(d.error||'Could not send wish.');
    text('wishResult','Thank you! Your wish will appear after approval.');e.target.reset();if(identity)el('wishName').value=identity.name;await loadWishes();
  }catch(err){text('wishResult',err.message);box.classList.add('error');}finally{btn.disabled=false;}
});
try{
  const r=await fetch(apiPath+query),data=await r.json();if(!r.ok)throw Error(data.error||'Invitation unavailable.');
  identity=data.guest||null;render(data.data);loadWishes();show('loading',false);
  if(preview&&embedded){show('site',true);finishOpening();el('top').scrollIntoView({behavior:'instant'});}else{show('cover',true);document.body.style.overflow='hidden';}
  setInterval(tick,1000);
}catch(err){text('loading',err.message||'Invitation unavailable.');}
window.addEventListener('message',e=>{if(preview&&embedded&&e.source===window.parent&&e.origin===location.origin&&e.data?.type==='invitation-preview'&&config)render(e.data.data);});

