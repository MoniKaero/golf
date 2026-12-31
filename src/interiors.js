'use strict';
// Hand-drawn pixel layers. All coordinates, including pan and hit areas, use the
// 640 × 360 grid. Only the windshield, instruments and actors change each frame.
window.Interiors = (() => {
  const {round, floor, sin, cos, abs, PI} = Math;
  const ink='#151c2a', dark='#222c38', slate='#35444f', steel='#566669', glint='#91a096',
    warm='#ffce86', cream='#fff1bc', amber='#ffab48', mint='#80e1ae', red='#ff624a', blue='#5dcfe3';
  const colors = [red, blue, '#ffd547'], zoneNames=['Скорость','Бензин','Температура'];
  let c;
  const layers = new Map();
  function layer(key,w,h,paint) {
    if (!layers.has(key)) {
      const canvas = document.createElement('canvas'), old = c;
      canvas.width=w; canvas.height=h; c=canvas.getContext('2d'); c.imageSmoothingEnabled=false;
      paint(); layers.set(key,canvas); c=old;
    }
    return layers.get(key);
  }
  function r(x,y,w,h,k) {c.fillStyle=k;c.fillRect(round(x),round(y),round(w),round(h));}
  function line(x,y,u,v,k,w=1) {
    const n=Math.max(1,abs(round(u)-round(x)),abs(round(v)-round(y)));
    for(let i=0;i<=n;i++)r(x+(u-x)*i/n,y+(v-y)*i/n,w,w,k);
  }
  function path(k,pts,w=1) {
    for(let i=2;i<pts.length;i+=2)line(pts[i-2],pts[i-1],pts[i],pts[i+1],k,w);
  }
  function poly(k,pts) {
    const ys=pts.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<Math.max(...ys);y++){
      const cross=[];
      for(let j=pts.length-2,i=0;i<pts.length;j=i,i+=2){
        const y0=pts[j+1],y1=pts[i+1];
        if((y0>y)===(y1>y))continue;
        cross.push(round(pts[j]+(y-y0)*(pts[i]-pts[j])/(y1-y0)));
      }
      cross.sort((a,b)=>a-b);
      for(let j=0;j+1<cross.length;j+=2)r(cross[j],y,cross[j+1]-cross[j],1,k);
    }
  }
  function oval(x,y,a,b,k) {
    for(let i=-b;i<=b;i++){
      const d=round(a*Math.sqrt(1-i*i/(b+.35)**2));
      r(x-d,y+i,d*2+1,1,k);
    }
  }
  function bevel(x,y,w,h,k,d=3) {
    r(x+d,y,w-2*d,h,k); r(x,y+d,w,h-2*d,k);
    for(let i=1;i<d;i++){r(x+i,y+d-i,w-2*i,1,k);r(x+i,y+h-1-d+i,w-2*i,1,k);}
  }
  function corner(x,y,w,h,k){
    for(const i of [0,1]) for(const j of [0,1]) {
      r(x+i*(w-8),y+j*(h-2),8,2,k); r(x+i*(w-2),y+j*(h-8),2,8,k);
    }
  }
  function chevron(x,y,k){
    poly(ink,[x-9,y-7,x+10,y-7,x+10,y-3,x+1,y+6,x-1,y+6,x-9,y-3]);
    poly(k,[x-7,y-5,x+8,y-5,x+8,y-3,x,y+4,x-7,y-3]);
  }
  function draw(ctx,s,t,reduced,images,zones,pointer={}) {
    c=ctx; c.save(); c.imageSmoothingEnabled=false;
    const front=s.view==='cabin', pan=front?round(100*(1+(s.pan||0))):0;
    const yoff=!reduced && s.speed>0 ? round(.59*sin(t*3.1)) : 0;
    c.translate(-pan,yoff);
    const ui={s,t,reduced,pointer,pan,hover(id,x,y,w,h,label,mark=false){
      const hovered=pointer.x>=x-pan && pointer.x<x-pan+w && pointer.y>=y+yoff && pointer.y<y+yoff+h;
      zones.push({id,x:x-pan,y:y+yoff,w,h,label});
      if(mark || hovered || s.selected===id){
        const tone = hovered || s.selected===id ? cream : amber;
        corner(x,y,w,h,tone);
        if(mark)chevron(x+round(w/2),y-6+(reduced?0:round(sin(t*6)*2)),tone);
      }
      return hovered;
    }};
    landscape(ui,front);
    if(front) cabin(ui); else backseat(ui);
    c.restore();
  }

  // Background seen through all the windows. The vanishing point stays in
  // world coordinates, so a glance across the cabin also moves the road.
  function outside(w,front) {
    r(0,0,w,198,'#805e85');
    for(const [y,k] of [[73,'#ad6687'],[79,'#d47b80'],[87,'#f28a72'],[96,'#ffa362'],[104,'#ffc272'],[111,'#ffd583']])
      r(0,y,w,195-y,k);
    const sx=front?449:432;
    oval(sx,105,28,28,'#ffb15e'); oval(sx,105,23,23,'#ffcc6d'); oval(sx,105,17,17,'#fff6b0');
    for(const i of [93,160,509,599,755]){
      for(let j=0;j<20;j++){
        const h=round(8*abs(sin(j*.16))+sin(2*j));
        r(i+j*3,90-h,4,h+1,'#b26278');r(i+j*3,90,4,2,'#ee846c');
      }
    }
    for(let i=0;i<32;i++){
      const x=(i*127)%w,y=73+(i*67)%37;
      r(x,y,11+(i*7)%41,1,i%3?'#ffc487':'#fa9877');
      if(i%3===0)r(x+8,y-2,12,2,'#fa9877');
    }
    for(let i=0;i<w;i++){
      const h=10+round(3*sin(i*.035)+2*sin(i*.086));
      r(i,122-h,1,h,'#ca8072');
      const f=4+round(2*cos(i*.036)+1.4*sin(i*.22)+sin(i*1.12));
      r(i,122-f,1,f,'#895d69');
    }
    for(let n=0;n<28;n++){
      const x=(n*89)%w;
      if(abs(x-364)<25)continue;
      r(x,115,7+n%7,5,'#805062');
      r(x+4,116,2,2,warm);
      poly('#905663',[x-2,115,x+3,111,x+8,111,x+10+n%7,115]);
    }
    r(0,120,w,80,'#b76548');
    r(0,126,w,4,'#e2954d');
    r(0,130,w,60,'#8e4d44');
    r(0,134,w,12,'#cb7342');
    for(let i=0;i<165;i++){
      const n=(i*59)%w;
      r(n,121+(i*31)%23,2+i%13,1,i%3?'#eda957':'#703b4b');
    }
    if(front){
      poly('#594d5a',[358,120,372,120,628,194,100,194]);
      for(const i of [-1,1]){
        poly('#ecad74',[364+10*i,121,364+12*i,121,364+241*i,194,364+220*i,194]);
        poly('#6a5660',[364+6*i,121,364+10*i,121,364+204*i,194,364+141*i,194]);
      }
    }
  }
  function pine(x,y,d){
    const h=round(4+66*d),w=round(h*.21);
    r(x,y-h,Math.max(1,round(h*.045)),h,'#412f46');
    for(let j=0;j<3;j++){
      const base=round(y-h*(.58-j*.22)),ww=round(w*(.58+j*.24));
      poly(j===0?'#75506a':'#47354f',[x-ww,base,x,base-round(.44*h),x+ww,base]);
      poly('#b35654',[x+ww,base,x,base-round(.44*h),x+round(ww*.4),base-3]);
    }
  }
  function landscape({s,reduced},front) {
    const w=front?840:640, d=s.distance||0;
    r(0,-2,w,365,ink);
    c.save();
    if(front)c.translate(0,-11);
    c.drawImage(layer('sky'+w,w,200,()=>outside(w,front)),0,-1);
    // Road markings and the approaching trees use a shared distance phase.
    if(front){
      for(const dir of [-1,1]){
        for(let i=0;i<12;i++){
          const phase=(i+d/14)%12/12;
          const z=phase*phase, k=round(364+dir*(18+407*z));
          pine(k,121+round(30*z),z);
          if(i%3===0){
            const u=round(364+dir*(16+306*z));
            r(u,116-12*z,1+3*z,7+52*z,'#674958');
            r(u-2-3*z,117-12*z,6+10*z,1+z,'#754855');
          }
        }
      }
      for(let i=0;i<7;i++){
        const f=((i+d/10)%7)/7;
        r(364-3*f*f,121+39*f*f*f,1+f*f*4,1+9*f*f,cream);
      }
    }
    // Side windows carry a separate, faster parallax layer.
    for(let i=0;i<14;i++){
      const x=round(((i*97+d*8)%920))-30;
      if(!front||x<150||x>677) pine(x,145+i%7,.37+(i%3)*.26);
    }
    if(!front){
      r(0,149,640,2,'#704f46');r(0,151,640,3,warm);
      for(let i=0;i<5;i++)r(((i*160+d*11)%800)-100,147,8,36,'#795052');
    }
    c.restore();
  }

  // The headrests and door trim share a stitched edge, with the rim light
  // always arriving from the same window as the sunlight on Tyson's coat.
  function piping(points,highlight,shade) {
    path(shade,points,3);
    path(highlight,points.map((a,i)=>i%2?a-1:a),1);
  }
  function fabric(x,y,w,h) {
    for(let j=0;j<h;j+=4){
      for(let i=0;i<w;i+=8){
        const tx=x+i+(j%8?4:0), ty=y+j;
        r(tx,ty,3,1,'#44515a');
        r(tx+2,ty+1,3,1,'#35424c');
        if(!(i%24))r(tx+1,ty+2,2,1,'#5d6161');
      }
    }
  }
  function rearTrim(){
    // Roof sill, rear window, surrounding frame and defroster.
    r(0,0,640,71,ink);
    bevel(0,31,640,33,dark,12);
    r(0,62,640,3,slate);
    r(0,71,640,3,'#765358');
    r(0,74,640,2,'#f8a363');
    for(let y=89;y<140;y+=11)r(132,y,376,1,'#8b524545');
    poly('#faefe429',[369,76,389,76,320,131,300,131]);
    poly('#faefe42e',[398,76,404,76,335,131,329,131]);
    r(64,138,512,146,dark);r(108,136,424,3,'#ba8060');r(125,134,390,2,warm);
    // Seat in the centre and inset woven fabric.
    bevel(177,143,286,136,ink,18);bevel(182,146,276,127,slate,17);
    r(214,157,212,100,'#3b4853');fabric(214,157,208,88);
    for(let side=0;side<2;side++){
      c.save();
      if(side){c.translate(639,0);c.scale(-1,1);}
      poly(ink,[68,71,166,71,113,141,96,185,0,183,0,166,86,156,111,113]);
      poly(slate,[77,73,155,73,110,139,92,175,0,176,0,169,88,157,121,111]);
      poly('#716563',[107,73,154,73,141,83,115,126,105,144,90,160,109,119,128,86]);
      path('#bc805d',[151,74,113,139,106,144],2);
      poly(ink,[0,175,90,171,153,154,187,269,0,301]);
      poly(dark,[0,182,89,177,128,168,155,254,0,292]);
      poly(slate,[0,186,95,181,96,210,0,233]);
      piping([0,179,93,174,113,168],'#916b57',ink);
      bevel(3,189,63,18,ink,5);bevel(9,192,50,12,dark,3);
      r(15,193,35,3,glint);r(17,196,29,3,steel);
      r(19,192,19,1,warm);
      path(steel,[0,228,55,218,87,218],3);path(ink,[0,233,54,222,87,222],2);
      // Surround cushion.
      poly(ink,[56,250,83,161,96,146,111,141,203,141,221,149,234,170,253,250]);
      poly(slate,[65,248,89,163,99,150,117,145,200,145,218,154,233,194,244,251]);
      poly('#42525b',[71,227,94,164,103,156,188,153,193,221]);
      fabric(112,164,72,56);
      poly(dark,[176,153,197,146,218,159,243,235,185,235]);
      path('#806558',[87,160,98,148,111,143,201,143,218,151],3);
      path('#e8a269',[91,151,111,142,201,142,218,150],2);
      piping([98,223,119,166,134,157,164,159,181,170,198,228],steel,dark);
      // Posts and rear headrest.
      for(let q=0;q<2;q++){r(125+q*50,130,8,19,ink);r(127+q*50,131,3,13,glint);}
      bevel(100,96,113,43,ink,10);bevel(104,96,105,38,dark,9);
      bevel(105,97,102,31,slate,9);bevel(108,98,97,19,'#505962',7);
      r(112,97,88,2,'#e5a56c');r(119,96,77,1,warm);
      r(109,102,4,12,steel);
      piping([119,129,130,130,194,130,202,123,202,109],steel,dark);
      for(let i=0;i<8;i++)r(128+i*8,126,4,1,steel);
      // Webbing, latch and its housing.
      bevel(75,115,23,26,dark,5);bevel(78,116,17,18,steel);
      bevel(80,119,13,11,ink);
      path(ink,[84,123,135,194,147,226],14);
      path('#44454c',[87,123,137,194,149,226],9);
      path('#73645a',[89,124,139,194,151,226],2);
      poly(steel,[123,185,142,177,149,189,132,198]);
      line(127,187,142,181,glint,2);
      c.restore();
    }
    // Seat cushion and shaded front edges.
    poly(ink,[72,215,565,215,650,282,666,367,0,367,-5,266]);
    poly('#35424d',[86,221,557,221,633,270,627,310,47,310,27,269]);
    fabric(82,230,475,74);
    for(let k=0;k<2;k++){
      c.save();if(k){c.translate(639,0);c.scale(-1,1);}
      poly(slate,[34,266,82,223,124,223,89,283,94,308,64,319]);
      piping([93,288,92,270,122,224],steel,dark);
      // Front seat side and its map pocket.
      poly(ink,[-3,210,24,217,46,242,80,330,75,361,-3,361]);
      poly(dark,[-3,213,22,222,42,244,74,334,69,361,-3,361]);
      path('#865f4e',[0,213,20,220,43,244,64,300],2);
      path(steel,[0,223,12,227,28,246,41,284],2);
      poly(slate,[0,251,26,259,43,312,-2,298]);
      line(0,249,28,258,ink,4);line(0,253,28,262,steel,2);
      // Latch poking out of cushion.
      bevel(203,213,24,21,ink);bevel(206,216,18,10,'#9b4134');r(210,217,10,3,red);
      c.restore();
    }
    // Light and cast shadow on the cushion.
    poly('#ffc77d24',[58,245,101,224,234,224,154,259,93,263]);
    oval(320,262,139,26,ink);

    oval(157,256,47,11,ink);
  }

  // Inline pixel digits keep the instrument faces crisp even at 1×.
  const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717'];
  function number(n,x,y,k,scale=1){
    const text=String(n);
    let at=round(x-(text.length*4-1)*scale/2);
    for(const ch of text){
      if(ch==='.')r(at,y+4*scale,scale,scale,k);
      else for(let j=0;j<5;j++)for(let i=0;i<3;i++)
        if(+digits[ch][j]&(4>>i))r(at+i*scale,y+j*scale,scale,scale,k);
      at+=scale*4;
    }
  }

  function vent(x,y,w,h){
    bevel(x,y,w,h,steel);bevel(x,y+1,w,h,ink);
    for(let i=3;i<h-4;i+=5){
      r(x+4,y+i,w-8,3,dark);
      r(x+5,y+i,w-10,1,steel);
    }
    const u=x+round(w/2);
    r(u,y+4,2,h-8,slate);
    bevel(u-8,y+round(h/2)-3,17,7,ink,1);
    r(u-7,y+round(h/2)-2,15,4,steel);r(u-5,y+round(h/2)-2,10,1,glint);
  }
  function radio(x,y){
    bevel(x,y,135,35,ink);bevel(x+2,y+2,131,31,slate);
    r(x+3,y+3,129,1,steel);
    bevel(x+29,y+5,77,18,dark,2);r(x+32,y+7,70,14,'#5d4031');
    number('102.7',x+61,y+9,warm,2);
    for(let i=0;i<5;i++)r(x+84+i*3,y+17-2*i,2,2+i*2,amber);
    for(let i=0;i<8;i++){
      bevel(x+29+i*10,y+25,8,6,ink,1);r(x+30+i*10,y+26,6,2,steel);
    }
    for(const i of [14,120]){
      oval(x+i,y+18,11,11,ink);oval(x+i,y+17,9,9,steel);
      oval(x+i,y+18,8,8,slate);oval(x+i,y+18,5,5,dark);
      line(x+i+2,y+12,x+i+4,y+9,warm,2);
    }
  }
  function cabinTrim(){
    // Roof and oblique A-pillars framing the windshield.
    r(0,0,840,71,ink);
    for(const x of [115,525]){
      bevel(x,23,200,40,dark,7);
      bevel(x+3,24,194,36,slate,6);r(x+8,58,186,1,steel);
      r(x+81,55,34,4,dark);
    }
    r(0,70,840,3,'#765358');
    r(0,73,840,1,'#e1a071');
    for(let side=0;side<2;side++){
      c.save();
      if(side){c.translate(839,0);c.scale(-1,1);}
      poly(ink,[48,70,112,70,219,158,198,188,132,161]);
      poly(slate,[54,71,101,71,205,158,175,158,140,151]);
      poly('#685b5b',[67,71,101,71,196,155,168,155]);
      line(104,72,200,155,'#e19360',2);line(102,74,190,154,'#a16c57',2);
      line(61,74,147,155,steel,2);
      for(let j=0;j<9;j++)line(111+j*4,111+j*4,120+j*4,107+j*4,dark,2);
      // Door panel with chrome handle, cloth insert and mirror.
      poly(ink,[-3,153,124,145,185,170,182,368,-4,368]);
      poly(slate,[-3,157,129,149,181,173,170,228,-4,256]);
      path('#bc8059',[0,156,122,149,165,165],2);
      poly(dark,[-3,178,120,164,154,176,154,258,-3,288]);
      poly('#414d59',[-3,182,111,170,127,178,127,240,-3,265]);
      fabric(0,187,115,53);
      bevel(31,179,73,30,ink,6);bevel(35,183,63,22,dark);
      poly(steel,[39,190,91,184,94,189,78,196,43,196]);
      line(41,189,90,184,glint,2);line(54,188,82,185,warm,1);
      r(91,195,5,5,red);
      poly(ink,[0,239,90,221,136,224,132,245,0,270]);
      poly(steel,[0,237,89,220,136,223,130,228,0,251]);
      line(0,238,91,220,glint,2);
      for(let i=0;i<2;i++)bevel(46+22*i,230-5*i,17,7,dark,2);
      poly(ink,[109,132,126,133,146,153,86,154,78,136]);
      bevel(21,105,95,45,ink,11);bevel(25,109,86,36,steel,8);
      bevel(28,111,79,31,'#af7780',7);
      bevel(28,116,79,26,'#d79880',5);
      r(29,125,77,11,'#817957');
      poly('#594d5a',[76,125,85,125,105,141,54,141]);
      line(78,128,63,141,warm,1);line(42,112,33,125,'#ffcb94',2);
      r(32,106,65,2,'#de9664');
      c.restore();
    }
    // Rear-view mirror and faint windshield catches.
    poly('#faefe429',[246,75,273,75,200,147,188,136]);
    poly('#faefe426',[283,75,291,75,212,150,205,150]);
    poly('#faefe41b',[626,75,650,75,579,146,558,146]);
    r(536,70,11,12,dark);
    bevel(478,76,129,25,ink,5);bevel(482,79,121,18,steel);
    bevel(485,80,115,16,'#c78179');
    r(486,87,113,8,'#676456');
    poly('#564654',[534,87,545,87,568,95,522,95]);
    r(536,90,9,3,'#a6543d');r(537,91,2,2,warm);r(542,91,2,2,warm);
    line(497,80,486,91,'#ffc789',2);r(541,100,10,2,steel);
    // Wipers.
    path(ink,[218,148,290,141,372,142],2);
    path(ink,[437,145,513,140,653,143],2);line(474,140,625,142,steel);
    // The upper shelf ends in a strip of faded ochre plastic.
    poly(ink,[117,161,188,144,357,140,654,144,737,153,766,165,761,322,135,322]);
    poly('#75605a',[122,162,189,146,360,144,666,146,736,155,763,165,759,175,144,166]);
    poly('#4b5155',[135,163,193,148,356,145,659,148,741,158,757,169,752,219,139,220]);
    path('#f0a36d',[123,161,191,145,249,144],2);
    path('#f0a36d',[489,144,662,145,734,154,760,164],2);
    poly(slate,[134,168,211,157,645,157,758,168,748,263,708,294,185,288]);
    path('#27303c',[134,169,195,159,643,159,754,168],2);
    path('#646865',[135,172,196,162,636,162,752,171],2);
    // Demister grids, glove compartment seam, vents, slightly worn latch.
    for(let u=0;u<20;u++)r(499+u*7,149,4,4,dark);
    for(let u=0;u<9;u++)r(660+u*5,151+floor(u/3),3,3,dark);
    vent(150,178,72,38);vent(652,179,92,35);
    bevel(640,218,108,58,ink,6);bevel(642,220,103,54,slate,6);
    r(646,221,94,2,steel);bevel(666,229,50,13,ink);
    bevel(669,230,44,8,dark);r(675,230,32,2,steel);
    r(671,232,26,2,slate);r(703,232,6,1,glint);
    r(707,248,14,1,steel);r(711,250,6,1,steel);r(693,258,8,1,steel);
    r(147,220,77,65,dark);
    for(let x=152;x<=202;x+=25){
      bevel(x,226,21,24,ink);bevel(x+2,228,17,19,slate);
      r(x+5,232,10,2,glint);r(x+5,242,10,2,x===177?warm:dark);
    }
    // Squared centre console with paired vents and tactile switches.
    bevel(471,157,168,158,ink,7);bevel(474,158,162,147,'#46555c',6);
    bevel(477,161,156,144,dark,5);r(480,158,150,2,steel);
    vent(482,166,68,31);vent(555,166,68,31);
    radio(486,238);
    for(let i=0;i<3;i++){
      const x=506+i*47;
      oval(x,292,17,17,ink);oval(x,291,14,14,steel);oval(x,292,12,12,slate);
      line(x-4,279,x-2,288,i?glint:blue,3);
    }
    // Instrument surround. Arc of the steering rim masks its upper edge.
    poly(ink,[205,230,210,171,237,144,265,134,444,134,474,149,486,174,484,232]);
    poly('#58595c',[208,229,213,171,239,145,267,136,443,136,470,149,483,174,481,231]);
    poly(dark,[214,228,220,171,243,148,271,139,442,139,466,152,480,174,479,227]);
    path('#cf875e',[218,161,240,143,265,135,443,135,470,148],2);
    bevel(229,151,248,85,ink,18);
    bevel(243,156,221,76,'#18262f',15);
    r(244,227,221,3,dark);
    // Indicator stalks, steering column, ignition switch.
    for(let i of [-1,1]){
      const x=355+i*132;
      line(349,257,x-7,237,ink,10);
      bevel(x-20,232,40,17,ink);bevel(x-18,233,36,10,dark);
      r(x-17,234,32,2,steel);
      for(let j=-1;j<2;j++)r(x+9*j,237,3,3,glint);
    }
    bevel(414,251,48,38,dark);oval(439,267,13,13,ink);
    oval(439,267,10,10,steel);oval(439,267,7,7,slate);
    // Gearshift and the corners of the fabric front seats.
    for(let i=0;i<2;i++){
      c.save();if(i){c.translate(839,0);c.scale(-1,1);}
      poly(ink,[0,286,65,269,130,261,175,273,222,360,-2,360]);
      poly(slate,[0,289,68,271,133,266,171,275,216,360,-2,360]);
      fabric(30,288,118,54);
      piping([29,287,125,274,157,280,185,348],steel,dark);
      c.restore();
    }
    path(ink,[567,336,552,302,552,279],15);
    oval(558,289,20,20,ink);oval(558,286,17,16,slate);oval(557,282,13,11,dark);
    path(steel,[547,286,556,284,565,282],2);
    for(let j=-1;j<=1;j++)line(555+7*j,277,557+7*j,289,glint);
    path('#d39c71',[543,278,549,272,562,271,569,274],2);
  }

  function rim(cx,cy,rx,ry,width,k) {
    for(let j=-ry;j<=ry;j++){
      const a=round(rx*Math.sqrt(1-(j/ry)**2));
      const b=abs(j)<ry-width ? round((rx-width)*Math.sqrt(1-(j/(ry-width))**2)) : 0;
      r(cx-a,cy+j,a-b+1,1,k);r(cx+b,cy+j,a-b+1,1,k);
    }
  }
  function wheel(){
    const x=355,y=247;
    rim(x,y,132,111,20,ink);rim(x,y-1,130,108,15,dark);
    rim(x,y-3,129,106,6,'#46515b');rim(x,y-3,129,106,2,steel);
    rim(x,y-1,120,100,3,'#1c2633');
    // Broken leather grain follows the rim rather than a rectangular noise map.
    for(let i=1;i<110;i++){
      const a=i/110*2*PI,u=x+round(124*cos(a)),v=y+round(102*sin(a));
      const k=v<163?'#796658':slate;
      line(u-2*sin(a),v+2*cos(a),u+2*sin(a),v-2*cos(a),k,2);
    }
    path('#c88c61',[262,167,279,156,306,146,331,141],2);
    path('#ebae6d',[283,154,296,149,313,144],1);
    path('#a47657',[396,145,418,154,439,166],2);
    for(let i=0;i<2;i++){
      c.save(); if(i){c.translate(710,0);c.scale(-1,1);}
      poly(ink,[237,227,304,237,356,246,356,291,291,271,241,260]);
      poly(dark,[239,231,304,240,356,250,356,287,288,266,237,256]);
      poly(slate,[240,230,303,240,324,245,301,253,269,245,243,241]);
      line(245,231,301,240,steel,2);
      r(255,244,16,3,ink);r(259,245,6,1,glint);
      c.restore();
    }
    bevel(282,228,145,69,ink,15);bevel(286,230,137,62,slate,13);
    bevel(289,234,131,55,dark,12);bevel(297,236,117,6,'#475159',3);
    r(299,230,113,2,steel);
    for(let i=0;i<5;i++){
      r(301+i*4,258,2,2,slate);r(390+i*4,258,2,2,slate);
    }
    // Plain period-style centre, without a manufacturer logo.
    oval(355,259,19,19,ink);oval(355,258,17,17,steel);oval(355,259,16,16,slate);
    for(let j=-1;j<=1;j++)line(351+6*j,253,347+6*j,263,glint,2);
    r(344,267,20,1,dark);
  }

  function mark(x,y,index,k) {
    if(index===0){
      path(k,[x-9,y+6,x-9,y-2,x-4,y-7,x+4,y-7,x+9,y-2,x+9,y+6],2);
      line(x-1,y+2,x+4,y-3,k,2);r(x-2,y+2,5,3,k);
    } else if(index===1){
      bevel(x-8,y-8,12,16,k,2);r(x-6,y-6,8,5,ink);
      r(x-10,y+7,16,2,k);path(k,[x+3,y,x+6,y,x+6,y+5,x+9,y+5,x+9,y-4,x+6,y-7],2);
    } else {
      r(x-3,y-9,3,12,k);oval(x-2,y+1,4,4,k);
      for(let v=-9;v<0;v+=4)r(x+1,y+v,5,2,k);
      path(k,[x-10,y+7,x-6,y+5,x-2,y+7,x+2,y+5,x+6,y+7,x+9,y+5],2);
    }
  }
  function gaugeFace(x,y,radius,units,ticks) {
    const small=radius<25;
    oval(x,y,radius+2,radius+2,'#455454');
    oval(x,y,radius+1,radius+1,ink);
    oval(x,y,radius-1,radius-1,'#22323a');
    oval(x,y,radius-4,radius-4,'#1a2832');
    for(let i=0;i<=ticks;i++){
      const a=2.38+4.66*i/ticks, u=cos(a),v=sin(a);
      const bold=i%2===0;
      const len=(bold?4:2);
      line(x+u*(radius-len),y+v*(radius-len),x+u*(radius-1),y+v*(radius-1),i>ticks*.8?red:cream);
      if(!small&&bold)number(i*units,x+(radius-10)*u,y-2+(radius-10)*v,glint);
    }
    if(!small){
      if(units===.5){
        r(x-12,y+11,25,6,dark);
        number('1000',x,y+11,warm);
      }
    }
  }
  function smallWarning(type,tone){
    if(type===1){
      r(280,179,6,10,tone);r(281,180,4,3,ink);
      r(279,189,8,1,tone);path(tone,[286,184,287,184,287,187,289,187,289,181,287,179]);
    }else{
      r(424,179,2,8,tone);oval(424,185,2,2,tone);
      for(let j=0;j<3;j++)r(426,179+2*j,3,1,tone);
      path(tone,[420,189,422,188,425,189,428,188,430,189]);
    }
  }
  function instruments(){
    gaugeFace(321,191,30,.5,16);gaugeFace(389,191,30,10,14);
    gaugeFace(272,206,14,1,8);gaugeFace(438,206,14,1,8);
    smallWarning(1,glint);smallWarning(2,glint);
  }
  let readout={time:-1};
  function dial(x,y,radius,value,warn) {
    const a=2.38+4.66*Math.max(0,Math.min(1,value));
    line(x-1,y,x+(radius-4)*cos(a),y+(radius-4)*sin(a),warn?warm:'#f16c43',2);
    oval(x,y,4,4,ink);oval(x,y,3,3,steel);r(x-1,y-2,2,2,warm);
  }
  function pointers({s,t,reduced}) {
    const type=s.fault?.type, data=type==='gauge'?s.fault.index:-1;
    const dt=s.time-readout.time;
    const smooth=Number.isFinite(dt)&&dt>=0&&dt<.5&&!reduced ? 1-Math.exp(-dt*11) : 1;
    const temp=type==='heat'?1:.27+.35*s.speed/130;
    if(smooth===1||readout.time<0)readout={time:s.time,speed:s.speed,fuel:s.fuel,temp};
    else {
      readout.time=s.time;
      readout.speed+=(s.speed-readout.speed)*smooth;
      readout.fuel+=(s.fuel-readout.fuel)*smooth;
      readout.temp+=(temp-readout.temp)*smooth;
    }
    const flick=i=>data===i && (reduced||sin(t*12)>0);
    const jitter=i=>data===i && !reduced ? .11*sin(t*34) : 0;
    dial(321,191,30,.1+readout.speed/172+(reduced?0:.006*sin(t*17)),false);
    dial(389,191,30,readout.speed/140+jitter(0),flick(0));
    dial(272,206,14,readout.fuel/100+jitter(1),flick(1));
    dial(438,206,14,readout.temp+jitter(2),flick(2));
    if(flick(0))rim(389,191,32,32,2,amber);
    if(flick(1)||s.fuel<17)smallWarning(1,red);
    if(flick(2)||type==='heat')smallWarning(2,red);
    if(flick(1))rim(272,206,16,16,2,amber);
    if(flick(2))rim(438,206,16,16,2,amber);
    // Three warning lamps for the fault, empty tank and active pursuit.
    [type,s.fuel<17,s.hook==='pending'].forEach((on,i)=>{
      r(301+12*i,212,7,4,on?(i===2?red:amber):'#4e4941');
    });
    r(376,203,27,8,ink); number(round(s.speed),389,204,cream);
  }
  function gauges({s,t,reduced,hover}) {
    const active=s.fault?.type==='gauge', ok=s.repairFx>0&&s.lastFix==='gauge';
    for(let i=0;i<3;i++){
      const x=481+47*i,y=201,lit=active&&i===s.fault.index;
      const pulse=lit && (reduced||sin(t*12)>0);
      bevel(x,y,42,34,ink,4);bevel(x+2,y+1,38,29,lit?'#a44431':steel,3);
      bevel(x+3,y+3,36,27,pulse?'#b04328':dark,3);
      mark(x+20,y+15,i,ok?mint:lit?cream:active?glint:'#70827f');
      r(x+11,y+25,18,2,ok?mint:lit?amber:slate);
      if(active)hover('gauge'+i,x,y,42,34,zoneNames[i],lit);
    }
  }
  function contact(x,y,i,reverse){
    c.save(); c.translate(round(x),round(y)); if(reverse)c.scale(1,-1);
    const k=colors[i];
    path(ink,[-9,12,-9,5,3,0,3,-8],8);
    path(k,[-7,13,-7,7,5,2,5,-8],4);
    bevel(-12,-18,24,17,ink,3);bevel(-10,-16,20,13,k,2);
    r(-8,-16,15,2,cream);
    for(let q=-1;q<=1;q++)r(q*6-1,-12,3,5,ink);
    for(let q=0;q<=i;q++)r(-2-3*i+6*q,9,4,4,k);
    c.restore();
  }
  function cables({s,t,pointer,pan,reduced,hover}) {
    const fixed=s.fault?.type!=='cable';
    const use=i=>!fixed && i===s.fault.index;
    bevel(475,158,152,127,ink,6);bevel(478,160,146,122,steel,5);
    bevel(480,163,142,72,dark,4);bevel(480,237,142,42,ink,4);
    for(let i=0;i<3;i++){
      const x=481+i*47;
      bevel(x+1,169,41,57,ink,4);
      bevel(x+3,171,37,44,slate,3);
      if(use(i)){
        const pulse=reduced || sin(t*10)>0;
        bevel(x+4,171,35,42,pulse?'#aa4238':'#743b3e',3);
        r(x+8,177,27,17,ink);r(x+9,178,25,3,colors[i]);
        for(let q=-1;q<=1;q++)r(x+20+6*q,184,3,6,colors[i]);
        path(ink,[x+24,194,x+16,199,x+19,209],9);
        path(colors[i],[x+26,196,x+18,201,x+21,210],5);
        for(let q=0;q<4;q++){
          const phase=(q/4+(reduced?0:t*.95))%1;
          const dx=round(x+31+14*phase+sin(phase*7)*4),dy=round(194-phase*60);
          const size=round(3+phase*6);
          oval(dx,dy,size,size,'#c9b2a898');r(dx-2,dy-3,3,2,'#fae3c2bb');
        }
        hover('socket',x,165,42,61,'Перегретый контакт',true);
      }else contact(x+20,196,i,true);
      r(x+10,218,22,3,fixed?mint:use(i)?red:glint);
      if(!fixed && pointer.drag!=='spare'+i)contact(x+21,258,i,false);
      if(!fixed)hover('spare'+i,x,237,42,42,['Красный провод','Голубой провод','Жёлтый провод'][i]);
    }
    if(!fixed&&pointer.drag?.startsWith('spare'))contact(pointer.x+pan,pointer.y,+pointer.drag[5],false);
  }

  function cabin(ui) {
    const {s,t,reduced}=ui;
    const live=s.fault?.type, cable=live==='cable'||(s.lastFix==='cable'&&s.repairFx>0);
    const swing=reduced?0:round(sin(t*4)*Math.min(3,s.speed/30));
    c.drawImage(layer('dashboard',840,362,cabinTrim),0,0);
    c.drawImage(layer('dials',480,235,instruments),0,0);
    pointers(ui);
    c.drawImage(layer('wheel',490,361,wheel),swing,0);
    r(436,264,10,5,ink);line(440,267,452,274,glint,3);
    oval(453,275,5,5,ink);oval(453,275,4,4,warm);oval(453,275,3,3,dark);
    line(453,277,455+swing,294,steel,4);line(453,277,455+swing,294,glint);
    bevel(443+2*swing,279,12,19,'#9b4935');r(446+2*swing,282,6,10,amber);
    if(cable)cables(ui);else gauges(ui);
    extraEvents(ui);
  }

  // Optional cockpit events use the same physical instruments as the main
  // repairs. The model supplies progress, the art never completes an action.
  function condensation(){
    bevel(0,0,254,52,'#cfe7dec2',6);
    for(let i=0;i<100;i++){
      const x=6+(i*59)%237, y=4+(i*37)%42;
      r(x,y,3+i%9,1,'#eaf6df7a');
      if(i%3===0){
        r(x,y+1,2,2+i%4,'#687d8477');
        r(x,y,1,1,'#fffada');
      }
    }
  }
  function wipe({s,t,reduced,pointer,pan,hover}) {
    const x=212,y=79,w=254,h=52;
    const cleaned=round(s.fault.progress*w/100);
    if(cleaned<w)c.drawImage(layer('fog',w,h,condensation),cleaned,0,w-cleaned,h,x+cleaned,y,w-cleaned,h);
    hover('glass',x,y,w,h,'Протереть стекло',true);
    if(pointer.down&&pointer.id==='glass'){
      const u=round(Math.min(x+w-16,Math.max(x+16,pointer.x+pan)));
      const v=round(Math.min(y+h-11,Math.max(y+11,pointer.y)));
      bevel(u-18,v-11,36,23,ink,5);bevel(u-16,v-10,32,20,'#ae553c',5);
      bevel(u-15,v-9,28,16,warm,4);r(u-9,v-9,4,16,'#e3834b');
      line(u-4,v+5,u+6,v+5,cream);
    }else{
      const u=x+round(w*.5)+(reduced?0:round(sin(t*4)*20));
      line(u-28,105,u+28,105,ink,4);
      for(const i of [-1,1])path(ink,[u+i*22,98,u+i*30,105,u+i*22,112],3);
    }
    r(x,133,w,4,ink);r(x+1,134,cleaned,2,mint);
  }
  function lamp({s,t,reduced,hover}) {
    const idx=s.fault.index, lit=reduced||sin(t*12)>0;
    const x=[389,271,437][idx],y=idx?206:191;
    oval(x,y,15,15,ink);oval(x,y,13,13,lit?'#863338':dark);
    mark(x,y,idx,lit?warm:red);
    if(lit)rim(x,y,15,15,2,amber);
    for(let i=0;i<3;i++){
      const u=481+47*i;
      bevel(u,201,42,38,ink,4);bevel(u+2,203,38,34,'#5d6161',4);
      oval(u+20,218,14,14,dark); mark(u+20,218,i,cream);
      r(u+13,232,15,3,steel);
      hover('lamp'+i,u,201,42,38,'Лампа · '+zoneNames[i]);
    }
    corner(480,200,138,40,amber);
  }
  function tuner({s,t,reduced,hover}) {
    const x=482,y=206,w=138,h=67;
    const frequency=s.fault.progress;
    const cursor=x+round(frequency*w/100);
    bevel(x-4,y-5,w+8,h+11,ink,4);bevel(x-2,y-3,w+4,h+7,steel,4);
    bevel(x,y,w,h,dark,3);
    r(x+4,y+4,w-8,20,ink);
    for(let i=0;i<25;i++){
      const level=reduced?9:round(3+abs(sin(t*13+i*5.2))*12);
      r(x+8+i*5,y+22-level,3,level,i%6===0?red:amber);
    }
    r(x+1,y+27,w-2,16,ink);
    r(x+round(.65*w),y+27,round(.2*w),16,'#49b885');
    for(let i=1;i<20;i++)r(x+round(i*w/20),y+27,1,i%5===0?9:4,cream);
    r(cursor-2,y+24,5,21,ink);r(cursor-1,y+25,3,19,warm);
    const u=Math.min(x+w-11,Math.max(x+11,cursor));
    r(x+8,y+53,w-16,4,ink);
    oval(u,y+54,11,11,ink);oval(u,y+53,9,9,glint);oval(u,y+54,7,7,slate);
    r(u-1,y+46,3,6,cream);
    hover('dial',x,y,w,h,'Настроить радио',true);
  }
  function clipShape(x,y,i,k){
    const recess=k===ink?steel:dark;
    if(i===0){
      poly(k,[x-13,y-5,x-6,y-12,x+6,y-12,x+13,y-5,x+13,y+5,x+6,y+12,x-6,y+12,x-13,y+5]);
      oval(x,y,6,6,recess);
    }else if(i===1){
      bevel(x-12,y-11,24,22,k,4);r(x-6,y-12,12,16,recess);
      r(x-5,y+6,10,3,recess);
    }else{
      r(x-5,y-13,10,26,k);r(x-13,y-5,26,10,k);r(x-3,y-3,6,6,recess);
    }
  }
  function fastener({s,t,reduced,hover}) {
    const f=s.fault;
    const x=550+(reduced?0:round(sin(t*32)*2));
    bevel(477,158,145,124,ink,7);bevel(480,162,139,117,slate,6);
    bevel(485,166,129,56,dark,4);
    line(496,194,595,194,ink,5);
    bevel(x-22,172,46,43,steel,5);
    clipShape(x+1,193,f.index,ink);
    for(let i=0;i<3;i++){
      const u=482+i*46;
      bevel(u,227,42,42,ink,4);bevel(u+2,229,38,37,dark);
      clipShape(u+21,248,i,cream);
      r(u+4,272,34,4,i<f.progress?mint:ink);
      hover('clip'+i,u,227,42,42,'Крепёж '+(i+1));
    }
    corner(480,225,138,45,amber);
  }
  const extras={fog:wipe,lamp,radio:tuner,clip:fastener};
  function extraEvents(ui){
    const {s}=ui;
    const fn=extras[s.fault?.type];
    if(fn)fn(ui);
    else if(s.repairFx>0&&extras[s.lastFix]){
      if(s.lastFix==='fog')corner(212,79,254,52,mint);
      else corner(480,199,142,76,mint);
    }
  }

  // Warm fur and very dark ears distinguish the pug from the cool upholstery.
  const fur=['#74433e','#ad6746','#d78f56','#ebb16f','#ffd28b','#ffe4aa'];
  const mask=['#211c2b','#3a2a34','#553938','#765047','#9e6650'];
  function blanket(folded){
    oval(320,251,130,35,'#632e38');
    oval(320,248,129,34,'#994339');
    oval(321,242,126,30,'#d26841');
    oval(320,239,117,25,'#f1a04e');
    oval(320,237,113,24,'#c1583e');
    oval(320,238,106,21,'#8e3d3c');
    for(let i=0;i<35;i++){
      const a=i/35*3.1;
      r(318+120*cos(a),245+30*sin(a),4,2,'#f8b656');
    }
    for(let i=0;i<8;i++){
      const x=225+27*i,y=274-round((i-3.5)**2*.7);
      path('#b45038',[x,y,x+6,y-3,x+12,y,x+18,y-5],2);
    }
    if(folded){
      poly('#6b3740',[321,267,354,253,369,256,376,249,407,246,416,251,437,256,436,270,399,281,361,282,329,275]);
      poly('#e58245',[334,268,354,256,369,259,378,251,404,248,415,254,435,257,418,265,430,268,403,276,361,278]);
      path('#9e4136',[371,258,379,265,405,260,428,259],4);
      path('#fcbb68',[365,266,377,253,402,249,410,253],3);
      path('#fca65c',[341,267,355,257,367,262],2);
      path('#8f393a',[355,273,373,268,380,273,395,269],3);
    }
  }
  function tail(frame){
    // Layered curl remains attached to the same point at every wag angle.
    const x=380+frame,y=206+frame;
    path(ink,[344,240,x-5,y+18,x,y],20);
    path(fur[1],[348,241,x-4,y+18,x,y],15);
    oval(x,y,20,20,mask[0]);oval(x,y-1,18,18,fur[2]);
    oval(x-2,y-2,16,16,fur[4]);oval(x-3,y+1,11,11,fur[1]);
    oval(x-4,y-1,9,10,fur[2]);oval(x-2,y-1,6,6,fur[4]);
    oval(x-1,y+1,3,3,fur[1]);
    path(fur[5],[x-13,y-12,x-8,y-16,x+4,y-16,x+9,y-14],2);
  }
  function torso() {
    oval(320,246,81,12,'#632e38');
    for(let i of [-1,1]){
      oval(320+i*43,227,22,22,mask[0]);
      oval(320+i*44,228,19,19,fur[1]);
      oval(320+i*45,224,17,14,fur[2]);
    }
    oval(320,205,50,45,mask[0]);oval(320,205,47,43,fur[1]);
    oval(319,209,43,36,fur[3]);oval(317,208,34,32,fur[4]);
    oval(317,202,32,23,fur[5]);
    for(let i of [-1,1]){
      c.save();c.translate(320,0);c.scale(i,1);
      path(fur[2],[30,207,16,223,21,234],4);
      path(fur[5],[26,210,27,224,23,239],4);
      oval(26,243,21,14,mask[0]);oval(26,242,19,13,fur[1]);
      oval(26,240,18,10,fur[3]);oval(26,238,16,7,fur[4]);
      for(let x=14;x<42;x+=10){
        oval(x,243,5,7,fur[4]);oval(x+1,247,3,4,fur[0]);
        r(x,245,2,2,fur[2]);r(x-4,240,2,6,fur[2]);
      }
      path(fur[5],[16,237,25,234,35,236],2);
      c.restore();
    }
    // Red collar with a brass tag.
    path(mask[0],[277,187,300,199,331,199,358,189],13);
    path('#b03936',[279,188,300,199,332,199,360,189],9);
    path('#f4603b',[281,190,300,199,332,199,361,190],4);
    for(const x of [295,303,337,345])r(x,201-abs(320-x)*.12,3,3,warm);
    oval(320,207,4,5,mask[0]);oval(320,207,3,4,amber);
    oval(320,216,9,9,mask[0]);oval(320,216,8,8,fur[1]);oval(320,215,7,7,'#ffc450');
    r(316,211,8,2,cream);r(319,213,3,7,fur[0]);r(316,212,9,2,fur[0]);
  }
  function face(mode,blink,look) {
    // All head sprites are drawn about (86,61), aligned at the collar.
    c.translate(86,61);
    const happy=mode==='happy', worried=mode==='worried', drink=mode==='drink';
    const squint=blink || happy || drink;
    oval(0,0,66,55,mask[0]);
    bevel(-54,-54,108,102,mask[0],22);
    oval(0,-1,63,53,fur[1]);
    oval(-1,-3,61,51,fur[3]);
    oval(-1,-8,57,45,fur[4]);
    bevel(-39,-54,77,32,fur[3],12);
    bevel(-37,-53,73,30,fur[4],12);
    path(mask[0],[-38,-48,-28,-54,-16,-56,16,-56,28,-54,38,-48],2);
    path(fur[5],[-42,-42,-32,-49,-18,-52,17,-52,32,-49,39,-45],3);
    // Flat broad forehead with curved, tapering folds.
    for(const i of [-1,1]){
      c.save(); c.scale(i,1);
      path(fur[2],[0,-27,6,-29,14,-37,24,-39,33,-36],3);
      path(fur[5],[2,-23,14,-33,25,-35,31,-33],3);
      path(fur[3],[0,-40,9,-45,22,-46],2);
      path(fur[1],[5,-17,13,-24,20,-28,31,-26,36,-21],3);
      path(fur[5],[8,-13,16,-21,23,-23,33,-21],2);
      path(fur[2],[43,-24,48,-17,53,-16],3);
      path(fur[4],[53,3,54,15,45,28,37,32],3);
      path(fur[1],[57,8,54,19,47,29],3);
      // Folded ear with an overhanging tip and a sunlit rim.
      const dip=(mode==='alert'? -4 : worried ? 4 : 0)+(i>0?1:0);
      c.translate(0,dip);
      poly(mask[0],[34,-47,45,-48,59,-42,70,-39,79,-31,79,-20,75,-2,67,13,62,18,55,16,51,4,50,-13,42,-30]);
      poly(mask[1],[37,-45,46,-45,56,-40,67,-37,76,-30,75,-20,71,-4,63,11,57,9,54,-11,48,-24]);
      poly(mask[2],[39,-44,50,-42,56,-38,67,-35,71,-29,67,-23,62,-8,58,-4,54,-20]);
      path(mask[3],[39,-44,49,-42,57,-38,66,-35],2);
      path(mask[0],[53,-31,56,-24,58,-10,62,-4,66,-9],2);
      path(mask[2],[74,-25,71,-13,67,-8],2);
      c.restore();
      // Eye masks stay in place as the ears turn.
      const ex=i*30, ey=1;
      oval(ex,ey,21,21,fur[2]);oval(ex,ey,20,19,mask[3]);oval(ex,ey+2,18,17,mask[1]);
      oval(ex,ey+3,17,16,mask[0]);
      if(squint){
        oval(ex,ey,17,15,mask[2]);
        const arc=happy?-4:4;
        path(mask[0],[ex-13,ey+1,ex-7,ey+arc,ex+5,ey+arc,ex+12,ey],4);
        path(mask[3],[ex-10,ey+10,ex,ey+13,ex+8,ey+10],2);
      }else{
        oval(ex,ey+1,15,14,'#efe0b3');
        const px=ex-i*2+look, py=ey+1+(worried?-2:0);
        oval(px,py,13,14,'#171725');
        oval(px,py+4,11,9,'#734339');oval(px,py+3,10,8,'#955034');
        oval(px,py-2,10,11,'#181521');
        oval(px-4,py-6,4,4,'#fff8df');r(px+4,py-2,3,3,'#eae5c9');
        r(px-5,py+8,5,2,'#e69950');r(px+1,py+8,2,2,'#d47943');
      }
      const lift=worried?-8:happy?2:0;
      path(mask[2],[ex+i*12,-14,ex+i*6,-18,ex-i*7,-18+lift,ex-i*13,-14+lift],4);
      path(fur[3],[ex+i*9,-19,ex+i*3,-22,ex-i*5,-21+lift],2);
      if(happy)r(ex+i*10-6,20,11,3,'#ef8b67');
    }
    // Chin, muzzle, nose, nostrils, whisker spots.
    oval(0,32,34,22,mask[0]);oval(0,33,30,19,mask[1]);
    oval(0,36,23,14,mask[0]);
    if(!worried){
      oval(1,43,11,9,mask[0]);
      oval(1,drink?51:45,9,drink?13:10,'#b44354');
      oval(1,drink?53:47,8,drink?11:8,'#fb8580');
      r(0,40,2,10,'#b44354');r(4,51,3,2,'#ffb294');
    }
    for(let i of [-1,1]){
      const x=15*i;
      oval(x,24,21,18,mask[0]);oval(x,23,19,17,mask[2]);
      oval(x,21,18,13,mask[3]);oval(x,18,16,9,mask[2]);
      for(const [a,b] of [[11,25],[21,23],[16,30],[27,28]])r(i*a-1,b,3,2,mask[1]);
      path(mask[1],[i*11,36,i*20,36,i*27,31],2);
    }
    oval(0,8,18,12,mask[0]);bevel(-15,0,30,14,mask[1],5);
    bevel(-10,1,20,5,mask[3],2);r(-7,1,10,2,'#ae8264');
    oval(-9,9,5,4,ink);oval(9,9,5,4,ink);r(-2,17,4,15,mask[0]);
    path(mask[0],[-13,39,-6,37,0,30,6,37,13,39],3);
  }
  function heart(x,y,k){
    poly(ink,[x-9,y-7,x-3,y-7,x,y-4,x+3,y-7,x+9,y-7,x+11,y-4,x+11,y+1,x,y+12,x-11,y+1,x-11,y-4]);
    poly(k,[x-8,y-5,x-4,y-5,x,y-1,x+4,y-5,x+8,y-5,x+9,y-3,x+9,y,x,y+9,x-9,y,x-9,y-3]);
    r(x-7,y-3,3,3,cream);
  }
  function bone(x,y) {
    c.save();c.translate(round(x),round(y));
    for(let i=0;i<3;i++){
      const paint=[ink,'#247281','#4bc9be'][i];
      const b=[14,12,10][i];
      for(const dir of [-1,1]){
        oval(dir*24,-9-dir*4,b,b,paint);
        oval(dir*24,9-dir*4,b,b,paint);
      }
      line(-24,-b+6,11,-b+1,paint,2*b-4);
    }
    path('#b2f3ca',[-30,-7,-27,-12,-23,-13,-18,-11],3);
    path('#9cedd7',[17,-17,22,-21,26,-21,30,-19],3);
    line(-14,-3,11,-7,'#b2f3ca',2);
    for(const u of [-7,1,9])line(u,-4,u+3,5,'#269390',2);
    c.restore();
  }
  function bowl(x,y,t){
    c.save();c.translate(round(x),round(y));
    bevel(-44,-6,88,21,ink,8);
    oval(0,10,44,12,ink);oval(0,9,42,10,'#9b3b37');
    bevel(-41,-7,82,20,'#dc553a',8);oval(0,7,40,9,'#ef6d3e');
    r(-34,-4,5,14,'#ff9960');r(-28,4,3,8,'#ffac69');r(25,1,9,10,'#d04636');
    oval(0,-5,40,14,ink);oval(0,-5,38,12,'#ffc077');
    oval(0,-5,35,10,'#5a3b42');oval(0,-3,33,8,'#32758b');
    oval(0,-2,30,6,'#65c9d6');r(-20+4*sin(t*4),-4,12,2,'#cff6de');r(11,-1,9,2,'#cff6de');
    r(-7,0,7,1,'#cfeadd');
    c.restore();
  }
  function backseat({s,hover,pointer,t,reduced}){
    const type=s.event?.type, drag=pointer.drag || s.selected;
    c.drawImage(layer('rear',640,362,rearTrim),0,0);
    const fold=type==='bed' && pointer.drag!=='bed';
    c.drawImage(layer('mat'+fold,640,300,()=>blanket(fold)),0,0);
    const drinking=s.drinkTime>0, happy=s.happyTime>0 || s.petTime>0;
    const alert=pointer.x>246&&pointer.x<393&&pointer.y>96&&pointer.y<255;
    const worried=!happy && (s.comfort<38 || type==='pet' || type==='water');
    const mode=drinking?'drink':happy?'happy':worried?'worried':alert?'alert':'calm';
    const blink=t%4.1<.14, look=reduced||!(pointer.x>=0)?0:Math.sign(round((pointer.x-320)/120));
    const wag=happy||alert?5:1, frame=reduced?0:round(sin(t*(happy?17:5))*wag);
    tail(frame);
    c.drawImage(layer('body',640,280,torso),0,0);
    const dy=(drinking?31:alert&&!happy?-4:0)+(reduced?0:round(sin(t*(drinking?15:4))*(drinking?4:1)));
    const dx=reduced?0:worried?round(sin(9*t)*2):look*2;
    const faceKey=mode+Number(blink)+look;
    c.drawImage(layer(faceKey,172,130,()=>face(mode,blink,look)),234+dx,90+dy);
    if(worried && (reduced||t%1.4<.9)){
      const q=round(reduced?0:(t%1.4)*7);
      for(const i of [-1,1]){
        line(320+i*(60+q),177,320+i*(66+q),173,cream,2);
        line(320+i*(62+q),182,320+i*(70+q),184,cream,2);
      }
    }
    if(happy)heart(409,133+(reduced?0:round(3*sin(6*t))),red);
    if(happy&&s.lastCare==='bed'){
      const fx=(reduced?0:round(2*sin(t*8)));
      for(const x of [239,278,365,395]){
        r(x-4,267+fx,9,2,cream);
        r(x,264+fx,1,8,cream);
      }
    }
    for(let i=0;i<(s.petProgress||0);i++)heart(275+i*23,86,'#fc7f6a');
    const toyDone=happy&&s.lastCare==='toy';
    if(pointer.drag!=='toy')bone(toyDone?246:157,toyDone?229:238);
    if(!drinking)oval(487,261,53,13,ink);
    bowl(drinking?320:487,drinking?246:245,reduced?0:t);
    if(drinking){
      for(let i=0;i<3;i++){
        const f=reduced ? .5 : (t*3+i/3)%1;
        r(338+f*10,240-42*f*(1-f),3,3,'#cbf8da');
      }
    }
    hover('dog',253,99,134,154,'Погладить Тайсона',type==='pet'||drag==='toy');
    if(!drinking)hover('bowl',440,223,94,49,'Миска',type==='water');
    if(!toyDone)hover('toy',116,209,82,57,'Игрушка',type==='toy'&&drag!=='toy');
    hover('bed',341,253,96,34,'Подстилка',type==='bed'&&drag!=='bed');
    hover('bedTarget',205,253,102,34,'Расправить подстилку',drag==='bed');
    if(pointer.drag==='toy')bone(pointer.x,pointer.y);
    if(pointer.drag==='bed'){
      const x=round(pointer.x),y=round(pointer.y);
      bevel(x-31,y-13,62,26,'#672e39',8);bevel(x-28,y-12,56,22,'#d26841',7);
      for(let i=-1;i<=1;i++)path('#f9ad55',[x+i*16-4,y-10,x+i*16+1,y,x+i*16-6,y+7],3);
    }
  }

  return {draw};
})();
