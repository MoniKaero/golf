'use strict';
window.UI=(()=>{
  const $=id=>document.getElementById(id),B=Game.B;
  const icons={
    sound:['.............','......W......','.....WW..G...','....WWW...G..','.WWWWWW.G..G.','.WWWWWW..G.G.','.WWWWWW..G.G.','.WWWWWW..G.G.','.WWWWWW.G..G.','....WWW...G..','.....WW..G...','......W......','.............'],
    mute:['.............','......W......','.....WW......','....WWW......','.WWWWWW.R...R','.WWWWWW..R.R.','.WWWWWW...R..','.WWWWWW..R.R.','.WWWWWW.R...R','....WWW......','.....WW......','......W......','.............'],
    speed:['.............','....WWWWW....','..WW..W..WW..','.W.W.....W.W.','.W.......G.W.','W.......G...W','WW.....G...WW','W....GGG....W','W....GGG....W','.W.........W.','.WW.......WW.','.............','.............'],
    fuel:['.............','..GGGGGG.....','..G....G.R...','..G....G..R..','..G....G..RR.','..GGGGGG...R.','..GGGGGGGR.R.','..GGGGGG.R.R.','..GGGGGG.R.R.','..GGGGGG..R..','..GGGGGG.....','.GGGGGGGG....','.............'],
    flag:['.............','.WW..WW..WW..','.W.WW..WW..W.','.W.WW..WW..W.','.WW..WW..WW..','.WW..WW..WW..','.W.WW..WW..W.','.W.WW..WW..W.','.W...........','.W...........','.W...........','.W...........','.............'],
    car:['.............','.............','...RRRRRRR...','..R.......R..','..R.......R..','.RRRRRRRRRRR.','RRRRRRRRRRRRR','RWWRRRRRRRWWR','RRRRRRRRRRRRR','.RRRRRRRRRRR.','.WW.......WW.','.............','.............'],
    dog:['.............','..DDGGGGGDD..','.DDGGGGGGGDD.','.DGGGDDDG GGD.'.replace(' ',''),'.DGGGGGGGGGD.','.DGWDGGGDWGD.','..GDDGGGDDG..','..GGDDDDDGG..','..GDDWWWDDG..','...DDDDDDD...','....GGRGG....','.....RRR.....','.............'],
    bottle:['.....GGG.....','.....WWW.....','.....MMM.....','.....MMM.....','....MWMMM....','....MWMMM....','....MMMMM....','....WWWWW....','....WGGGW....','....WWWWW....','....MWMMM....','....MMMMM....','.............']
  };
  function icon(el,id) {
    const pal={D:'#684132',W:'#fff4d9',G:'#ffca5a',R:'#ff8065',M:'#7fd5a4'};
    el.width=el.height=13;
    const c=el.getContext('2d');
    icons[id].forEach((row,y)=>[...row].forEach((k,x)=>{
      if(pal[k]){c.fillStyle=pal[k];c.fillRect(x,y,1,1);}
    }));
  }
  document.querySelectorAll('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
  function audioButton(muted){
    icon($('sound').firstChild,muted?'mute':'sound');
    $('sound').title=muted?'Включить звук (M)':'Выключить звук (M)';
    $('sound').setAttribute('aria-label',$('sound').title);
  }
  const labels={heat:'Перегрев',bolts:'Стук под капотом',wires:'Электрика',cable:'Дым под торпедой',gauge:'Дрожит стрелка',bump:'Кочка!',water:'Тайсон хочет пить',pet:'Тайсон волнуется',rattle:'Стук в багажнике',toy:'Игрушка упала',bed:'Подстилка смялась'};
  const key={road:'Tab',hood:'E',trunk:'B',backseat:'V',cabin:'C'};
  const place={heat:'hood',bolts:'hood',wires:'hood',cable:'cabin',gauge:'cabin',bump:'road',water:'backseat',pet:'backseat',rattle:'trunk',toy:'backseat',bed:'backseat'};
  Object.assign(labels,{fog:'Стекло запотело',lid:'Дребезжит капот',clip:'Выпал крепёж',radio:'Шумит радио',lamp:'Лампа перегорела',rush:'Дед сигналит!'});
  Object.assign(place,{fog:'cabin',lid:'hood',clip:'cabin',radio:'cabin',lamp:'cabin',rush:'road'});
  const say=(id,val)=>{const el=$(id);if(el.textContent!==String(val))el.textContent=val;};
  function meter(id,p,tint='var(--gold)'){
    const a=$(id).style;
    a.setProperty('--value',Math.min(100,Math.round(p))+'%');
    a.setProperty('--tint',tint);
  }
  const touch=()=>matchMedia('(any-pointer:coarse)').matches||matchMedia('(max-width:760px) and (orientation:portrait)').matches;
  function mobileText(v){return touch()?v.replace(/\s*\[(?:[A-Z]|Tab)\]/g,'').replace(/Мышь или ← → для осмотра • Пробел — газ/g,'Свайп или ← → для осмотра • Газ — кнопка').replace(/Зажми кнопку мыши и протри/g,'Проведи пальцем и протри').replace(/Нажимай пробел/gi,'Нажимай «Газ»').replace(/Жми пробел/gi,'Жми «Газ»'):v;}
  function prompt(s){
    const f=s.fault,e=s.event?.type,v=s.view;
    if(v==='road'&&e==='bump')return ['Кочка впереди!  '+s.event.remaining.toFixed(1)+' с','Держись!','bump'];
    if(s.toastTime>0)return [s.toast];
    if(v==='hood'){
      if(place[f?.type]!=='hood')return ['Под капотом порядок. Вернись к рулю  [E]'];
      if(!f.open)return [labels[f.type]+' • Нажми на подсвеченный узел'];
      if(f.type==='wires')return ['Соедини контакты одного цвета • '+f.progress+'/3'];
      if(f.type==='bolts')return ['Нажимай на подсвеченный болт • '+f.progress+'/'+3*B.taps];
      if(f.type==='heat')return ['Нажми «Стоп» в зелёной зоне • '+f.progress+'/'+B.stops];
      if(f.type==='lid')return ['Защёлкни капот • Нажми «Стоп» в зелёной зоне'];
    }
    if(v==='trunk'){
      if(e==='rattle'&&!s.canHeld)return ['Щёлкни по ремню, чтобы закрепить канистры'];
      if(s.pouring)return ['Держи кнопку ещё '+(B.pour-s.pour).toFixed(1)+' с'];
      if(s.canHeld)return ['Удерживай «Долить» 2 секунды'];
      if(s.canDelay)return ['Новая канистра через '+s.canDelay.toFixed(1)+' с'];
      return [s.fuel>99?'Бак полон • Вернись к рулю  [B]':'Возьми канистру • +30 к бензину'];
    }
    if(v==='cabin'){
      if(f?.type==='cable')return ['Перетащи провод того же цвета к дымящемуся контакту'];
      if(f?.type==='gauge')return ['Нажми значок мигающего прибора на панели'];
      if(f?.type==='fog')return ['Зажми кнопку мыши и протри стекло влево-вправо'];
      if(f?.type==='lamp')return ['Выбери лампочку с таким же значком, как на приборе'];
      if(f?.type==='radio')return ['Перетащи регулятор радио до зелёной отметки'];
      if(f?.type==='clip')return ['Нажимай на крепёж нужной формы • '+f.progress+'/'+B.taps];
      return ['Мышь или ← → для осмотра • Пробел — газ'];
    }
    if(v==='backseat'){
      if(s.selected==='bowl')return ['Миска выбрана','Дать воды','water'];
      if(s.careWait>0&&!['pet','water','bed','toy'].includes(e))return ['Тайсон доволен! Ещё раз через '+Math.ceil(s.careWait)+' с'];
      if(s.selected==='toy'||e==='toy')return ['Верни игрушку Тайсону'];
      if(s.selected==='bed'||e==='bed')return ['Перетащи край подстилки к метке слева'];
      if(e==='water')return ['Тайсон хочет пить • Выбери миску справа'];
      return ['Погладь Тайсона • Проведи по спине или мордочке '+s.petProgress+'/3'];
    }
    if(!s.fuel)return ['Бак пуст! Открой багажник  [B]'];
    if(s.grace>0)return ['Жми пробел! Дед отстал на '+s.grace.toFixed(1)+' с'];
    if(f)return [labels[f.type]+' • Открой '+(Repair.inCabin(f.type)?'салон  [C]':'капот  [E]')];
    if(s.fuel<18)return ['Бензин на исходе • Загляни в багажник  [B]'];
    if(e==='rush')return [s.event.remaining>B.rushTime-B.rushWarning?'Слышишь гудок? Дед готовится к рывку!':'Дед ускорился! Держи ровный ритм'];
    if(e)return [labels[e]+'  ['+key[place[e]]+']'];
    if(s.comfort<35)return ['Тайсон заскучал • Обернись  [V]'];
    if(s.time<6||s.speed<70)return ['Нажимай пробел в ритме • 1–2 раза в секунду'];
    if(s.remaining<350)return ['Вон гараж! Давай, родной!'];
    return [''];
  }
  function showResult(s){
    const win=s.phase==='won';
    say('verdict',win?'ФИНИШ  /  ГАРАЖ ЯРИКА':'ПОГОНЯ ОКОНЧЕНА');
    say('ending',win?'Доехали!':'Дед догнал!');
    say('quote',win?s.comfort>60?'«И Гольф цел, и Тайсон доволен!»':'«В следующий раз берём больше вкусняшек!»':'«Сынок, я ж просто ключ на десять спросить!»');
    const score=win?Math.round(s.comfort*.5+Math.min(50,s.fixed*5+s.cares*4+s.blocks*3)):0;
    const stats=[['Пройдено',Math.floor(s.distance)+' м'],['Время',Math.floor(s.time/60)+':'+String(Math.floor(s.time%60)).padStart(2,'0')],['Ремонтов',s.fixed],['Крюков отбито',s.blocks],['Тайсон',Math.round(s.comfort)+'%'],['Оценка',win?score+'/100':'—']];
    $('stats').innerHTML=stats.map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
  }
  function update(s){
    if($('stage').dataset.phase!==s.phase){
      $('stage').dataset.phase=s.phase;
      $('result').hidden=!['lost','won'].includes(s.phase);
      if(!$('result').hidden)showResult(s);
    }
    $('stage').dataset.view=s.view;
    if(s.phase!=='driving')return;
    say('speed',Math.round(s.speed));say('fuel',Math.ceil(s.fuel));say('remaining',Math.ceil(s.remaining)+' м');
    say('gap',Math.ceil(s.gap)+' м');say('comfort',Math.round(s.comfort));say('stock',s.bottles);
    meter('pace',s.speed/B.max*100);meter('tank',s.fuel,s.fuel<20?'var(--red)':'var(--gold)');
    meter('distance',s.distance/B.finish*100,'var(--green)');
    meter('pursuit',s.gap,s.gap<B.warn?'var(--red)':'var(--green)');
    meter('mood',s.comfort,s.comfort<35?'var(--red)':'var(--green)');
    const f=s.fault?.type,e=s.event?.type;
    const tag=id=>id?key[place[id]]+' · '+labels[id]:'';
    say('fault',tag(f)||(s.fuel<18?'B · Мало бензина':''));
    say('side',tag(e)||(s.comfort<35?'V · Тайсон скучает':s.fuel<18&&f?'B · Мало бензина':''));
    const hook=s.hook==='pending',warn=s.hook==='warning';
    $('danger').hidden=!hook&&!warn;
    $('danger').classList.toggle('warning',warn);
    say('countdown',warn?'ДЕД БЛИЗКО • НАБИРАЙ СКОРОСТЬ':'ДЕД СЕЙЧАС ОСТАНОВИТ ТЕБЯ: '+s.catchRemaining.toFixed(1));
    $('fight').hidden=!hook||!s.bottles;
    $('fight').lastChild.textContent=s.defending?' Бросить':' Отбиться';
    $('aim').hidden=!hook||(!s.defending&&!!s.bottles);
    $('track').hidden=!s.bottles;
    $('track').querySelector('i').style.left=s.target*100+'%';
    say('aimText',s.bottles?(touch()?'Нажми «Бросить» в зелёной зоне':'F в зелёной зоне'):'Запас пуст! Оторвись на 25 м');
    const [tip,btn,id]=prompt(s);
    $('cue').className=s.toastTime>0?(s.bad?'bad':'good'):'';
    say('cue',mobileText(tip));$('cue').hidden=!tip;
    $('action').hidden=!btn;
    if(btn){say('action',btn);$('action').dataset.action=id;}
    document.querySelectorAll('[data-view]').forEach(el=>{
      const v=el.dataset.view;
      el.classList.toggle('current',s.view===v);
      el.classList.toggle('needed',place[f]===v||place[e]===v||v==='trunk'&&s.fuel<18||v==='backseat'&&s.comfort<35);
    });
    const on=Game.canGas(s),age=s.time-s.lastGas;
    $('pedal').disabled=!on;$('pedal').classList.toggle('pressed',age<.13);
    $('pedal').querySelector('b').textContent=on?'Газ':'Накат';
    $('beat').classList.toggle('on',age>.48&&age<=1);
  }
  return {update,audioButton,$};
})();
