'use strict';
(()=>{
  const {$}=UI,world=$('world'),opts=new URLSearchParams(location.search);
  const testing=opts.get('debug')==='1';
  const seed=()=>testing?(Number(opts.get('seed'))||1):Math.floor(Math.random()*4294967296);
  let s=Game.create(seed(),'menu'),last=null,acc=0,mute=false,audio,priorSignal=0,priorMood=false;
  const keys=new Set(),p={x:-1,y:-1,down:false,drag:null,id:null,pan:false};
  const step=1/60;
  const tones={pedal:[105,64,.08],click:[550,310,.06],ok:[490,820,.15],alert:[730,450,.21],
    horn:[199,147,.45],miss:[240,92,.18],dog:[490,670,.22],hit:[190,800,.21],lost:[350,63,.7],won:[360,980,.6]};
  function unlock(){
    if(!mute&&window.AudioContext){
      if(!audio)audio=new AudioContext();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }
  }
  function beep(id){
    if(!audio||mute||!tones[id]||document.hidden)return;
    const [a,b,d]=tones[id],o=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    o.type=id==='horn'?'square':id==='dog'?'sine':'triangle';
    o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(id==='horn'?.028:.081,t+.009);
    gain.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(gain);gain.connect(audio.destination);o.start();o.stop(t+d);
  }
  function toggleSound(){mute=!mute;UI.audioButton(mute);unlock();beep('click');}
  function cancel(){
    p.id=p.drag=null;p.down=false;p.pan=false;p.stroke=0;Game.cancelHold(s);
  }
  function release(){cancel();keys.clear();s.look=s.pan;last=null;acc=0;}
  function start(){
    release();s=Game.create(seed());priorSignal=0;priorMood=false;p.x=p.y=-1;
    $('guide').hidden=true;Render.reset();world.style.cursor='default';unlock();beep('ok');display();
  }
  function view(v){
    if(s.phase!=='driving')return;
    const from=s.view;cancel();Game.switchTo(s,v);
    if(from!==s.view)Render.change(from,s.view,s);
    display();
  }
  function display(){
    Render.draw(s,p,s.time);UI.update(s);
    if(s.signalId!==priorSignal){beep(s.signal);priorSignal=s.signalId;}
    const worried=s.comfort<35||['pet','water'].includes(s.event?.type);
    if(worried&&!priorMood)beep('dog');priorMood=worried;
    if(!p.down)world.style.cursor=Render.hit(p)?'pointer':'default';
  }
  function advance(dt){
    if(s.phase!=='driving'||document.hidden)return;
    acc+=dt;
    while(acc>=step){
      if(s.view==='cabin'&&!p.down){
        const d=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
        if(d)s.look=Math.max(-1,Math.min(1,s.look+d*step*1.6));
      }
      Game.step(s,step);acc-=step;
    }
  }
  function frame(now){
    if(!document.hidden){
      if(last!=null)advance(Math.min(.15,Math.max(0,(now-last)/1000)));
      if(s.phase==='driving'||$('stage').dataset.phase!==s.phase)display();
      last=now;
    }
    requestAnimationFrame(frame);
  }
  const shortcuts={KeyC:'cabin',KeyE:'hood',KeyB:'trunk',KeyV:'backseat',Escape:'road',Tab:'road'};
  function fight(){cancel();Game.defend(s);}
  function local(id,value){if(!Render.busy)Game.interact(s,id,value);}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||document.hidden)return;
    const k=e.code;
    if(!$( 'guide').hidden){
      if(k==='Escape'||k==='Space'||k==='Enter'){e.preventDefault();$('guide').hidden=true;}
      return;
    }
    if(![...Object.keys(shortcuts),'Space','KeyF','KeyR','KeyM','ArrowLeft','ArrowRight','Enter'].includes(k))return;
    if(k==='Tab'&&s.phase!=='driving')return;
    if(k==='Enter'&&e.target instanceof HTMLButtonElement&&e.target===document.activeElement)return;
    e.preventDefault();
    if(e.repeat||keys.has(k))return;
    keys.add(k);unlock();
    if(k==='KeyM')return toggleSound();
    if(k==='KeyR'||(s.phase!=='driving'&&(k==='Enter'||k==='Space'&&s.phase==='menu')))return start();
    if(s.phase!=='driving')return;
    if(shortcuts[k])view(shortcuts[k]);
    if(k==='KeyF')fight();
    if(k==='Space')Game.gas(s);
    if(k==='Enter'&&!$('action').hidden)local($('action').dataset.action);
  });
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  $('sound').onclick=toggleSound;
  $('start').onclick=$('retry').onclick=start;
  $('help').onclick=()=>{$('guide').hidden=false;$('closeHelp').focus();};
  $('closeHelp').onclick=()=>{$('guide').hidden=true;$('help').focus();};
  document.querySelectorAll('[data-view]').forEach(el=>el.onclick=()=>view(el.dataset.view));
  $('pedal').onclick=()=>{unlock();Game.gas(s);};
  const nudge=d=>{if(s.phase==='driving'&&s.view==='cabin'&&!Render.busy){s.look=Math.max(-1,Math.min(1,s.look+d*.42));display();}};
  $('panLeft').onclick=()=>nudge(-1);$('panRight').onclick=()=>nudge(1);
  $('fight').onclick=fight;
  $('action').onclick=()=>local($('action').dataset.action);
  function point(e){
    const r=world.getBoundingClientRect();
    p.x=(e.clientX-r.left)*640/r.width;p.y=(e.clientY-r.top)*360/r.height;
  }
  world.addEventListener('pointerdown',e=>{
    if(s.phase!=='driving'||Render.busy||s.defending||!e.isPrimary||e.button!==0)return;
    point(e);const id=Render.hit(p)?.id;
    if(!id){
      if(e.pointerType==='touch'&&s.view==='cabin'){
        world.setPointerCapture(e.pointerId);p.down=true;p.pan=true;p.prevX=p.x;p.prevY=p.y;s.look=s.pan;
      }
      return;
    }
    world.setPointerCapture(e.pointerId);
    p.down=true;p.id=id;p.prevX=p.x;p.prevY=p.y;p.stroke=0;
    p.drag=/^(?:wire\d|plug\d|spare\d|toy|bed|can)$/.test(id)?id:null;
    if(p.drag)world.style.cursor='grabbing';
    s.look=s.pan;
    local(id);
  });
  world.addEventListener('pointermove',e=>{
    if(!e.isPrimary)return;
    point(e);
    if(p.pan&&p.down){s.look=Math.max(-1,Math.min(1,s.look-(p.x-p.prevX)/220));p.prevX=p.x;p.prevY=p.y;return;}
    if(s.view==='cabin'&&!p.down&&!Render.busy&&e.pointerType!=='touch'){
      s.look=Math.max(-1,Math.min(1,(p.x-320)/265));
    }
    if(!p.down)return;
    const zone=Render.hit(p),id=zone?.id;
    if(p.id==='pour'&&id!=='pour')Game.cancelHold(s);
    if(p.id==='glass'&&id==='glass')local('glass',Math.abs(p.x-p.prevX)*100/Game.B.wipeDistance);
    if(p.id==='dial'&&id==='dial')local('dial',(p.x-zone.x)*100/zone.w);
    if(p.id==='dog'&&id==='dog'){
      p.stroke+=Math.hypot(p.x-p.prevX,p.y-p.prevY);
      if(p.stroke>42&&s.petTime<=0&&s.careWait<=0){local('dog');p.stroke=0;}
    }
    p.prevX=p.x;p.prevY=p.y;
  });
  world.addEventListener('pointerup',e=>{
    if(!p.down||!e.isPrimary)return;
    point(e);if(p.pan){cancel();return;}const target=Render.hit(p)?.id;
    if(p.drag&&target&&p.drag!==target&&p.drag!=='can')local(target);
    cancel();
  });
  world.addEventListener('pointercancel',cancel);
  world.addEventListener('lostpointercapture',cancel);
  world.addEventListener('pointerleave',()=>{if(!p.down)p.x=p.y=-1;});
  UI.audioButton(false);
  if(testing)window.__game={get state(){return s;},get zones(){return Render.zones;},
    fault(type){Game.makeFault(s,type);display();},side(type){Game.side(s,type);display();},
    redraw:display,advance(dt){advance(dt);display();}};
  display();requestAnimationFrame(frame);
})();
