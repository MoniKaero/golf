'use strict';
// A single deterministic simulation clock. Distances are metres, speed is km/h.
(function (root) {
  const Repair = typeof module === 'object' ? require('./repair.js') : root.Repair;
  const B = Object.freeze({
    finish:4350, max:130, startSpeed:64, impulse:12, drag:11, coast:7, pulseDelay:.3,
    heatCap:85, faultDrag:2.1, weakPedal:.68, heatBrake:7,
    gap:80, rival:86, rivalGain:22, catchUpAt:100, catchUp:.8, warn:35,
    danger:12, escape:25, countdown:5, grace:5, stock:3, maxStock:6, throwDuration:.55,
    startFuel:63, perMetre:.022, perSecond:.24, portion:30, pour:2, restock:1,
    comfort:86, comfortLoss:.22, noise:.14, care:24, careWait:3,
    first:15, next:17, variation:3, faster:5, minBreak:5, household:23, firstSide:22,
    bumpWindow:4, bumpSpeed:14, bumpComfort:6, sideLife:18,
    taps:3, stops:2, green:.14, markerRate:1.04, defenceRate:1.28, petStrokes:3,
    station:75, stationWidth:10, wipeDistance:195, rushTime:8, rushWarning:2.5, rushSpeed:22,
    radioComfort:10, signDistance:400
  });
  const clamp = (x,lo=0,hi=100) => Math.min(hi,Math.max(lo,x));
  const triangle = x => 1 - Math.abs(1 - x%2);
  function random(s) {
    s.rng = (Math.imul(s.rng,1664525)+1013904223)>>>0;
    return s.rng/4294967296;
  }
  function shuffle(s,arr) {
    for(let i=arr.length-1;i>0;i--) {
      const j=Math.floor(random(s)*(i+1));
      [arr[i],arr[j]]=[arr[j],arr[i]];
    }
    return arr;
  }
  function create(seed=1, phase='driving') {
    return {seed,rng:seed>>>0,phase,view:'road',time:0,speed:phase==='menu'?0:B.startSpeed,
      distance:0,remaining:B.finish,rivalDistance:-B.gap,rivalSpeed:B.rival,gap:B.gap,
      fuel:B.startFuel,canHeld:false,pouring:false,pour:0,canDelay:0,refills:0,
      fault:null,nextFault:B.first,deck:[],fixed:0,lastFix:null,repairFx:0,marker:0,
      event:null,sideDeck:[],nextSide:B.firstSide,bumpTime:0,
      hook:'idle',catchRemaining:0,grace:0,bottles:B.stock,defending:false,
      throwTime:0,throwHit:false,target:0,blocks:0,misses:0,
      comfort:B.comfort,petProgress:0,petTime:0,happyTime:0,drinkTime:0,careWait:0,cares:0,lastCare:null,
      lastGas:-2,interval:0,selected:null,pan:0,look:0,
      toast:'',toastTime:0,bad:false,signal:'',signalId:0};
  }
  function sound(s,id) { s.signal=id; s.signalId++; }
  function notify(s,str,bad=false,time=1.65) {
    s.toast=str; s.toastTime=time; s.bad=bad; sound(s,bad?'miss':'ok');
  }
  function cancelHold(s) {s.pouring=false;s.pour=0;}
  function switchTo(s,view) {
    if (s.phase!=='driving') return;
    cancelHold(s); s.selected=null; s.toastTime=0;
    s.view=s.view===view?'road':view;
    s.pan=s.look=0;
    sound(s,'click');
  }
  function canGas(s) {
    return s.phase==='driving' && s.fuel>0 && (s.view==='road' ||
      (s.view==='cabin' && !Repair.inCabin(s.fault?.type)));
  }
  function gas(s) {
    if (!canGas(s)||s.time-s.lastGas<B.pulseDelay) return false;
    const type=s.fault?.type;
    const cap=type==='heat'?B.heatCap:B.max;
    s.speed=Math.max(s.speed,Math.min(cap,s.speed+B.impulse*(['bolts','cable','clip'].includes(type)?B.weakPedal:1)));
    s.interval=s.time-s.lastGas; s.lastGas=s.time;
    sound(s,'pedal'); return true;
  }
  function changeFuel(s,amount){s.fuel=clamp(s.fuel+amount);}
  function finishRepair(s) {
    const f=s.fault;
    if(f.type==='radio')s.comfort=clamp(s.comfort+B.radioComfort);
    s.lastFix=s.fault.type;s.fault=null;s.fixed++;s.selected=null;s.repairFx=.8;
    s.nextFault=Math.max(s.nextFault,s.time+B.minBreak);
    const report={gauge:['Спидометр в норме','Бензин — '+Math.ceil(s.fuel)+'%','Температура в норме'][f.index],
      radio:'Шум исчез. Тайсон спокоен!',fog:'Снова всё видно!',lid:'Капот больше не дребезжит'};
    notify(s,'ГОТОВО!  '+(report[f.type]||['Тянет как новый!','На честном слове!','Ещё поездит!'][s.fixed%3]));
  }
  function makeFault(s,type) {
    const order=shuffle(s,[0,1,2]);
    if(order.every((x,i)=>x===i)) order.reverse();
    s.fault=Repair.create(type,order,Math.floor(random(s)*3));
    s.nextFault=s.time+B.next+random(s)*B.variation-B.faster*s.distance/B.finish;
    s.selected=null;s.marker=0;s.toastTime=0;s.repairFx=0;
    sound(s,'alert');
  }
  function side(s,type) {
    s.event={type,progress:0,remaining:type==='bump'?B.bumpWindow:type==='rush'?B.rushTime:B.sideLife};
    s.nextSide=s.time+B.household-random(s)*4;
    sound(s,type==='rush'?'horn':'click');
  }
  function schedule(s) {
    if (s.gap<=B.warn || s.grace>0 || s.remaining<150) return;
    if(!s.fault && s.time>=s.nextFault && s.event?.type!=='bump' && s.fuel>7) {
      if(!s.deck.length) s.deck=shuffle(s,['wires','heat','bolts']).concat(shuffle(s,['cable','gauge']),
        shuffle(s,['lid','lamp','radio','clip','fog']));
      makeFault(s,s.deck.shift());
    }
    if(!s.event && s.time>=s.nextSide && !s.fault && !s.pouring && s.fuel>10) {
      if(!s.sideDeck.length) s.sideDeck=shuffle(s,['pet','water','rattle','bump']).concat(shuffle(s,['toy','bed','rush']));
      if(['bump','rush'].includes(s.sideDeck[0]) && s.view!=='road')return;
      side(s,s.sideDeck.shift());
    }
  }
  function care(s,type) {
    const wanted=s.event?.type===type;
    if(s.careWait>0 && !wanted) return;
    if(type==='pet') {
      if(s.petTime>0) return;
      s.petTime=.22; s.petProgress++;
      s.comfort=clamp(s.comfort+2); sound(s,'click');
      if(s.petProgress<B.petStrokes) return;
    }
    if(type==='water')s.drinkTime=1.8;
    s.lastCare=type;s.selected=null;s.petProgress=0;s.happyTime=2.5;s.careWait=B.careWait;
    s.comfort=clamp(s.comfort+B.care);s.cares++;
    if(wanted)s.event=null;
    notify(s,type==='water'?'Буль-буль! Тайсон доволен.':'Хрюк! Тайсон доволен.');
    sound(s,'dog');
  }
  function interact(s,id,amount) {
    if(s.phase!=='driving'||s.defending) return;
    const v=s.view,e=s.event?.type;
    if(v==='trunk') {
      if(id==='can'&&!s.canHeld&&!s.canDelay&&s.fuel<100){
        s.canHeld=true;s.toastTime=0;sound(s,'click');
      }
      if(id==='pour'&&s.canHeld){s.pouring=true;sound(s,'click');}
      if(id==='strap'&&e==='rattle'){
        const full=s.bottles>=B.maxStock;
        if(!full)s.bottles++;
        s.event=null;notify(s,full?'Канистры на месте. Запас полон!':'Канистры на месте! +1 чекушка');
      }
    }
    if(v==='road'&&id==='bump'&&e==='bump'){s.event=null;notify(s,'Проскочили!');}
    if(v==='backseat') {
      if(id==='bowl'||id==='toy'||id==='bed'){
        s.selected=s.selected===id?null:id; sound(s,'click');s.toastTime=0;
      }else if(id==='water'&&s.selected==='bowl')care(s,'water');
      else if(id==='dog')care(s,s.selected==='toy'?'toy':'pet');
      else if(id==='bedTarget'&&s.selected==='bed')care(s,'bed');
    }
    if(v==='hood'||v==='cabin') {
      const result=Repair.act(s,id,B,amount);
      if(result==='done')finishRepair(s);
      else if(result==='ok'){s.toastTime=0;sound(s,'click');}
      else if(result) notify(s,result,true,.85);
    }
  }
  function defend(s) {
    if(s.phase!=='driving'||s.hook!=='pending'||!s.bottles||s.throwTime>0)return;
    cancelHold(s);
    if(!s.defending) {s.defending=true;sound(s,'click');return;}
    s.bottles--;s.throwTime=B.throwDuration;
    s.throwHit=Math.abs(s.target-.5)<=B.green;
    if(!s.throwHit) {
      s.misses++;s.defending=s.bottles>0;notify(s,'Мимо! Ещё попытка!',true,.7);return;
    }
    s.defending=false;s.hook='grace';s.grace=B.grace;s.catchRemaining=0;s.blocks++;
    notify(s,'Крюк отлетел! Газуй!',false,1.3);
    sound(s,'hit');
  }
  function chase(s,dt) {
    const rushing=s.event?.type==='rush'&&s.event.remaining<B.rushTime-B.rushWarning;
    const rhythm=s.interval>=.48&&s.interval<=1.05&&s.time-s.lastGas<1.1;
    const boost=rushing?B.rushSpeed*(rhythm?.2:1):0;
    s.rivalSpeed=s.grace>0?B.rival*.28:B.rival+B.rivalGain*s.distance/B.finish+Math.max(0,s.gap-B.catchUpAt)*B.catchUp+boost;
    s.rivalDistance=Math.min(s.distance,s.rivalDistance+s.rivalSpeed*dt/3.6);
    s.gap=s.distance-s.rivalDistance;
    if(s.grace>0)return;
    if(s.hook==='pending') {
      if(s.gap>=B.escape) {
        s.hook='warning';s.catchRemaining=0;s.defending=false;notify(s,'Оторвались!');
      } else {
        s.catchRemaining=Math.max(0,s.catchRemaining-dt);
        s.target=triangle((B.countdown-s.catchRemaining)*B.defenceRate);
        if(s.catchRemaining<1e-8)end(s,'lost');
      }
    } else if(s.gap<=B.danger) {
      s.hook='pending';s.target=0;s.catchRemaining=B.countdown;sound(s,'horn');
    } else s.hook=s.gap<B.warn?'warning':'idle';
  }
  function end(s,result){
    s.phase=result;s.speed=0;s.hook='idle';s.defending=false;s.grace=0;s.catchRemaining=0;
    cancelHold(s);s.selected=null;s.toastTime=0;sound(s,result);
  }
  const decays=['canDelay','happyTime','drinkTime','careWait','petTime','toastTime','bumpTime','repairFx','throwTime','grace'];
  function step(s,dt) {
    if(s.phase!=='driving'||!(dt>0))return;
    s.time+=dt;
    for(const k of decays) s[k]=Math.max(0,s[k]-dt);
    s.pan+=(s.look-s.pan)*(1-Math.exp(-7*dt));
    if(s.fault) {
      s.fault.age+=dt; s.fault.lock=Math.max(0,(s.fault.lock||0)-dt);
      s.marker=triangle(s.fault.age*B.markerRate);
    }
    const type=s.fault?.type;
    const brake=(canGas(s)?B.drag:B.coast)+(['wires','lid'].includes(type)?B.faultDrag:0)+(type==='heat'&&s.speed>B.heatCap?B.heatBrake:0);
    s.speed=Math.max(0,s.speed-brake*dt);
    const delta=s.speed*dt/3.6;
    s.distance=Math.min(B.finish,s.distance+delta);
    s.remaining=B.finish-s.distance;
    if(s.remaining<=B.signDistance&&s.remaining+delta>B.signDistance&&s.view==='road'&&!s.fault)
      notify(s,'Вон гараж! Дотяни, родной!',false,2.1);
    // Crossing the garage threshold wins even on the last tick of a capture.
    if(!s.remaining){end(s,'won');return;}
    changeFuel(s,-(B.perMetre*delta+(s.speed>0?B.perSecond*dt:0)));
    if(s.pouring&&s.canHeld&&s.view==='trunk'&&(s.pour+=dt)>=B.pour-1e-8){
      changeFuel(s,B.portion);s.refills++;s.canHeld=false;s.canDelay=B.restock;cancelHold(s);
      notify(s,'Бензин в баке! Можно ехать.');
    }
    s.comfort=clamp(s.comfort-dt*(B.comfortLoss+B.noise*s.speed/B.max+(['bolts','radio'].includes(type)?.4:0)));
    if(s.event&&(s.event.remaining-=dt)<=0) {
      if(s.event.type==='bump'){
        s.bumpTime=.45;s.speed=Math.max(0,s.speed-B.bumpSpeed);s.comfort=clamp(s.comfort-B.bumpComfort);
        notify(s,'Ох, подвеска…',true,1);
      }else if(['water','pet'].includes(s.event.type))s.comfort=clamp(s.comfort-B.bumpComfort);
      s.event=null;
    }
    chase(s,dt);
    if(s.phase==='driving')schedule(s);
  }
  const api={B,create,step,switchTo,canGas,gas,interact,defend,cancelHold,makeFault,side,changeFuel};
  if(typeof module==='object')module.exports=api;
  else root.Game=api;
})(globalThis);
