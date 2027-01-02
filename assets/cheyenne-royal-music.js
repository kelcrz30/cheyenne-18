(()=>{
  // This track belongs to Cheyenne's invitation, not other invitations or the editor.
  const slug='aurelia-18';
  if(slug!=='aurelia-18'||window.parent!==window)return;
  const audio=document.getElementById('royalMusic');
  const button=document.getElementById('royalMusicToggle');
  const label=document.getElementById('royalMusicLabel');
  const cover=document.getElementById('cover');
  const replay=document.getElementById('replay');
  const open=document.getElementById('openBtn');
  if(!audio||!button||!label||!cover||!replay||!open)return;
  audio.src='assets/cheyenne-custom-322e91a57b3f.mp3';
  audio.loop=true;audio.preload='auto';
  audio.volume=0.70;
  let active=false,preferred=true,pending=0,request=0;
  function sync(){
    const playing=!audio.paused&&!audio.ended;
    label.textContent=playing?'Music on':'Music off';
    button.setAttribute('aria-pressed',String(playing));
    button.title=playing?'Mute background music':'Play background music';
  }
  function start(){
    if(!active)return;
    const token=++request;
    pending=token;
    try{
      const promise=audio.play();
      Promise.resolve(promise).then(()=>{
        if(token!==request){if(!active||!preferred)audio.pause();return;}
        pending=0;sync();
      }).catch(()=>{if(token===request){pending=0;sync();}});
    }catch{pending=0;sync();}
    sync();
  }
  function stop(){
    request++;pending=0;
    audio.pause();sync();
  }
  // Capture the same real user gesture that triggers the existing door animation.
  cover.addEventListener('click',e=>{
    if(active||cover.hidden||open.disabled)return;
    const clickedButton=e.target.closest?.('button');
    if(clickedButton&&clickedButton!==open)return;
    active=true;button.hidden=false;
    if(preferred)start();else sync();
  },true);
  button.addEventListener('click',()=>{
    if(!active)return;
    if(!audio.paused||pending){preferred=false;stop();}
    else{preferred=true;start();}
  });
  replay.addEventListener('click',()=>{
    active=false;stop();try{audio.currentTime=0;}catch{}
    button.hidden=true;
  },true);
  for(const event of ['play','pause','ended','error'])audio.addEventListener(event,sync);
  sync();
})();
