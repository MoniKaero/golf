'use strict';
window.Render=(()=>{
  const canvas=document.querySelector('#world'),ctx=canvas.getContext('2d',{alpha:false});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const layer=document.createElement('canvas'),c=layer.getContext('2d');
  layer.width=640;layer.height=360;
  c.imageSmoothingEnabled=ctx.imageSmoothingEnabled=false;
  // Custom lettering for the two lines of the arcade marquee.
  const letters={
    'С':[62,127,99,96,96,96,99,127,62],
    'И':[99,99,103,103,111,123,115,99,99],
    'М':[99,119,127,127,107,99,99,99,99],
    'У':[99,99,99,99,127,63,3,127,62],
    'Л':[31,63,51,51,51,51,51,115,99],
    'Я':[63,127,99,99,127,63,59,115,99],
    'Т':[127,127,28,28,28,28,28,28,28],
    'О':[62,127,99,99,99,99,99,127,62],
    'Р':[126,127,99,99,127,126,96,96,96],
    'К':[99,103,110,124,120,124,110,103,99],
    'А':[28,62,119,99,99,127,127,99,99]
  };
  function titleLayer() {
    const out=document.createElement('canvas');out.width=640;out.height=170;
    const g=out.getContext('2d');
    const ink='#201a32';
    const box=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h);};
    function word(str,y,xs,ys,tones){
      const w=(8*str.length-1)*xs,h=9*ys;
      const base=320-Math.round(w/2);
      for(const [d,dy,col] of [[4,6,ink],[4,0,ink],[1,4,'#a13c43'],[1,2,'#773346'],[0,0,null]]){
        [...str].forEach((ch,i)=>{
          const rows=letters[ch];
          for(let j=0;j<h;j++){
            const row=rows[Math.floor(j/ys)],skew=Math.floor((154-y-j)*.19)-14;
            for(let u=0;u<7;u++){
              if(!(row&(64>>u)))continue;
              const x=base+i*8*xs+u*xs+skew;
              const k=col||((j===0||!(rows[Math.floor((j-1)/ys)]&(64>>u)))?tones[0]:tones[j<h*.46?1:j<h*.76?2:3]);
              box(x-d,y+j+dy-d,xs+2*d,1+d*2,k);
            }
          }
        });
      }
    }
    const gold=['#fff5b4','#ffdc56','#ffb438','#ff8a2e'];
    for(let i=0;i<3;i++){
      const len=51-i*9;
      for(const side of [-1,1]){
        const x=320-6-2*i+(side>0?166:-166-len);
        for(let j=0;j<6;j++){
          box(x-Math.floor(j/3)-3,96+i*12+j-3,len+6,8,ink);
        }
      }
    }
    for(let i=0;i<3;i++){
      const len=51-i*9;
      for(const side of [-1,1]){
        const x=320-6-2*i+(side>0?166:-166-len);
        for(let j=0;j<6;j++)box(x-Math.floor(j/3),96+i*12+j,len,1,gold[1+i]);
      }
    }
    word('СИМУЛЯТОР',32,5,4,['#fffef3','#fff4d2','#ffe1a0','#ffc279']);
    word('ЯРИКА',78,8,7,gold);
    return out;
  }
  const logo=titleLayer();
  const zones=[];
  let previous='road',moving=null;
  function reset() {moving=null;previous='road';zones.length=0;}
  function change(from,to,s) {
    previous=moving?moving.to:from;
    moving={from:previous,to,start:s.time,duration:reduced.matches?.12:.29};
  }
  function drawView(s,v,t,low,p,open) {
    c.save();
    if(v==='road'){
      Road.draw(c,{...s,openHood:open.hood,openTrunk:open.trunk},t,low);
    }else{
      const scene=(v==='hood'||v==='trunk')?Workshop:Interiors;
      scene.draw(c,v===s.view?s:{...s,view:v},t,low,null,zones,p);
    }
    c.restore();
  }
  function miniChase(s){
    const x=210,y=41;
    ctx.fillStyle='#151928ed';ctx.fillRect(x,y,220,22);
    ctx.fillStyle='#827080';ctx.fillRect(x+4,y+18,212,1);
    const rival=334-Math.round(Math.min(1,s.gap/150)*117);
    Road.mini(ctx,0,378,y+1);
    Road.mini(ctx,1,rival,y+1);
    if(s.hook==='pending'){
      ctx.fillStyle='#ff805c';ctx.fillRect(rival+38,y+12,Math.max(1,381-rival-38),2);
    }
  }
  function draw(s,p,t){
    const low=reduced.matches;
    zones.length=0;
    ctx.save();ctx.imageSmoothingEnabled=false;
    const k=moving?Math.min(1,(s.time-moving.start)/moving.duration):1;
    if(k>=1||s.phase!=='driving')moving=null;
    const v=moving?(k<.5?moving.from:moving.to):s.view;
    const m=moving?Math.sin(k*Math.PI):0;
    const open={hood:0,trunk:0};
    if(moving&&!low) open[moving.from==='road'?moving.to:moving.from]=m;
    drawView(s,v,t,low,p,open);
    const toward=moving&&['cabin','backseat'].includes(moving.from)&&['cabin','backseat'].includes(moving.to);
    const zoom=moving&&!low&&!toward&&v==='road'?1+.58*m:1;
    const dx=low?0:Math.round(toward?m*(k<.5?-128:128)*(moving.to==='backseat'?1:-1):(1-zoom)*464);
    ctx.fillStyle='#171825';ctx.fillRect(0,0,640,360);
    ctx.drawImage(layer,dx,Math.round((1-zoom)*221),Math.round(640*zoom),Math.round(360*zoom));
    if(moving){
      ctx.globalAlpha=m*.87;ctx.fillStyle='#141527';ctx.fillRect(0,0,640,360);ctx.globalAlpha=1;
      zones.length=0;
    }
    if(s.phase==='menu')ctx.drawImage(logo,0,0);
    if(s.phase==='driving'&&(s.view!=='road'||moving))miniChase(s);
    ctx.restore();
  }
  const over=(p,z)=>p.x>=z.x&&p.x<z.x+z.w&&p.y>=z.y&&p.y<z.y+z.h;
  function hit(p){return zones.findLast(z=>over(p,z));}
  return {draw,reset,change,zones,hit,reduced,get busy(){return !!moving;}};
})();
