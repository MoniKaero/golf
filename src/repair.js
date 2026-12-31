'use strict';
(function(root) {
  function create(type,order,index){
    return {type,order,index,age:0,open:false,progress:0,matched:[false,false,false],bolts:[0,0,0]};
  }
  function inCabin(type) { return ['cable','gauge','lamp','clip','fog','radio'].includes(type); }
  function act(s,id,B,amount) {
    const f=s.fault;
    if(!f || (s.view==='cabin')!==inCabin(f.type)) return;
    if(s.view==='hood'&&!f.open){
      if(id!==f.type)return 'Попробуй подсвеченный узел';
      f.open=true;return 'ok';
    }
    const n=Number(id.slice(-1));
    if(f.type==='wires'&&/^(wire|plug)[0-2]$/.test(id)){
      if(f.matched[n])return;
      if(!s.selected||s.selected.slice(0,4)===id.slice(0,4)){
        s.selected=id;return 'ok';
      }
      const match=s.selected.slice(-1)===id.slice(-1);s.selected=null;
      if(!match)return 'Цвета не совпали';
      f.matched[n]=true;
      return ++f.progress===3?'done':'ok';
    }
    if(f.type==='bolts'&&/^bolt[0-2]$/.test(id)) {
      if(n!==f.order[Math.floor(f.progress/B.taps)])return 'Сначала мигающий болт';
      f.bolts[n]++;
      return ++f.progress===B.taps*3?'done':'ok';
    }
    if((f.type==='heat'||f.type==='lid')&&id==='stop'&&!f.lock) {
      f.lock=.25;
      if(Math.abs(s.marker-.5)>B.green)return 'Мимо! Лови зелёную зону';
      return ++f.progress===(f.type==='lid'?1:B.stops)?'done':'ok';
    }
    if(f.type==='cable') {
      if(/^spare[0-2]$/.test(id)){s.selected=id;return 'ok';}
      if(id==='socket'){
        if(!s.selected)return 'Выбери провод внизу';
        if(s.selected==='spare'+f.index)return 'done';
        s.selected=null;return 'Нужен провод того же цвета';
      }
    }
    if(f.type==='gauge'&&/^gauge[0-2]$/.test(id))
      return n===f.index?'done':'Посмотри, какой прибор мигает';
    if(f.type==='lamp'&&/^lamp[0-2]$/.test(id))
      return n===f.index?'done':'Подбери такой же значок';
    if(f.type==='clip'&&/^clip[0-2]$/.test(id)) {
      if(n!==f.index)return 'Посмотри на силуэт сверху';
      return ++f.progress===B.taps?'done':'ok';
    }
    if(f.type==='fog'&&id==='glass'&&amount>0) {
      f.progress=Math.min(100,f.progress+amount);
      if(f.progress===100)return 'done';
    }
    if(f.type==='radio'&&id==='dial'&&Number.isFinite(amount)){
      f.progress=Math.max(0,Math.min(100,amount));
      if(Math.abs(f.progress-B.station)<=B.stationWidth)return 'done';
    }
  }
  const api={create,act,inCabin};
  if(typeof module==='object')module.exports=api;
  else root.Repair=api;
})(globalThis);
