'use strict';

window.Workshop = (() => {
  const {sin, cos, PI, round, abs} = Math;
  const ink = '#151c2a', dark = '#222c38', slate = '#35444f', steel = '#566669';
  const grey = '#89958a', light = '#cec6a3', gold = '#ffcb5a', white = '#fff1bc';
  const amber = '#ffab48', ochre = '#ac622d', ok = '#80e1ae', error = '#ff624a';
  const black = '#0c141e', green = '#235149', jade = '#47806a', patina = '#7ea582';
  const metal = [slate, steel, grey, light], rubber = [black, ink, dark, slate];
  const brass = ['#714532',ochre,amber,white], enamel = ['#163639',green,jade,patina];
  const wires = [
    ['#812f40', '#ef5446', '#ffb68a', 'красный'],
    ['#22608b', '#4bc6ee', '#b9ffff', 'голубой'],
    ['#a75527', '#ffbd37', '#fff6a1', 'жёлтый']
  ];
  const parts = [
    ['wires', 90, 125, 122, 114, 'Электрика'],
    ['bolts', 229, 118, 179, 121, 'Крепления'],
    ['heat', 426, 121, 122, 118, 'Охлаждение'],
    ['lid', 278, 251, 84, 40, 'Защёлка капота']
  ];
  let ctx, pointer, zones, time, balance;
  // Rasterize the static castings, upholstery and hardware once. All interaction
  // layers use the same integer grid as their hit areas.
  const plates = new Map();
  function sprite(id, x, y, w, h, paint) {
    if (!plates.has(id)) {
      const saved = ctx, cache = document.createElement('canvas');
      cache.width = w;
      cache.height = h;
      ctx = cache.getContext('2d');
      paint();
      plates.set(id,cache);
      ctx = saved;
    }
    ctx.drawImage(plates.get(id),round(x),round(y));
  }
  const rect = (x, y, w, h, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  function box(x,y,w,h,c,cut=3) {
    rect(x,y+cut,w,h-cut*2,c);
    for (let i=1;i<=cut;i++) {
      rect(x+i,y+cut-i,w-i*2,1,c);
      rect(x+i,y+h-cut+i-1,w-i*2,1,c);
    }
  }
  function block(x,y,w,h,[shadow,side,face,shine],cut=4) {
    box(x,y,w,h,black,cut);
    box(x+2,y+2,w-4,h-4,shadow,cut-1);
    box(x+2,y+2,w-5,h-7,side,cut-1);
    box(x+2,y+2,w-6,h-9,face,cut-1);
    rect(x+cut,y+2,w-2*cut-1,2,shine);
    rect(x+2,y+cut,1,h-2*cut-6,shine);
  }
  function oval(x,y,rx,ry,c) {
    for (let i=-ry;i<=ry;i++) {
      const r=round(rx*Math.sqrt(1-(i/(ry+.25))**2));
      rect(x-r,y+i,r*2+1,1,c);
    }
  }
  function disc(x,y,r,c) { oval(x,y,r,r,c); }
  function path(points,c,w=1,dy=0) {
    const pad = Math.floor(w/2);
    for (let i=2;i<points.length;i+=2) {
      const x=points[i-2], y=points[i-1];
      const dx=points[i]-x, d=points[i+1]-y;
      const n=Math.max(1,abs(round(dx)),abs(round(d)));
      for (let j=0;j<=n;j++) rect(x+dx*j/n-pad,y+d*j/n-pad+dy,w,w,c);
    }
  }
  function poly(p,c) {
    const ys=p.filter((_,i)=>i%2);
    for (let y=round(Math.min(...ys)); y<=Math.max(...ys); y++) {
      const xs=[];
      for (let i=0, j=p.length-2; i<p.length; j=i,i+=2) {
        if ((p[i+1]>y) !== (p[j+1]>y))
          xs.push(round(p[i]+(y-p[i+1])*(p[j]-p[i])/(p[j+1]-p[i+1])));
      }
      xs.sort((a,b)=>a-b);
      for (let i=0;i<xs.length;i+=2) rect(xs[i],y,xs[i+1]-xs[i],1,c);
    }
  }
  function pipe(p,w,colors=rubber) {
    const [shade,base,glint] = colors;
    path(p,black,w+2,2);
    path(p,shade,w);
    path(p,base,w-2,-1);
    path(p,glint,Math.max(1,Math.floor(w/4)),-Math.floor(w/3));
  }
  function screw(x,y) {
    disc(x,y+1,4,black);
    disc(x,y,3,steel);
    rect(x-2,y-2,4,2,light);
    path([x-2,y+2,x+2,y-2],ink);
  }
  function hatch(x,y,n,col) {
    for(let i=0;i<n;i++) poly([x+i*10,y, x+5+i*10,y, x-1+i*10,y+8, x-6+i*10,y+8],col);
  }
  function chevron(x,y) {
    y+=round(2*sin(time*6));
    path([x-8,y-4,x,y+2,x+8,y-4],ink,8);
    path([x-8,y-4,x,y+2,x+8,y-4],gold,4);
  }
  function zone(id, x, y, w, h, label, active = false) {
    zones.push({id, x, y, w, h, label});
    const hover = pointer.x >= x && pointer.x < x+w && pointer.y >= y && pointer.y < y+h;
    if (active || hover) {
      for (const X of [x, x+w-3]) for (const Y of [y, y+h-3]) {
        const col = hover ? white : gold;
        const xx = X === x ? X : X-9, yy = Y === y ? Y : Y-9;
        rect(xx-1,Y-1,14,5,ink);
        rect(X-1,yy-1,5,14,ink);
        rect(xx,Y,12,3,col);
        rect(X,yy,3,12,col);
      }
    }
    return hover;
  }

  // The bonnet is seen straight down. Paint the stamped body panels under the
  // overlapping looms and housings, so that each assembly has a clear silhouette.
  function bodywork() {
    rect(0,0,640,360,ink);
    rect(0,40,640,260,green);
    box(30,57,580,228,black,31);
    box(35,58,570,217,slate,29);
    box(46,66,548,201,dark,23);
    box(63,79,514,186,black,16);
    for (let x=74; x<565; x+=26) {
      rect(x,82,17,173,ink);
      rect(x,82,1,173,dark);
    }
    // Narrow stamped wings with long broken reflections on the clear coat.
    for (const x of [0,611]) {
      rect(x,54,29,235,'#153641');
      rect(x+2,56,22,227,jade);
      rect(x+7,85,17,182,green);
      rect(x+3,88,2,69,patina);
      rect(x+4,164,1,24,patina);
      rect(x+21,103,3,121,'#143a3d');
      for (let i=0;i<5;i++) rect(x+5,202+i*6,2,3,jade);
      path([x+3,112,x+8,107,x+8,90],light);
      for (const y of [83,180,254]) screw(x+15,y);
    }
    block(56,44,528,45,rubber,8);
    for (let x=84;x<559;x+=6) {
      rect(x,65,4,13,black);
      rect(x,78,4,1,steel);
    }
    for (const x of [96,361]) {
      pipe([x,72,x+18,66,x+145,55],7,[black,slate,steel]);
      disc(x,72,8,ink);
      screw(x,72);
    }
    // Towers with real recesses, washers and a flanged cap.
    for (const x of [56,583]) {
      disc(x,111,34,black);
      disc(x,109,33,green);
      disc(x-1,106,32,jade);
      disc(x-1,104,28,patina);
      disc(x,106,28,green);
      disc(x,106,20,dark);
      disc(x,106,17,black);
      disc(x,105,14,steel);
      disc(x,107,13,slate);
      disc(x,107,9,ink);
      screw(x,106);
      for (const a of [0,2.1,4.2]) screw(x+round(24*sin(a)),106-round(24*cos(a)));
    }
  }
  function frontRail() {
    block(25,257,590,48,enamel,11);
    rect(65,261,503,2,light);
    box(125,268,390,19,green,5);
    for (const x of [80,402]) {
      box(x,269,157,13,ink);
      for(let i=0;i<17;i++) rect(x+5+i*9,271,4,11,slate);
      rect(x+4,282,150,1,patina);
    }
    for(const x of [18,511]) {
      block(x,281,111,28,metal);
      for(let i=0;i<24;i++) rect(x+6+4*i,286,2,14,i<7 ? amber : light);
      rect(x+5,286,91,2,white);
    }
    block(281,258,78,43,metal,6);
    box(298,261,44,30,ink,7);
    box(305,263,30,20,black,5);
    pipe([311,283,311,275,315,271,329,271,333,275,333,287],6,[slate,grey,light]);
    block(306,281,32,14,rubber);
    for (const x of [47,253,291,349,387,593]) screw(x,275);
    box(484,264,40,10,ink,1);
    hatch(492,265,3,amber);
    // Small chips and glints, grouped rather than distributed across every surface.
    for (const [x,y] of [[58,271],[195,266],[352,266],[560,276],[147,283],[14,230],[599,244]]) {
      path([x,y,x+5,y-3,x+8,y-3],light);
      rect(x+1,y+1,4,1,jade);
      rect(x+9,y-2,2,1,steel);
    }
  }
  function tank(x,y,col) {
    block(x,y,49,61,[slate,grey,'#b1b092',light],10);
    box(x+5,y+31,38,21,col,5);
    rect(x+1,y+34,46,5,grey);
    rect(x+1,y+34,45,2,light);
    rect(x+7,y+24,3,21,light);
    for (let i=0;i<5;i++) rect(x+33,y+25+i*5,6,2,steel);
    disc(x+24,y+18,15,slate);
    disc(x+24,y+16,14,ink);
    disc(x+24,y+15,12,col);
    rect(x+15,y+12,19,5,slate);
    rect(x+15,y+12,19,2,light);
  }
  function hoses() {
    pipe([72,96,152,96,169,113,216,113,227,124,227,202,211,218,211,269],13);
    pipe([55,139,55,176,77,198,77,222,102,247,143,247,155,235],12);
    pipe([69,144,97,116,132,116,161,145],6,['#522833','#a84a40','#f28559']);
    pipe([367,98,440,98,461,119,548,119,564,135,564,183],14);
    pipe([512,253,557,253,584,226,584,130],14);
    pipe([423,257,472,257,488,241,488,212],10,[slate,steel,light]);
    pipe([97,214,124,241,176,241,192,257,271,257],9,[slate,steel,grey]);
    for(let i=0;i<4;i++) {
      const x=243+i*41;
      pipe([x,176,x,112,x+12,100,x+24,100,x+30,106,x+30,122],18,[slate,steel,grey]);
      rect(x+5,94,18,3,light);
      block(x-12,112,23,14,metal,2);
      pipe([x+13,199,x+13,251,x+32,270],14);
      block(x+4,241,18,14,metal,2);
    }
    pipe([405,125,407,125,422,140,422,215,406,231,406,254,427,275,465,275],22);
    for (let y=148; y<214; y+=6) {
      rect(410,y,24,4,ink); rect(411,y,19,2,slate); rect(414,y,6,2,steel);
    }
    for(const x of [107,117,127,137,410,421,432]) {
      rect(x,89,6,17,ink); rect(x,90,3,13,slate); rect(x,92,3,5,steel);
    }
    for(const x of [90,154,395,472]) block(x,87,13,22,metal,2);
    for(const y of [148,154,160,166,172,226,232]) {
      rect(47,y,16,2,steel); rect(576,y,16,2,steel);
    }
    tank(33,179,'#4393a8');
    tank(556,161,'#c27b47');
    block(547,224,51,31,rubber);
    for(let x=552;x<590;x+=8) rect(x,230,5,14,steel);
  }
  function harness() {
    block(90,125,122,114,[black,ink,slate,steel],8);
    block(96,132,110,96,rubber,5);
    for(let i=0;i<3;i++) {
      const y=151+i*26;
      block(102,y-10,23,23,metal);
      block(176,y-10,23,23,metal);
      pipe([119,y,133,y,139,y-6,157,y-6,163,y,181,y],9,wires[i]);
      for(const x of [111,174]) {
        box(x,y-7,15,15,ink);
        rect(x+3,y-5,10,9,wires[i][1]);
        rect(x+3,y-5,10,2,wires[i][2]);
        rect(x+10,y-4,2,8,wires[i][0]);
      }
    }
    screw(97,132); screw(204,222);
    block(110,110,52,21,rubber);
    for (let x=116;x<155;x+=8) rect(x,115,5,8,x%3===0 ? ochre : grey);
    box(131,213,34,14,ink);
    poly([147,214,157,214,150,219,156,219,143,225,147,221,141,221],gold);
  }
  function engine() {
    block(229,118,179,121,[ink,slate,steel,grey],12);
    block(238,125,161,99,metal,9);
    for (let i=0;i<8;i++) {
      const y=132+10*i;
      box(246,y,145,7,steel);
      rect(250,y,137,3,slate);
      rect(250,y+7,137,1,light);
      rect(257,y+7,12+i*4,1,white);
    }
    block(238,147,160,55,[dark,slate,steel,light],9);
    for (const x of [266,318,370]) {
      disc(x,174,22,slate); disc(x,172,21,ink);
      disc(x,172,18,grey); disc(x,173,18,steel);
      box(x-14,159,29,29,'#673c32',7);
      box(x-14,156,28,27,ochre,7);
      box(x-14,156,28,24,gold,7);
      box(x-12,158,24,20,amber,6);
      rect(x-7,156,14,3,white);
      path([x-6,174,x+6,163],ochre,5);
      path([x-6,175,x+6,164],ink,3);
    }
    for (const x of [236,400]) for (const y of [131,222]) screw(x,y);
    box(289,202,59,13,slate);
    for (let i=0;i<3;i++) {
      const x=300+i*12;
      poly([x,212,x+6,205,x+12,205,x+6,212],light);
    }
    pipe([248,107,262,107,276,121,373,121],6,[black,ink,slate]);
    block(300,114,12,16,metal,2);
    rect(247,133,2,7,light);
    path([379,207,385,201,389,201],light);
  }
  function bonnet() {
    bodywork(); hoses(); frontRail(); harness(); engine();
    block(426,121,122,118,[ink,dark,slate,steel],10);
    for(let x=435;x<541;x+=7) {
      rect(x,129,4,96,ink);
      rect(x,130,1,95,grey);
    }
    for (const x of [435,538]) for(const y of [131,222]) screw(x,y);
    disc(487,177,52,ink);
    disc(487,176,50,grey);
    disc(487,178,50,steel);
    disc(487,177,46,black);
    for (let i=-4;i<=4;i++) {
      const h=round(Math.sqrt(45*45-(i*9)**2));
      rect(485+9*i,177-h,3,2*h,dark);
    }
    // Warm glints pick out the upper edges facing the low sun.
    for (const [x,y,w] of [[45,75,15],[572,75,15],[98,127,39],[244,120,88],[259,127,37],[247,149,54],[432,123,48],[292,260,41],[41,181,23],[564,163,14]]) {
      rect(x,y,w,1,'#ffb96a');
      rect(x+1,y,Math.ceil(w/4),2,white);
      rect(x+w+4,y,3,1,light);
    }
  }
  function fan(angle) {
    for(let i=0;i<6;i++) {
      const a=i*PI/3+angle, dx=cos(a), dy=sin(a);
      const blade=(pts,col)=>poly(pts.flatMap(([x,y])=>[round(487+x*dx-y*dy),round(177+x*dy+y*dx)]),col);
      blade([[6,-6],[29,-9],[40,-6],[43,2],[36,19],[15,9],[7,10]],slate);
      blade([[6,-6],[29,-9],[40,-6],[41,2],[37,13],[25,7],[7,7]],grey);
      blade([[6,-6],[29,-9],[40,-6],[40,-2],[27,-5]],light);
    }
    disc(487,177,15,ink);
    disc(487,176,12,ochre);
    disc(487,174,11,amber);
    screw(487,174);
  }
  function smoke(x,y,progress) {
    ctx.save();
    const alpha=ctx.globalAlpha;
    for (let i=0;i<8;i++) {
      const age = (time*.8 + i/8)%1;
      ctx.globalAlpha = alpha*(1-age) * (progress ? .35 : .68);
      const r=round(4+age*10);
      disc(x+round(sin(age*7+i)*16), y-round(45*age),r, light);
    }
    ctx.restore();
  }
  function tick(x,y) {
    disc(x,y,11,ink);
    path([x-5,y,x-1,y+4,x+6,y-4],ok,3);
  }
  const letters = {
    'С':[15,16,16,16,16,16,15], 'Т':[31,4,4,4,4,4,4],
    'О':[14,17,17,17,17,17,14], 'П':[31,17,17,17,17,17,17],
    'Д':[6,10,10,10,10,31,17], 'Л':[7,9,9,9,9,9,17],
    'И':[17,17,19,21,25,17,17], 'Ь':[16,16,16,30,17,17,30]
  };
  function key(id,cx,y,w,label,pressed) {
    const x=cx-w/2;
    block(x,y,w,49,rubber,7);
    const hover=zone(id,x,y,w,49,label,true);
    const dy=(pressed||hover&&pointer.down)?3:0;
    block(x+5,y+4+dy,w-10,41-dy,hover?[ochre,amber,white,white]:brass,5);
    const start=cx-(label.length*18-3)/2;
    for(let i=0;i<label.length;i++) {
      letters[label[i]].forEach((row,j)=>{
        for(let bit=0;bit<5;bit++) if(row&(16>>bit)) rect(start+i*18+bit*3,y+11+dy+j*3,3,3,ink);
      });
    }
  }
  function meter(x,y,w,n,completed,col) {
    const step=w/n;
    for(let i=0;i<n;i++) {
      box(x+i*step,y,step-1,12,black,2);
      box(x+i*step+2,y+2,step-5,7,i<completed?col:slate,1);
      rect(x+i*step+3,y+2,step-7,1,i<completed?white:steel);
    }
  }
  function workbench(type) {
    block(124,73,392,214,[black,ink,slate,light],13);
    box(133,82,374,193,ink,8);
    box(136,85,368,187,dark,7);
    for (let y=92;y<267;y+=12) {
      rect(143,y,354,5,ink);
      rect(143,y+5,354,1,slate);
    }
    for (const x of [133,506]) for (const y of [83,274]) screw(x,y);
    if(type==='wires') {
      for (const x of [151,393]) {
        block(x,93,96,171,[black,ink,slate,steel],7);
        for(let y=105;y<=219;y+=57) block(x+9,y,78,43,rubber);
      }
      for (const x of [259,375]) for(let y=98;y<259;y+=10) rect(x,y,3,6,slate);
      for (const y of [88,260]) hatch(300,y,5,steel);
    }
    if(type==='bolts') {
      block(143,99,354,156,[ink,slate,steel,light],17);
      block(153,116,334,116,metal,15);
      for (let y=126;y<217;y+=9) {
        rect(166,y,306,5,steel);
        rect(170,y+5,298,1,light);
      }
      for(const x of [160,479]) for (const y of [110,233]) screw(x,y);
      for(const x of [246,357]) rect(x,102,40,4,light);
      for(const x of [156,266,377]) hatch(x+26,257,6,amber);
    }
    if(type==='heat' || type==='lid') {
      block(148,100,344,87,[ink,slate,steel,light],7);
      box(159,112,322,59,ink,6);
      for (const x of [157,482]) for (const y of [108,174]) screw(x,y);
      for(const x of [173,412]) {
        block(x,193,55,61,rubber,8);
        if(type==='lid') {
          block(x+12,197,31,37,metal,4);
          box(x+18,202,19,19,ink);
          hatch(x+16,235,3,amber);
        } else {
          for(let y=203;y<245;y+=6) {
            rect(x+7,y,41,4,black);
            rect(x+7,y,41,1,steel);
          }
        }
      }
    }
  }
  function emblem(i,x,y,c) {
    if(i===0) disc(x,y,6,c);
    if(i===1) poly([x,y-8,x+8,y+6,x-8,y+6],c);
    if(i===2) rect(x-6,y-6,12,12,c);
  }
  function terminal(i,x,y,receiver,done) {
    const [shade,face,shine]=wires[i];
    if(receiver) pipe([x+21,y,502,y],11,wires[i]);
    else pipe([136,y,x-19,y],11,wires[i]);
    if(!receiver && !done) {
      for (const dy of [-7,3]) {
        rect(x+17,y+dy,17,7,ink);
        rect(x+21,y+dy+1,12,4,amber);
        rect(x+21,y+dy+1,11,1,white);
      }
    }
    block(x-25,y-17,50,36,[ink,shade,face,shine],6);
    if(receiver&&!done) {
      box(x-20,y-12,38,21,ink);
      emblem(i,x,y-2,face);
    } else {
      for(const dx of [-19,-15,12,16]) rect(x+dx,y-9,2,16,shade);
      emblem(i,x-1,y-2,ink);
    }
    if(done && receiver) tick(x-20,y);
  }
  function wiring(s, f) {
    const row=i=>124+i*57;
    for (let i=0; i<3; i++) {
      if (!f.matched[i]) continue;
      const y=row(i), y2=row(f.order.indexOf(i));
      pipe([212,y,258+i*6,y,370+i*6,y2,428,y2],10,wires[i]);
    }
    const selected=pointer.drag || s.selected;
    for (let i=0;i<3;i++) {
      const y=row(i),y2=row(f.order.indexOf(i)),done=f.matched[i];
      terminal(i,197,y,false,done);
      terminal(i,442,y2,true,done);
      if (done) continue;
      const mark=selected==='wire'+i||selected==='plug'+i;
      const hover=zone('wire'+i,166,y-22,72,44,'Провод, '+wires[i][3],mark);
      zone('plug'+i,406,y2-22,72,44,'Разъём, '+wires[i][3],mark);
      if(!selected && (hover||sin(time*5+i)>.1)) {
        path([250,y-5,255,y,250,y+5],light,2);
      }
    }
    if(/^(wire|plug)[0-2]$/.test(pointer.drag)) {
      const i=Number(pointer.drag.slice(-1)),right=pointer.drag.startsWith('plug');
      const x=right?418:223, y=row(right?f.order.indexOf(i):i);
      const px=Math.max(138,Math.min(502,pointer.x)), py=Math.max(88,Math.min(272,pointer.y));
      pipe([x,y,x+(right?-22:22),y,px,py],10,wires[i]);
      disc(px,py,9,ink);
      emblem(i,px,py,wires[i][1]);
    }
  }
  function head(n,x,y,count,active) {
    const done=count===balance.taps;
    disc(x,y+4,42,slate);disc(x,y,41,black);
    disc(x,y,38,steel);disc(x,y+2,36,dark);
    const tone=done?ok:active?gold:light;
    const sides=[6,8,4][n], angle=(n===2 ? .25 : 0)*PI+count*PI/6;
    const shape=(r,dy,c)=> {
      const p=[];
      for(let j=0;j<sides;j++) {
        const a=angle+j*2*PI/sides;
        p.push(round(x+cos(a)*r),round(y+sin(a)*r)+dy);
      }
      poly(p,c);
    };
    shape(34,3,ink); shape(32,2,active?ochre:steel);
    shape(32,-3,active?white:light); shape(32,-1,tone);
    shape(27,0,active?(sin(time*8)>.2?gold:amber):done?ok:grey);
    if(done) tick(x,y);
    else {
      const a=count*PI/4-.5;
      for(let j=0;j<(n===1?2:1);j++) {
        const dx=16*cos(a+j*PI/2),dy=16*sin(a+j*PI/2);
        path([x-dx,y-dy,x+dx,y+dy],tone,7,2);
        path([x-dx,y-dy,x+dx,y+dy],ink,7);
      }
    }
  }
  function fasteners(f) {
    for (let i=0; i<3; i++) {
      const x = 210+i*110, count=f.bolts[i];
      const active=f.order[Math.floor(f.progress/balance.taps)]===i;
      head(i,x,170,count,active);
      meter(x-36,223,72,balance.taps,count,ok);
      zone('bolt'+i,x-47,123,94,94,'Крепление '+(i+1),active);
      if(active) {
        chevron(x,112);
        if(sin(time*10)>.1) rect(x-16,239,32,2,gold);
      }
    }
  }
  function timingPanel(s) {
    const f=s.fault, half=300*balance.green;
    rect(170,132,300,26,'#90393b');
    rect(170,132,300,20,error);
    rect(320-half,132,half*2,26,jade);
    rect(320-half,132,half*2,20,ok);
    for(let i=0;i<=30;i++) {
      const major=i%5===0;
      rect(169+i*10,major?117:121,2,major?11:7,major?white:grey);
    }
    const x=round(170+300*s.marker);
    rect(x-4,120,9,45,ink);
    rect(x-2,122,5,41,white);
    poly([x-7,117,x+8,117,x,129],white);
    key('stop',320,198,122,'СТОП',f.lock>0);
    if(f.type==='lid') {
      for (const x of [200,439]) clasp(x,209+round(2*sin(time*20)));
    } else {
      meter(277,178,86,balance.stops,f.progress,ok);
      smoke(200,218,f.progress);
      smoke(437,218,f.progress);
    }
  }
  function clasp(x,y) {
    pipe([x-9,y+8,x-9,y-4,x-5,y-8,x+5,y-8,x+9,y-4,x+9,y+8],5,[ochre,gold,white]);
    block(x-18,y+4,36,17,brass);
    rect(x-9,y+9,18,3,ink);
  }
  function hood(s) {
    const f = s.fault;
    sprite('bonnet',0,0,640,360,bonnet);
    fan(time * (f?.type === 'heat' ? .4 : 2.5));
    for (const [id,x,y,w,h,label] of parts) {
      if (f?.open) continue;
      const active = f?.type === id;
      const fixed = s.lastFix===id && s.repairFx>0;
      if (id==='lid') {
        if (!active && !fixed) continue;
        const dy=active ? round(2*sin(time*20)) : 0;
        block(x+3,y+1,w-6,h-2,[ink,slate,steel,light],7);
        box(298,256,44,28,ink,6);
        for(const x of [291,348]) screw(x,269);
        clasp(320,266+dy);
      }
      if (active) {
        ctx.save();
        ctx.globalAlpha *= .1+.07*sin(time*5);
        box(x,y,w,h,error,8);
        ctx.restore();
        if (id === 'heat') smoke(x+w/2,y+7,f.progress);
      }
      if (id!=='lid'||active) zone(id,x,y,w,h,label,active);
      if(active) chevron(x+w/2,y-9);
      if(fixed) {
        ctx.save();
        ctx.globalAlpha*=Math.max(0,s.repairFx-.5);
        box(x,y,w,h,ok,8);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha*=Math.min(1,4*s.repairFx);
        tick(x+w/2,y+8);
        ctx.restore();
      }
    }
    if (f?.open) {
      ctx.save();
      ctx.globalAlpha *= .6;
      rect(0,0,640,360,black);
      ctx.restore();
      sprite('bench-'+f.type,0,0,640,360,()=>workbench(f.type));
      if (f.type === 'wires') wiring(s,f);
      if (f.type === 'bolts') fasteners(f);
      if (f.type === 'heat' || f.type === 'lid') timingPanel(s);
    }
  }
  // Looking into the hatch: patterned seat backs and carpet recede towards
  // the top edge. A central pool of light separates the loose can from spares.
  function bootShell() {
    rect(0,0,640,360,'#a88064');
    rect(0,126,640,234,'#575265');
    box(9,27,622,292,black,46);
    box(13,28,614,286,green,46);
    box(17,34,606,271,jade,48);
    box(20,40,600,263,patina,47);
    box(23,35,594,264,green,46);
    box(32,32,576,268,ink,47);
    box(39,26,562,269,steel,47);
    box(41,25,558,269,black,47);
    box(49,33,542,253,dark,48);
    for (const x of [104,324]) {
      block(x,34,212,125,[black,ink,slate,steel],11);
      box(x+15,45,182,100,dark,9);
      for (let y=56;y<144;y+=12) {
        rect(x+19,y,173,2,slate);
        for(let i=0;i<11;i++) {
          rect(x+24+i*15,y+1,2,10,slate);
          rect(x+26+i*15,y+1,3,1,steel);
        }
      }
      block(x+151,66,34,24,rubber);
      rect(x+161,73,14,4,steel);
      for(let y=57;y<145;y+=5) rect(x+9,y,1,3,steel);
    }
    // Broad wheel housings in the hatch lining.
    for (const side of [-1,1]) {
      const shell=(pts,c)=>poly(pts.map((v,i)=>i%2?v:320+side*v),c);
      shell([191,64,243,64,270,115,270,225,230,252,159,215,159,156,187,115],ink);
      shell([197,62,241,62,255,140,259,220,171,208,171,158,195,126],slate);
      shell([199,69,235,69,235,135,211,167,171,167,171,153,196,122],steel);
      shell([202,69,235,69,230,130,206,160,169,160,169,153,200,122],dark);
      shell([223,157,258,132,258,232,193,232,193,182],dark);
      for(let j=0;j<7;j++) rect(320+side*217-10,81+j*5,20,3,ink);
      const p=[320+side*241,69,320+side*273,162,320+side*273,222];
      pipe(p,8,[black,ink,steel]);
      pipe(p.slice(0,4),5,[slate,grey,white]);
      for (const y of [168,226]) screw(320+side*277,y);
    }
    poly([123,148,517,148,587,275,54,275],ink);
    poly([127,152,513,152,573,268,67,268],slate);
    poly([354,153,513,153,569,267,189,267],'#514952');
    for(let i=0;i<37;i++) {
      const x=70+i*14;
      path([x,266,round(320+(x-320)*.76),157],x<300?dark:'#403f48',2);
    }
    for(let i=0;i<630;i++) {
      const y=157+(i*17)%108;
      const x=126-(y-157)*.45+(i*187)%(387+round((y-157)*.85));
      rect(x,y,1+i%3,1,i%3?slate:steel);
    }
    // Worn rubber cargo mat and a recessed cradle for the available can.
    oval(317,248,112,20,ink);
    block(229,222,174,48,rubber,10);
    for(let x=243;x<393;x+=8) rect(x,229,4,28,slate);
    for(const x of [238,379]) hatch(x+2,248,2,ochre);
    // Sill, lock and rear lights.
    block(47,265,546,58,enamel,12);
    block(95,267,450,32,rubber,6);
    for (let x=108; x<535; x+=8) {
      rect(x,271,4,19,slate);
      rect(x,271,1,16,steel);
    }
    block(285,263,70,37,metal,7);
    box(298,269,44,21,ink,6);
    pipe([311,289,311,278,315,274,325,274,329,278,329,289],5,metal);
    for (const x of [292,347]) screw(x,279);
    for (const x of [10,545]) {
      block(x,229,85,80,[black,ink,dark,steel],8);
      for (let i=0;i<3;i++) {
        const y=235+21*i;
        const edge=i===0?'#a84433':'#73293b';
        box(x+6,y,73,19,edge,3);
        rect(x+9,y+2,68,11,i===0?amber:error);
        for(let j=0;j<10;j++) rect(x+10+7*j,y+4,3,12,edge);
        rect(x+9,y+1,43,2,i===0?white:'#ff9973');
        rect(x+54,y+1,9,2,amber);
      }
    }
  }
  function spare() {
    // A compact spare, half concealed by the bottle carrier.
    const x=155,y=162;
    disc(x,y+3,72,black);
    disc(x,y,69,slate);
    disc(x,y,67,ink);
    for(let i=0;i<36;i++) {
      const a=i*PI/18;
      path([x+67*cos(a),y+67*sin(a),x+60*cos(a+.055),y+60*sin(a+.055)],slate,3);
    }
    disc(x,y,57,slate);disc(x,y+1,54,dark);
    disc(x,y,46,ink);disc(x,y,40,steel);disc(x,y+2,37,slate);
    for(let i=0;i<10;i++) {
      const a=i*PI/5;
      disc(x+round(28*cos(a)),y+round(28*sin(a)),6,ink);
    }
    disc(x,y,20,ink);disc(x,y,18,grey);disc(x,y,9,dark);
    path([108,117,118,110,132,104],steel,2);
    // Compact fabric tool roll with a chrome open spanner and a corner patch.
    block(460,91,67,114,[ink,'#553343','#94423d','#ce7753'],8);
    block(471,82,44,25,rubber,5);
    rect(481,88,24,7,ink);
    for(let i=0;i<11;i++) rect(520,103+i*7,1,4,amber);
    for(let i=0;i<7;i++) rect(468+i*7,110,4,1,amber);
    path([477,155,500,130],ink,10);
    path([477,153,500,128],grey,7);
    path([476,151,499,126],light,2);
    disc(502,126,10,grey); disc(504,123,6,'#94423d');
    path([505,122,511,116],'#94423d',9);
    path([466,176,505,161,519,165],ochre,3);
    box(78,180,48,67,ink,6);
    for(let x=80;x<123;x+=6) rect(x,184,3,54,slate);
    box(75,201,52,10,ochre);
    rect(78,202,48,3,amber);
  }
  function bottle(x,y) {
    const glass='#588771',edge='#acd4a7';
    box(x+6,y,12,22,ink,2);
    box(x+8,y+1,8,21,glass,2);
    box(x+4,y,16,7,ink,2);
    rect(x+6,y+1,12,4,edge);
    rect(x+8,y+1,8,2,dark);
    rect(x+9,y+6,2,11,white);
    box(x,y+15,24,37,black,6);
    box(x+2,y+15,20,34,green,5);
    box(x+3,y+15,17,32,glass,5);
    rect(x+4,y+22,3,21,edge);
    rect(x+7,y+18,5,3,white);
    rect(x+16,y+21,2,22,patina);
    rect(x+4,y+43,14,2,edge);
  }
  function crate(count) {
    const wood=['#462f30','#774339','#a4603e','#d09259'];
    oval(171,247,80,14,ink);
    block(102,169,131,84,wood,5);
    box(107,174,120,68,black,3);
    for(let row=1;row>=0;row--) {
      const y=176-34*row;
      for(let i=0;i<3;i++) {
        const x=117+i*37;
        oval(x+12,y+40,16,7,slate);
        if(i+3*row<count) bottle(x,y);
      }
      block(102,y+46,131,24,wood);
      rect(120,y+51,25,1,'#774339');
      rect(150,y+54,56,1,'#774339');
      rect(173,y+56,26,1,'#d09259');
    }
    for(const x of [104,219]) {
      block(x,178,12,76,wood,2);
      for (const y of [187,239]) screw(x+5,y);
    }
    block(100,236,135,21,wood);
    box(145,239,45,12,dark);
    rect(152,242,31,5,black);
    for (const x of [111,223]) screw(x,244);
  }
  function reserves(shake,loose) {
    oval(456,248,75,14,ink);
    for (const i of [0,1]) {
      const x=395+i*54+shake, y=124+i*24;
      block(x+10,y,48,36,[ink,slate,steel,grey]);
      box(x+18,y+8,31,14,black);
      box(x+50,y+6,19,29,ink);
      rect(x+53,y+8,14,10,ochre);
      rect(x+53,y+8,14,2,amber);
      block(x,y+22,75,112-i*24,[ink,'#223b47','#3a6470','#7ca299'],9);
      block(x+4,y+30,57,96-i*24,[ink,slate,'#507e82','#86a796'],7);
      for(const a of [-1,1]) {
        const p=[x+32+18*a,y+47,x+32-18*a,237];
        path(p,'#3a6470',6);path(p,'#86a796',2,-3);
      }
      rect(x+62,y+35,5,83-i*24,slate);
      rect(x+65,y+33,2,37,steel);
    }
    const bend=loose?14+shake:0;
    const strap=[388,193,406,198,448,198+bend,512,198,534,186];
    pipe(strap,17,[black,'#94423d','#d66b3b']);
    path(strap,loose?gold:'#db8645',11);
    path(strap,'#94423d',1,3);
    for(let x=410;x<506;x+=6) rect(x,195+round(bend*(1-abs(x-448)/63)),3,1,white);
    block(436,183+bend,32,33,metal,4);
    box(440,188+bend,24,19,ink);
    if(!loose) rect(443,191,18,10,ochre);
    rect(445,188+bend,4,19,light);
    if(loose) {
      block(462,171-shake,53,18,brass,2);
      block(457,168-shake,18,25,metal,3);
    }
  }
  function jerrycan() {
    const red='#9d4427', orange='#e8812f', pale='#ffe078';
    // Hollow grip and ribbed cap.
    box(15,3,67,55,ink,8);
    box(17,5,62,51,red,7);
    box(17,5,57,49,amber,7);
    box(28,16,35,29,ink,4);
    rect(24,5,44,3,pale);
    rect(19,11,3,23,gold);
    rect(66,13,3,18,orange);
    rect(32,14,26,2,ochre);
    box(82,12,25,33,ink,4);
    box(85,14,19,25,orange,3);
    block(78,6,33,22,[black,ink,slate,grey],3);
    for(let x=83;x<108;x+=5) rect(x,10,2,12,ink);
    rect(85,25,20,3,red);
    // The deep moulded sides remain visible on the right and at the base.
    box(3,29,115,118,black,12);
    box(5,31,111,113,red,11);
    box(6,31,106,109,orange,10);
    box(6,31,94,105,amber,10);
    box(10,36,87,97,gold,9);
    box(13,39,81,91,orange,8);
    box(15,43,77,85,amber,7);
    rect(18,31,74,3,pale);
    rect(18,31,30,3,white);
    rect(7,44,3,78,pale);
    rect(103,46,4,78,red);
    rect(110,44,2,33,amber);
    for(const a of [-1,1]) {
      const p=[54+28*a,54,54-28*a,117];
      path(p,ochre,9);path(p,orange,8,2);path(p,pale,4,6);
    }
    disc(54,85,25,ochre);disc(54,86,24,pale);disc(54,85,22,ink);
    poly([54,68,66,86,42,86],gold);
    disc(54,88,11,gold);
    rect(47,87,3,6,white);rect(50,93,3,2,white);
    for(const x of [10,84]) {
      rect(x,136,18,3,red);rect(x+3,133,12,2,orange);
    }
    path([18,117,20,114,24,114],pale);
    path([87,51,90,48,91,48],white);
  }
  function trunk(s) {
    sprite('boot',0,0,640,360,()=>{bootShell();spare();});
    sprite('stock-'+s.bottles,95,137,150,125,()=>{
      ctx.translate(-95,-137);
      crate(s.bottles);
    });
    const loose=s.event?.type==='rattle';
    if (loose) {
      reserves(round(2*sin(time*27)),true);
      zone('strap',386,135,146,116,'Закрепить канистры',true);
      chevron(450,125);
    } else {
      sprite('reserves',376,116,170,148,()=>{
        ctx.translate(-376,-116);
        reserves(0,false);
      });
    }
    if(s.canDelay>0) {
      const pct=1-s.canDelay/balance.restock;
      block(267,192,100,23,rubber);
      rect(274,198,86*pct,7,ok);
      tick(317,171);
      return;
    }
    const y=s.canHeld ? (pointer.drag==='can'?83:87) : 110;
    sprite('can',254,y,120,150,jerrycan);
    if (s.canHeld) {
      key('pour',310,214,144,'ДОЛИТЬ',s.pouring);
      const pct=s.pour/balance.pour;
      box(246,199,128,12,ink);
      box(249,202,122,6,slate,2);
      if (pct>0) {
        rect(249,202,122*pct,6,ok);
        rect(249,202,122*pct,1,white);
        for(let i=0;i<3;i++) {
          const age=(time*2+i/3)%1;
          rect(351+i*4,179+age*18,3,4,ok);
        }
      }
    } else if(s.fuel<100) {
      zone('can',254,110,120,150,'Взять канистру',true);
      chevron(302,101);
    }
  }
  function draw(context, s, t, reduced, images, targets, cursor) {
    ctx = context;
    balance = window.Game.B;
    pointer = cursor || {};
    zones = targets;
    time = reduced ? 0 : t;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (s.view === 'hood') hood(s);
    if (s.view === 'trunk') trunk(s);
    ctx.restore();
  }
  return {draw};
})();
