'use strict';

// 640 × 360. Большие слои трассы и кадры колёс строятся один раз на целой сетке.
window.Road = (() => {
  const golfX = 362;
  const { sin, cos, PI, floor, round, abs, min, max } = Math;
  const ink = '#171a2d', black = '#101523', steel = '#43435b', cream = '#fff1be', gold = '#ffc566';
  let c, art, seed;
  function rand(n) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return floor(n * seed / 4294967296);
  }

  function sprite(w, h, paint) {
    const saved = c;
    const sheet = document.createElement('canvas');
    sheet.width = w;
    sheet.height = h;
    c = sheet.getContext('2d');
    c.imageSmoothingEnabled = false;
    paint(w, h);
    c = saved;
    return sheet;
  }
  function rect(color, x, y, w = 1, h = 1) {
    c.fillStyle = color;
    c.fillRect(round(x), round(y), round(w), round(h));
  }
  function band(colors) {
    for (const [y, color] of colors) rect(color, 0, y, c.canvas.width, c.canvas.height - y);
  }
  function oval(color, x, y, rx, ry = rx) {
    for (let dy = -ry; dy <= ry; dy++) {
      const dx = round(rx * Math.sqrt(1 - dy * dy / (ry * ry)));
      rect(color, x - dx, y + dy, 2 * dx + 1);
    }
  }
  function line(color, x, y, X, Y, w = 1) {
    const steps = max(1, abs(X - x), abs(Y - y));
    for (let i = 0; i <= steps; i++) {
      rect(color, x + (X - x) * i / steps, y + (Y - y) * i / steps, w, w);
    }
  }
  function poly(color, ...points) {
    let y0 = Infinity, y1 = -Infinity;
    for (let i = 1; i < points.length; i += 2) {
      y0 = min(y0, points[i]);
      y1 = max(y1, points[i]);
    }
    for (let y = y0; y < y1; y++) {
      const xs = [];
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const a = points[i + 1], b = points[j + 1];
        if ((a <= y && y < b) || (b <= y && y < a)) {
          xs.push(round(points[i] + (y - a) * (points[j] - points[i]) / (b - a)));
        }
      }
      xs.sort((a,b) => a - b);
      for (let i = 0; i < xs.length; i += 2) rect(color, xs[i], y, xs[i+1] - xs[i]);
    }
  }

  function bank(x, y, size, colors) {
    // Кучевые облака с тёмной верхушкой и тонкой подсветкой снизу.
    const lobes = [];
    for (let i = 0; i < size / 4; i++) {
      const t = i * 4 / size;
      const r = 3 + rand(9);
      lobes.push([x + i*4, y - round((size * .14 + rand(6)) * sin(t*PI)**2), r]);
    }
    for (let j = 0; j < colors.length; j++) {
      for (const [cx, cy, r] of lobes) {
        const bottom = y - j * 3;
        const top = cy - j * 4;
        oval(colors[j], cx, top, r + 4, r);
        rect(colors[j], cx-r-3, top, 2*r+5, bottom-top+2);
      }
    }
    for (let n = 0; n < 16; n++) rect(colors[0],x-24+rand(size+40),y+3+rand(6),rand(35));
  }
  function sky() {
    band([[0,'#444264'],[32,'#60517b'],[54,'#805e85'],[78,'#a56687'],[95,'#d47b80'],
          [109,'#f28a72'],[122,'#ffa362'],[134,'#ffc272'],[147,'#ffd583']]);
    // Плоские плашки закатного света с облачными полосами.
    for (const [r,color] of [[60,'#ffb15e'],[47,'#ffcc6d'],[34,'#fff6b0']]) {
      oval(color,530,134,r);
    }
    for(const [x,y] of [[56,22],[87,14],[543,27],[575,10],[35,43],[585,43],[30,11],[601,22],[365,10],[114,29]]) {
      rect('#d8abc0',x,y);
      if(x===87 || x===575) {
        rect('#c898b3',x-1,y,3);
        rect('#b386a0',x,y-2,1,5);
        rect(cream,x,y);
      }
    }
    bank(-43,53,128,['#bd6f8e','#87587f','#574975','#41395e']);
    bank(550,45,158,['#bd6f8e','#97557c','#574975','#41395e']);
    for(let i=0;i<42;i++) {
      const x=rand(640), y=rand(3)*21+32;
      rect(y===32?'#523f66':y<60?'#71537d':'#975e81',x,y-rand(6),rand(35),1+rand(2));
    }
    for (let i=0; i<36; i++) {
      const y = 55+rand(77);
      const color = y>102 ? '#ffb066' : y>81 ? '#dd7b7f' : '#b4708b';
      rect(color,rand(640),y,10+rand(57),1+rand(2));
    }
    bank(-26,96,157,['#ffac72','#dd777d','#a15e80','#70517a']);
    bank(61,131,82,['#ffcc70','#f8886b','#df726e']);
    bank(122,111,59,['#ffbd67','#f68371']);
    bank(530,82,151,['#ffb367','#f58071','#ba5e7a','#74557f']);
    bank(597,129,78,['#ffdb75','#ff975d','#e57a69']);
    for (const [x,y,w] of [[473,137,28],[492,134,25],[540,144,72],[549,148,34],[465,152,70]]) {
      rect('#ffb15e',x,y,w,2);
    }
    for (const [x,y,d] of [[451,102,3],[467,94,5],[476,83,2],[502,94,2],[460,112,2]]) {
      line('#553c5d', x-d, y-2, x, y);
      line('#553c5d', x, y, x+d+1, y-3);
    }
  }

  function pine(x,y,h,tone,lit) {
    const w = floor(h/4);
    rect(tone, x, y-h, max(1,floor(h/25)), h);
    for(let d=0;d<h*.87;d+=2) {
      const r = floor(w*d/h * (.5+(d%10)*.06+rand(4)*.1));
      for(const side of [-1,1]) {
        const length = max(1,r-rand(3));
        line(tone, x, y-h+d, x+side*length, y-h+d+floor(length*.48), 2);
        if(lit && side > 0 && !rand(2)) rect(lit, x+length+1, y-h+d+floor(length*.48),1+rand(2));
      }
    }
  }
  function hills(w) {
    for(const [dy,col] of [[148,'#e58762'],[160,'#c66468'],[176,'#995574']]) {
      let wobble = 0;
      for(let x=0;x<w;x++) {
        const z = x*2*PI/w;
        wobble = wobble*.84 + rand(3)-1;
        const y = round(dy + 6*sin(z*5 + dy) + 2*sin(z*16) + 2*sin(z*9 + dy) + wobble);
        rect(col,x,y,1,200-y);
        if (dy>152 && !rand(2)) pine(x,y+3,4+rand(12),col);
      }
    }
    // Отдалённый посёлок и башни.
    for (let i=0;i<80;i++) {
      const x = rand(w), y = 159+rand(14), width = 8+rand(21);
      rect('#a45a68',x,y,width,25);
      rect('#ef8a64',x+width-4,y,4,22);
      rect('#a45a68',x+3,y-rand(6),3,6);
      rect('#ffc675',x+1,y+3,3,2);
    }
    for (const x of [180,320,853]) {
      const tone = '#8d526d';
      rect(tone,x,135,4,50);
      rect(tone,x-7,133,18,3);
      rect(tone,x-5,137,14,2);
      line(tone,x+1,124,x+1,144);
      line(tone,x,141,x-108,151);
      line(tone,x,141,x+120,151);
      rect('#ffb26a',x+3,136,1,29);
    }
    rect('#805270',0,183,w,57);
    for (let x=0;x<w;x+=2) pine(x,186,6+rand(15),'#805270');
    rect('#db8260',0,187,w,36);
    rect('#ffb45c',0,190,w,12);
    for (let i=0;i<360;i++) rect('#ef8e52',rand(w),191+rand(14),12+rand(34));
  }

  function tree(x,y,h,palette) {
    const [base, mid, light, tip] = palette;
    const r = round(h*.3), dy = y-h+r, width=max(2,round(h*.057));
    rect(base,x-width/2,dy,width,y-dy);
    line(mid,x+floor(width/2),dy,x+floor(width/2)-1,y);
    for(let i=0;i<13;i++) {
      const offset=rand(r*2)-r;
      line(base,x,y-h*.28-rand(r),x+offset,dy+rand(r),max(1,floor(width/3)));
    }
    for(let i=0;i<26;i++) {
      const a=i/26*PI*2, b=rand(r)*.89;
      const cx=x+round(cos(a)*b), cy=dy+round(sin(a)*b), size=round(r*.17)+rand(round(r*.29));
      oval(base,cx,cy,size,round(size*.93));
      if(cy<dy || cx>x) {
        for(let l=0;l<size;l++) {
          const u=rand(size+2), v=-rand(size);
          oval(u+v>size*.35 ? light : mid,cx+u,cy+v,1+rand(4),1+rand(3));
          if(u>size*.72) rect(tip,cx+u+1,cy+v,2+rand(3));
        }
      }
      for (let j=0;j<size*2;j++) {
        const u=rand(size*2)-size, v=rand(size*2)-size;
        if (u*u+v*v>size*size*1.5) continue;
        const col = v>0 || u<-size*.65 ? base : u+rand(6)>size*.63 ? light : mid;
        rect(col,cx+u,cy+v,1+rand(floor(size/3)),1+rand(3));
        if (u>size*.6 && !rand(4)) rect(tip,cx+u+1,cy+v-1,2);
      }
    }
  }
  function cottage(x,y,w,h,wall,roof) {
    const r=floor(h*.72), dark='#523d56', g=floor(w*.64);
    rect(wall,x,y-h,w,h);
    rect(dark,x+g,y-h,w-g,h);
    rect('#75465a',x,y-h,w,3);
    rect(roof,x+5,y-h-r,5,r);
    rect(dark,x+4,y-h-r,7,2);
    poly(roof,x-5,y-h,x+12,y-h-r,x+g+12,y-h-r,x+g+4,y-h);
    for(let i=0;i<g-7;i+=5) line(dark,x+12+i,y-h-r+1,x-3+i,y-h-1);
    poly('#77445b',x+g-2,y-h+1,x+g+12,y-h-r,x+w+3,y-h+1);
    line('#ffb45d',x+12,y-h-r,x+g+11,y-h-r);
    line('#ffb45d',x+g+12,y-h-r,x+w+4,y-h,2);
    line(dark,x+g+12,y-h-r,x+g-3,y-h,2);
    rect(dark,x+g+8,y-h-r+7,5,6);
    for(let i=4;i<w-6;i+=11) {
      rect(dark,x+i-1,y-h+5,8,11);
      rect(i%3?'#ffc672':'#d8765d',x+i,y-h+6,5,7);
      rect(dark,x+i+2,y-h+6,1,7);
      rect('#de8768',x+i-1,y-h+14,8,1);
    }
  }
  const warm = ['#553852','#7a465c','#ac5558','#fb8b4e'];
  const cool = ['#302d46','#503652','#793953','#ed804e'];
  function village(w) {
    for (let x=0; x<w; x+=31) {
      if(x<26 || x>w-27 || (x%600>410 && x%600<585)) continue;
      const h=21+rand(32);
      if (rand(3)) pine(x,205,h,'#693e5b','#b85c5b');
      else tree(x,206,h,warm);
    }
    for (const b of [0,680,1250]) {
      cottage(b+155,205,69,24,'#ae5c57','#69435c');
      cottage(b+250,205,49,21,'#c36e59','#844659');
      cottage(b+115,206,51,19,'#9b525b','#663753');
      tree(b+226,211,57,cool);
      tree(b+293,212,37,cool);
      for(let i=0;i<8;i++) pine(b+310+i*9,205,20+rand(36),'#533750','#ce6650');
      // Водонапорная башня.
      const x=b+405;
      rect('#583451',x,148,11,57);
      rect('#e77951',x+9,149,2,52);
      rect('#683952',x-6,138,23,17);
      rect('#b45950',x+11,138,5,17);
      rect('#f38e4e',x+15,138,2,17);
      rect('#573651',x-7,153,25,2);
      poly('#553650',x-8,138,x+5,131,x+19,138);
      line('#f69750',x+5,131,x+18,137);
      rect('#553650',x-2,154,1,45);
      for(let y=155;y<201;y+=4) rect('#553650',x-2,y,4);
      cottage(b+524,210,56,22,'#bb5d53','#724453');
      tree(b+579,216,49,warm);
    }
    rect('#754255',0,204,w,60);
    for(let i=0;i<440;i++) {
      const x=rand(w), y=rand(8)+202;
      oval(rand(3)?'#754255':'#5f3952',x,y,4+rand(9),2+rand(4));
    }
    rect('#e98544',0,210,w,40);
    for(let i=0;i<500;i++) rect(rand(2)?'#ffb85d':'#b95d44',rand(w),209+rand(11),5+rand(24));
    for(let x=0;x<w;x+=7) {
      if(x%510>260) continue;
      const h=10+rand(5);
      rect('#51344b',x,219-h,6,h);
      rect('#9c5356',x+5,219-h,1,h);
    }
    for(let x=0;x<w;x+=510) rect('#4c3449',x,212,257,2);
  }

  function shoulder(w) {
    const pole = '#30283d';
    for (let x=72;x<w;x+=530) {
      const y=59;
      for(const dy of [0,9,21]) {
        const shift=dy===9?10:0;
        for(let i=0;i<530;i++) {
          const sag=round((.25-(i/530-.5)**2)*(88+dy));
          rect(pole,(x+shift+i)%w,y+sag+dy);
        }
      }
      rect(pole,x,y-5,6,171);
      rect('#bd654e',x+5,y-3,1,163);
      rect(pole,x-11,y+4,30,3);
      rect(pole,x-8,y+18,24,3);
      line(pole,x+2,y+18,x-10,y+5,2);
      line(pole,x+2,y+18,x+16,y+5,2);
      rect('#704152',x-1,195,9,17);
      rect('#efad66',x-1,199,9,4);
      for (const a of [-8,1,13]) {
        rect(pole,x+a,y-1,2,7);
        rect(pole,x+a-1,y,4,2);
        rect('#d57954',x+a+2,y);
      }
    }
    for(let i=0;i<w;i+=1060) {
      const firstTreeSeed=seed;
      tree(i-5,238,161,cool);
      if(!i) {
        seed=firstTreeSeed;
        tree(w-5,238,161,cool);
      }
      tree(i+44,236,108,cool);
      tree(i+659,231,119,cool);
      tree(i+753,229,78,cool);
      pine(i+123,220,72,'#39304b','#b7594c');
      pine(i+105,221,90,'#302d48','#bd614e');
      pine(i+606,225,73,'#392b45','#b8554b');
      pine(i+896,220,111,'#302a43','#b95850');
      pine(i+983,220,77,'#372947','#8f514c');
      tree(i+932,223,56,warm);
    }
    rect('#493044',0,226,w,30);
    for(let i=0;i<1500;i++) {
      const x=rand(w), h=2+rand(9);
      line('#493044',x,227,x+rand(7)-4,227-h,2);
      if (!rand(5)) rect('#f59143',x,225-h,2,2);
    }
    rect('#372a3f',0,234,w,12);
    for(let i=0;i<300;i++) rect('#63364b',rand(w),227+rand(9),3+rand(9));
    for(let x=0;x<w;x+=105) {
      rect(ink,x,217,5,27);
      rect('#d59169',x,217,5,5);
      rect('#e26342',x,222,5,3);
    }
    for (const y of [228,235]) {
      rect('#a56862',0,y,w,4);
      rect('#ffd085',0,y,w);
      rect('#50364c',0,y+3,w,2);
    }
  }
  function asphalt(w) {
    band([[242,'#8e5353'],[245,'#e28354'],[247,'#6b4c58'],[250,'#4e4154'],
          [255,'#ffbc73'],[257,'#543f52'],[267,'#473c51'],[286,'#3b344a'],
          [305,'#353047'],[335,'#29283c'],[341,'#534256'],[344,'#362f48']]);
    for(let i=0;i<2000;i++) {
      const x=rand(w), y=247+rand(102);
      rect(y<268 ? '#976056':(rand(2)?'#493b4e':'#262638'),x,y,rand(12)+1);
    }
    for(let x=0;x<w;x+=160) {
      rect('#a67566',x,294,85,4);
      rect('#ebad78',x,294,84,3);
      for(let j=0;j<20;j++) rect('#a67566',x+rand(82),294+rand(3),rand(3));
    }
    for(let i=0;i<130;i++) {
      const x=rand(w), y=rand(11)+274;
      rect('#6b4750',x,y,4+rand(29));
    }
    rect(ink,0,355,w,5);
    for(let i=0;i<w;i++) {
      const x=rand(w), h=rand(11);
      line(ink,x,357,x+rand(19)-4,358-h,2);
    }
  }

  function windowGlass(x,y,width,height) {
    rect('#323047',x,y,width,height);
    rect('#513753',x,y,width,8);
    rect('#a0585e',x,y+8,width,5);
    rect('#d67554',x,y+13,width,2);
  }

  function driver(grandpa) {
    const hair = grandpa ? '#dad3be' : '#613641';
    const light = grandpa ? '#fff1be' : '#ce6742';
    const shirt = grandpa ? '#897654' : '#dd5939';
    const face = '#f69958';
    const shade = '#ac5742';
    rect(ink,87,18,14,19);
    rect('#38304a',88,18,10,5);
    // Водитель в профиль. Шея, куртка и руки на руле.
    poly(ink,97,37,101,28,108,25,120,31,129,30,135,27,139,32,134,40);
    rect(shade,108,24,7,9);
    poly(shirt,100,37,103,30,108,28,115,31,120,35,131,31,134,35,119,38);
    rect('#fbab50',106,30,5,2);
    rect('#763c40',108,34,8,3);
    rect(ink,103,12,16,14);
    rect(ink,107,14,14,14);
    rect(ink,108,20,16,4);
    rect(shade,106,14,13,11);
    rect(face,111,14,9,13);
    rect(face,119,21,4,2);
    rect('#ffcd82',120,21,2);
    rect(shade,107,21,4,3);
    rect(hair,102,12,9,9);
    rect(hair,105,10,12,6);
    rect(hair,101,15,4,4);
    rect(light,107,10,10);
    rect(light,117,11,2,3);
    rect('#211827',115,17,5);
    rect(cream,116,18,4,2);
    rect('#2b1624',118,18,2,2);
    rect(ink,117,24,4);
    if(grandpa) {
      rect(light,114,22,6,2);
      rect(hair,113,23,4,4);
      rect(hair,114,17,5);
      rect(light,109,16,3,4);
      rect(hair,102,20,5,4);
      rect('#695263',110,19,6);
      rect('#695263',115,20,5);
    } else {
      rect('#262537',101,13,9,5);
      rect('#302239',104,10,14,5);
      rect('#e96c37',111,11,6,2);
      rect('#272639',115,14,10,2);
      rect('#ffb75a',117,14,6);
      rect('#e08945',107,19,3,4);
      rect(cream,118,25,3);
    }
    line(ink,137,26,131,38,3);
    rect(shade,130,30,6,5);
    rect(face,131,30,5,3);
    rect('#ffd478',132,30,4);
    if(grandpa) {
      // Зелёная бутылочка как реквизит у окна.
      rect(ink,95,23,7,14);
      rect(ink,96,19,5,5);
      rect('#408674',96,25,5,10);
      rect('#9cd492',97,21,2,13);
      rect('#fb9960',97,19,3,2);
      rect(cream,96,27,4,4);
      rect(shade,93,32,8,5);
      rect(face,94,32,7,2);
    }
  }

  function golf() {
    const dark='#10373c', teal='#12625b', green='#20836e', edge='#64bc90';
    poly(ink,1,63,3,37,8,27,15,6,10,5,10,2,27,2,74,0,120,1,129,4,163,32,
       198,35,207,39,209,46,209,56,212,59,211,69,205,73,4,73,0,69);
    poly(teal,5,57,6,39,10,27,18,6,124,5,162,34,198,37,205,42,206,61,202,67,6,66);
    poly(green,8,41,17,28,22,5,122,4,133,11,156,33,186,35,204,41,201,45,56,44,8,47);
    // Силуэт короткой задней двери и блики на стёклах.
    poly(ink,17,35,27,8,49,6,119,6,128,9,157,34,149,38,15,38);
    poly('#554463',19,33,30,11,73,10,70,34,18,36);
    poly('#8d5367',22,27,30,11,72,10,67,17);
    poly('#d58061',48,11,59,11,36,29,30,30);
    poly('#794c64',64,10,70,10,48,30,41,30);
    poly('#322d49',26,28,38,23,51,24,53,31,68,31,67,34,24,36);
    poly('#76516a',78,34,81,10,118,9,126,11,150,33,143,36);
    windowGlass(82,11,39,23);
    poly('#ffb563',125,14,148,34,144,34,124,20);
    driver(false);
    poly('#4c405b',78,34,81,10,100,10,91,16,82,32);
    poly('#8e5667',130,17,147,32,142,32);
    line('#df8954',5,36,16,9);
    line(black,8,33,17,6,2);
    line('#6a9580',15,34,25,8);
    rect(black,5,3,24,4);
    rect('#187669',6,2,22,3);
    rect('#79c093',6,2,23);
    rect('#f25533',8,5,10,2);
    rect('#fca34d',9,5,5);
    line(edge,23,5,67,2);
    line('#f4ba6b',67,2,122,3);
    line(cream,124,4,132,9);
    line('#fbab54',132,9,161,33);
    line('#808773',126,6,155,32);
    line('#f5b865',163,34,198,37);
    line(cream,163,34,181,35);
    rect(edge,23,38,114);
    rect('#61976f',15,39,46);
    rect('#b9b779',120,38,74);
    rect('#276654',59,40,82,2);
    rect('#358e71',56,43,86,3);
    rect('#145954',57,47,85,5);
    rect('#1a7561',61,54,78,8);
    rect('#14564e',54,61,100,6);
    rect(dark,12,64,181,5);
    rect('#0f2c34',6,52,198,4);
    rect('#485b59',9,52,194);
    rect(black,6,54,194);
    rect('#33574e',64,65,84,2);
    rect('#39746b',66,68,77);
    line(dark,74,38,72,62);
    line(dark,143,38,139,64);
    line(dark,72,62,139,64);
    rect(black,78,42,13,4);
    rect('#737176',80,42,9);
    rect(dark,79,46,11);
    rect(dark,25,41,10,7);
    rect(teal,26,42,8,5);
    // В заднем окне угадывается пассажир.
    oval(ink,49,25,13,11);
    oval('#b5815b',49,25,11,10);
    oval('#e3ab6b',49,23,10,7);
    rect('#ffce80',45,15,9);
    for(const x of [36,57]) {
      rect(ink,x,16,6,8);
      rect('#4e313b',x+1,17,4,6);
      rect('#6e4743',x+1,17,3,2);
    }
    for(const x of [44,54]) {
      oval('#724641',x,24,5,4);
      oval(black,x,24,3,3);
      rect('#fffae5',x-1,22,2,2);
      rect('#b29080',x+1,25);
      rect('#9e6347',x-1,18,4);
    }
    oval('#4d3036',49,29,7,5);
    rect(black,46,26,7,3);
    rect('#956966',47,26,4);
    rect(black,48,28,3,3);
    rect(black,45,31,9);
    rect('#ff8267',48,32,3,3);
    rect('#dc4532',42,35,15,2);
    for(const x of [36,56]) {
      rect(ink,x,32,8,5);
      rect('#f3b679',x+1,33,6,4);
      rect('#b77553',x+2,35,1,2);
      rect('#b77553',x+5,35,1,2);
    }
    // Чёрный молдинг, габариты, зеркало и тёмные бамперы.
    rect('#326856',110,43,13,1);
    rect('#3d7963',110,44,9,1);
    rect('#3f8265',128,44,4);
    rect('#317664',72,58,21);
    rect('#855844',63,62,6);
    rect('#be7650',66,61,2);
    rect('#73604c',128,59,3);
    rect('#f08e48',131,59,3);
    rect('#94755e',84,66,8);
    rect(black,135,30,12,8);
    rect('#25444b',136,31,9,4);
    rect('#93b17e',136,31,7);
    rect(black,143,36,7,4);
    rect('#c76341',150,43,5,3);
    rect(gold,151,43,4);
    rect(black,4,41,12,12);
    rect('#ba2540',5,42,10,10);
    rect('#ff6b3f',5,42,10,4);
    rect('#ffdd81',5,43,8,2);
    rect('#f04435',6,48,8,3);
    rect(black,192,40,16,11);
    rect('#d6854c',193,41,13,8);
    rect('#fff3bc',198,41,8,7);
    rect('#fffde4',203,41,3,6);
    rect('#ffd35d',193,42,4,5);
    for(const [x,w] of [[1,21],[188,23]]) {
      rect(black,x,56,w,12);
      rect(steel,x+1,57,w-2,3);
      rect('#24223a',x+1,60,w-2,6);
      rect('#636276',x+3,57,w-6);
    }
    rect('#cc593b',197,61,12,4);
    rect(cream,201,61,7,2);
    rect('#a33c44',3,62,11,3);
    rect(steel,4,72,11,3);
    rect(black,5,74,8,2);
    arches('#154843','#398465');
  }

  function lada() {
    const red='#aa363a', plum='#76273a', maroon='#50243c', light='#e05838';
    poly(ink,1,67,3,39,6,36,36,33,58,5,63,3,124,3,131,5,155,33,
         199,34,207,36,209,53,212,56,212,64,207,65,204,73,9,73,4,68);
    poly('#e5a56c',34,38,60,6,126,5,133,10,154,35,150,40);
    poly(ink,45,35,65,9,125,8,149,35,144,39,44,39);
    poly('#8b5260',49,34,66,12,89,12,86,35);
    poly('#4b3953',50,34,65,13,77,13,57,33);
    poly('#30293e',49,34,55,26,78,29,83,36);
    line('#f59e5c',61,22,70,12,2);
    poly('#8e5061',92,35,94,11,125,11,145,35);
    driver(true);
    poly('#c47762',125,11,141,29,139,30);
    line('#8d4a53',36,34,58,7,2);
    line(cream,58,5,127,5);
    line('#ffad56',129,6,154,34,2);
    line('#fff0ad',130,6,153,31);
    rect('#bc795d',54,7,79,2);
    poly(red,5,39,34,35,151,36,205,38,206,62,201,69,12,69,4,62);
    rect('#c24437',6,40,195,9);
    rect(light,8,40,187,4);
    rect(plum,7,51,197,14);
    rect(maroon,9,61,192,8);
    rect('#a95244',61,62,88,2);
    line('#ffb164',5,38,35,35);
    line(cream,155,35,202,36);
    rect('#f2a76e',7,37,198,2);
    rect('#ffdc96',39,37,109);
    rect('#6e2b3c',10,39,193);
    rect(maroon,7,48,192,4);
    rect('#b78669',7,49,191);
    rect('#c28565',61,67,88,2);
    for(const x of [51,89,143]) line('#5b2036',x,39,x-2,66);
    for(const x of [55,95]) {
      rect(maroon,x,42,10,4);
      rect('#fff1aa',x,42,10);
      rect('#9a7766',x+1,43,9);
    }
    rect(ink,134,30,9,7);
    rect('#996e64',135,31,6,4);
    rect(cream,135,31,5);
    rect('#ff8937',153,42,6,3);
    rect('#ffdd7d',154,42,5);
    rect(black,3,40,12,14);
    rect('#e04a33',4,41,10,11);
    rect('#f79039',5,42,8,4);
    rect('#ffce74',4,42,7,2);
    rect('#ff4034',4,47,7,4);
    rect(ink,193,39,15,15);
    rect('#f28b45',194,40,12,11);
    rect('#ffce68',195,41,11,9);
    rect(cream,200,40,6,10);
    rect('#fffbe5',203,41,4,8);
    for(const [x,w] of [[0,21],[189,23]]) {
      rect(ink,x,55,w,10);
      rect('#867273',x+1,56,w-2,6);
      rect('#fbbd7d',x+1,56,w-2,2);
      rect('#574558',x+2,61,w-4,2);
      rect(black,x+5,54,5,11);
      rect('#525269',x+6,55,3,2);
    }
    rect('#743c44',118,58,14,2);
    rect('#903b38',124,59,4,2);
    rect('#cf734a',122,58,7);
    rect('#b47955',65,61,6);
    rect('#71374a',68,58,7,3);
    rect('#b47955',126,64,7);
    rect('#b14239',97,57,18);
    rect('#a44737',82,54,5);
    rect(ink,3,72,10,4);
    rect(steel,4,72,10,2);
    arches('#732339','#dd5d42');
  }

  function arches(border, highlight) {
    for(const x of [42,166]) {
      oval(border,x,67,22,20);
      oval(black,x,67,20,18);
      line(highlight,x-17,53,x-11,49);
      rect(highlight,x-9,47,16);
      line(highlight,x+10,49,x+17,53);
      rect('#302133',x-24,67,4,8);
    }
    // Прямой нижний край кузова над асфальтом.
    c.clearRect(0,76,212,10);
  }

  function wheel(frame, old) {
    oval(black,17,17,16);
    oval('#302938',17,17,14);
    oval(ink,17,18,14);
    oval('#6f6065',17,17,11);
    oval('#bb9280',17,16,10);
    oval('#3b3951',17,17,9);
    if(old) {
      oval('#776470',17,17,8);
      oval('#dec293',17,15,7,5);
      oval('#635566',17,20,7,4);
      rect('#ffd893',13,17,9);
    }
    for(let i=0;i<6;i++) {
      const a=i*PI/3+frame*PI/36;
      const x=cos(a), y=sin(a);
      if(old) {
        rect('#4a3848',16+9*x,16+9*y,3,2);
      } else {
        line('#aaa09a',16+3*x,16+3*y,16+8*x,16+8*y,3);
        rect('#e5cb9a',16+7*x,16+7*y,2,2);
      }
    }
    if(!old) {
      oval('#8d8580',17,17,5);
      oval('#424356',17,17,3);
      rect('#dbbf87',16,16,3,2);
    }
    rect('#fff6c1',14,6,7);
  }

  function garageLabel(x,y,size) {
    const letters = [[31,16,16,16,16,16,16],[14,17,17,31,17,17,17],
      [30,17,17,30,16,16,16],[14,17,17,31,17,17,17],[21,21,21,14,21,21,21]];
    letters.forEach((rows,i)=>rows.forEach((mask,row)=>{
      for(let j=0;j<5;j++) {
        if(mask & (16>>j)) rect(cream,x+i*(6*size+1)+j*size,y+row*size,size,size);
      }
    }));
  }
  function signpost(x) {
    for (const dx of [18,82]) {
      rect(ink,x+dx,155,7,90);
      rect('#e8a474',x+dx+4,155,2,90);
    }
    rect(ink,x,128,108,36);
    rect(cream,x+2,130,104,32);
    rect('#20565b',x+4,132,100,28);
    garageLabel(x+9,139,2);
    rect(cream,x+77,144,14,5);
    poly(cream,x+90,136,x+101,146,x+90,157);
  }
  function bump(s) {
    if(s.event?.type==='bump') {
      rect(ink,603,183,6,63);
      rect(cream,604,183,2,58);
      poly(ink,574,199,606,143,638,199);
      poly('#ea4039',577,197,606,147,635,197);
      poly(cream,584,192,606,156,628,192);
      poly(ink,590,189,599,184,604,177,608,177,614,184,623,189);
    }
    if(s.event?.type==='bump' || s.bumpTime>0) {
      const x=round(golfX+167+(s.bumpTime>0?(s.bumpTime-.45)*423:s.event.remaining*212));
      poly(ink,x-25,284,x-11,277,x+9,277,x+25,284);
      for(let i=-1;i<=1;i++) line(gold,x+i*11-4,282,x+i*11,278,2);
    }
  }
  function garage() {
    // At the finish line the garage travels with the shoulder, behind both cars.
    const wall='#9e4b46', trim='#ffd280', dark='#302739';
    rect(dark,15,62,254,134);
    rect(wall,20,68,244,127);
    for(let i=0;i<16;i++) {
      const y=70+i*8;
      rect('#863b45',20,y,244);
      for(let x=22+(i%2*10);x<262;x+=24) {
        rect('#653340',x,y,1,8);
        if((x+y)%3===0) rect('#c86849',x+2,y+2,16,2);
      }
    }
    poly(dark,0,66,143,6,284,66,284,75,0,75);
    poly('#61354b',12,66,143,14,273,66);
    poly('#c1664a',25,66,143,18,262,66);
    line(trim,3,61,143,4,3);
    line(cream,143,4,282,61,3);
    rect('#e38449',0,62,284,4);
    rect('#38344b',42,82,196,114);
    rect(dark,48,88,184,108);
    rect('#534960',52,93,176,103);
    for(let y=93;y<172;y+=9) {
      rect(ink,52,y,176,2);
      rect('#736176',52,y+2,176,1);
    }
    rect('#25263b',52,171,176,24);
    rect('#e5b774',121,87,38,5);
    rect(cream,123,88,34,2);
    for(const x of [36,238]) {
      rect(ink,x,84,8,112);
      for(let y=105;y<185;y+=15) poly('#ecad54',x,y,x+8,y-5,x+8,y+1,x,y+6);
    }
    rect(dark,86,33,111,39);
    rect('#d48956',88,35,107,35);
    rect(dark,90,37,103,31);
    // Пиксельная вывеска «Гараж» на фасаде.
    garageLabel(97,42,3);
    for(const x of [17,199]) {
      rect(ink,x,39,68,34);
      for(let i=0;i<8;i++) for(let j=0;j<4;j++) {
        if((i+j)%2===0) rect(cream,x+2+8*i,40+j*8,8,8);
      }
      rect(dark,x+31,73,4,27);
    }
  }

  function build() {
    seed=3971;
    const layers=[[1280,hills,.19],[1920,village,.78],[2120,shoulder,2.1],[1280,asphalt,6]]
      .map(([w,paint,rate])=>({image:sprite(w,360,paint),rate}));
    return {
      sky:sprite(640,360,sky), layers, garage:sprite(286,196,garage),
      cars:[golf,lada].map(paint=>sprite(212,84,paint)),
      wheels:[false,true].map(old=>Array.from({length:12},(_,i)=>sprite(35,35,()=>wheel(i,old))))
    };
  }

  function lids(x,y,hood,trunk) {
    if(hood>0) {
      const a=hood*1.14, X=x+161+round(48*cos(a)), Y=y+34-round(48*sin(a));
      rect(ink,x+162,y+34,38,6);
      rect('#5b4856',x+170,y+35,15,2);
      line(black,x+159,y+33,X,Y,5);
      line('#207669',x+159,y+33,X,Y,3);
      line('#ffc965',x+159,y+33,X,Y);
    }
    if(trunk>0) {
      const a=.27+trunk*1.73, X=x+15-round(37*sin(a)), Y=y+3+round(37*cos(a));
      line(black,x+15,y+3,x+4,y+35,5);
      line('#594052',x+17,y+5,x+7,y+35);
      line(black,x+14,y+3,X,Y,6);
      line('#1f806a',x+14,y+3,X,Y,3);
      line('#ffc965',x+14,y+3,X,Y);
      rect('#ec5633',X,Y,5,4);
    }
  }

  function effects(x,y,s,t,old,reduced) {
    const fault = old ? null : s.fault?.type;
    const broken = fault==='wires' && (reduced || Math.floor(t*4)%2===0);
    const menu=s.phase==='menu';
    const speed = menu ? 90 : s.phase!=='driving' ? 0 : old ? s.rivalSpeed : s.speed;
    const clock=reduced || menu ? 0 : t;
    const Y=y+45;
    c.save();
    const alpha=c.globalAlpha;
    if(broken) {
      rect('#4a4052',x+194,Y-4,13,10);
      rect('#cc6241',x+203,Y-2,3,3);
      rect('#81384b',x+5,Y-3,8,8);
    } else {
      c.globalAlpha=alpha*.16;
      poly('#ffb95a',x+207,Y-4,x+301,Y-5,x+304,Y+40,x+207,Y+5);
      poly('#ffce72',x+207,Y-2,x+278,Y+4,x+278,Y+23,x+207,Y+3);
      oval('#ffb146',x+205,Y,18,10);
      oval('#ff6140',x+6,Y+1,19,11);
      c.globalAlpha=alpha*.44;
      rect(gold,x+203,Y-1,24,2);
      rect('#fd6346',x-11,Y,18,2);
      c.globalAlpha=alpha;
      rect('#fffbdd',x+201,Y-3,6,6);
      rect(cream,x+204,Y-1,10,2);
      rect('#ffca69',x+4,Y-2,5,2);
    }
    if(speed>20) {
      // Сухая пыль под колёсами. При сниженной анимации оставляем только тень.
      if(!reduced) for(let j=0;j<9;j++) {
        const f=(clock*1.6+j/9)%1;
        const u=x+26-f*speed*.79;
        const v=280-(7+j%5*4)*f;
        c.globalAlpha=alpha*(1-f)*.38;
        oval('#b97958',u,v,3+round(9*f),2+round(4*f));
        rect('#ffe398',u-9,v+3,j%3+1);
        rect('#ffe398',u+5,v-2,j%2+1);
      }
      c.globalAlpha=alpha*.44;
      for(let i=0;i<6;i++) {
        const z=round((clock*95+i*19)%54);
        rect(i<3?'#ffc677':'#ffa252',x-z-8,Y-24+i*6,7+z%15);
      }
    }
    if(fault==='heat' || (s.repairFx>0 && s.lastFix==='heat' && !old)) {
      for(let j=0;j<12;j++) {
        const f=(clock*.69+j/12)%1, size=3+round(9*f);
        const u=x+181-16*f-min(75,s.speed*.67)*f*f+sin(28*f)*5;
        const v=y+33-69*f+4*sin(13*f);
        c.globalAlpha=alpha*(1-f)*.83*(fault?1:s.repairFx);
        oval('#d0c4ae',u,v,size);
        oval('#ffebc5',u+2,v-2,size-2);
      }
    }
    c.restore();
  }

  function car(x,old,s,t,reduced) {
    const moving=s.phase==='driving' && (s.speed>1 || old);
    let dy=moving && !reduced ? round(.6*sin(12*t+old*3)) : 0;
    if(!old && !reduced && s.phase==='driving') {
      if(s.fault?.type==='bolts') dy+=round(1.7*sin(t*35));
      if(s.bumpTime>0) dy-=round(6*sin(PI*s.bumpTime/.45));
    }
    oval('#302335',x+102,282,115,6);
    oval('#1d1b2b',x+104,280,103,4);
    c.drawImage(art.cars[old],x,198+dy);
    if(!old) lids(x,198+dy,s.openHood,s.openTrunk);
    const distance = old ? s.rivalDistance : s.distance;
    const frame=floor((distance||0)*4)%12;
    const wheelFrame=art.wheels[old][(frame+12)%12];
    for(const dx of [42,166]) c.drawImage(wheelFrame,x+dx-17,248);
    effects(x,198+dy,s,t,old,reduced);
  }

  function drawHook(x,y) {
    // Контрастная мультяшная петля.
    for(const [w,col] of [[8,ink],[5,'#ffb341'],[2,'#fff5b0']]) {
      const d=round(w/2);
      const points=[[x-17,y-13],[x-10,y+5],[x-4,y+8],[x+2,y+8],[x+8,y+1],[x+8,y-8]];
      for(let i=1;i<points.length;i++){
        const [u,v]=points[i-1],[a,b]=points[i];
        line(col,u-d,v-d,a-d,b-d,w);
      }
    }
    poly(ink,x,y-10,x+12,y-17,x+13,y-5);
    poly('#ffcc57',x+4,y-10,x+10,y-14,x+11,y-7);
    oval(ink,x-17,y-13,6);
    oval('#ff7047',x-17,y-13,4);
    oval(ink,x-17,y-13,2);
  }

  function hook(left,s,t,reduced) {
    const caught=s.hook==='pending'||s.phase==='lost';
    const escape=s.hook==='grace' && s.throwTime>0;
    const time=s.throwTime>0 ? 1-s.throwTime/.55 : 0;
    const rebound=escape ? max(0,(time-.57)/.43) : 0;
    const x0=left+199, y0=239;
    const progress=caught||escape ? 1 : min(1,max(0,(35-s.gap)/23));
    const x=round(x0+17+(golfX-x0-11)*progress-rebound*50);
    const y=round(223-39*sin(PI*progress)-rebound*51);
    if (caught||escape||s.hook==='warning') {
      const u=x-17,v=y-13;
      for (let i=0;i<36;i++) {
        const f=i/35;
        const px=x0+(u-x0)*f, py=y0+(v-y0)*f-17*sin(PI*f);
        rect(ink,px-2,py-2,5,5);
        rect(i%4<2?'#d14841':'#ffb74c',px-1,py-1,3,3);
      }
      drawHook(x,y);
      const flash = !reduced && sin(t*12)>0;
      if(caught) for(let i=0;i<4;i++) {
        const a=i*.76-2.2;
        line(flash?'#ffeb86':'#ff8b38',x+cos(a)*17,y+sin(a)*17,x+cos(a)*24,y+sin(a)*24,2);
      }
    }
    if(s.throwTime>0) {
      const f=min(1,time/.57);
      if(f<1||!s.throwHit) {
        const px=golfX+48-42*f-(time>.57?time*10:0);
        const py=222-32*sin(PI*f)+(time>.57?(time-.57)*126:0);
        rect(ink,px-5,py-8,11,19);
        rect(ink,px-3,py-14,7,9);
        rect('#54c999',px-3,py-7,7,16);
        rect('#95edb4',px-1,py-12,3,8);
        rect('#ffb036',px-2,py-13,5,3);
        rect(cream,px-3,py-4,7,7);
        rect('#fffceb',px-2,py-7,2,14);
      } else {
        for(let i=0;i<8;i++) {
          const a=PI*i/4, len=8+rebound*20;
          line(i%2?gold:cream,golfX+6+cos(a)*len,222+sin(a)*len,golfX+6+cos(a)*(len+7),222+sin(a)*(len+7),2);
        }
      }
    }
  }

  function draw(ctx,s,t,reduced) {
    c=ctx;
    c.save();
    c.imageSmoothingEnabled=false;
    art ||= build();
    c.drawImage(art.sky,0,0);
    for(const {image,rate} of art.layers) {
      const dx=round(s.distance*rate)%image.width;
      c.drawImage(image,-dx,0);
      if(dx+640>image.width) c.drawImage(image,image.width-dx,0);
    }
    if(s.remaining<525 && s.remaining>160) signpost(round(270+(s.remaining-350)*2.1));
    if(s.remaining<170) c.drawImage(art.garage,round(323+s.remaining*2.1),54);
    bump(s);
    const left=s.phase==='menu'?92:round(144-min(130,max(0,s.gap)));
    car(left,1,s,t,reduced);
    car(golfX,0,s,t,reduced);
    hook(left,s,t,reduced);
    c.restore();
  }

  function mini(ctx,which,x,y) {
    ctx.drawImage(art.cars[which],x,y,42,17);
    for (const dx of [5,30]) ctx.drawImage(art.wheels[which][0],x+dx,y+10,7,7);
  }
  return {draw, golfX, mini};
})();
