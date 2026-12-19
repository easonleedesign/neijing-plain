
/* ===== 頁首：依節氣繪製的分層山水（three.js 景深 + 視差，本站原創） ===== */
const Paint=(()=>{
  let s=1;const R=()=>(s=(s*16807)%2147483647)/2147483647;const seed=n=>{s=(n*9973+12345)%2147483647||7};
  const nz=(()=>{const g=new Float32Array(1024);let q=99;for(let i=0;i<1024;i++){q=(q*16807)%2147483647;g[i]=q/2147483647*2-1}return x=>{const i=Math.floor(x),f=x-i,u=f*f*(3-2*f);return g[i&1023]*(1-u)+g[(i+1)&1023]*u}})();
  const rgba=(h,a)=>{const c=hex(h);return`rgba(${c[0]},${c[1]},${c[2]},${a})`};
  const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function ridgeFn(off,amp,base,W){return x=>{const u=x/W*3.2+off;let r=0,a=1,f=1;for(let k=0;k<3;k++){const v=k?nz(u*f+k*13)*.5+.5:Math.pow(1-Math.abs(nz(u*f)),1.6);r+=v*a;a*=.42;f*=2.3}return base-amp*(r/1.3)}}
  function mountain(W,H,col,dark,o){
    seed(o.seed);const c=cv(W,H),x=c.getContext('2d');const yf=ridgeFn(o.seed*1.7,o.amp*H,o.base*H,W);const step=4;
    const path=new Path2D();path.moveTo(0,H);for(let i=0;i<=W;i+=step)path.lineTo(i,yf(i));path.lineTo(W,H);path.closePath();
    const top=Math.min(...Array.from({length:W/step},(_,i)=>yf(i*step)));
    const g=x.createLinearGradient(0,top,0,H);g.addColorStop(0,dark);g.addColorStop(.28,col);g.addColorStop(.62,rgba(col,.55));g.addColorStop(1,rgba(col,0));
    x.fillStyle=g;x.fill(path);
    x.save();x.clip(path);
    for(let k=0;k<o.strokes;k++){const px=R()*W,py=yf(px)+R()*H*.25;const len=8+R()*o.amp*H*.35;x.strokeStyle=rgba(dark,.06+R()*.12);x.lineWidth=.6+R()*1.6;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+(R()-.5)*10,py+len*.5,px+(R()-.5)*16,py+len);x.stroke()}
    if(o.snow){const lim=top+(H-top)*.38;for(let i=0;i<=W;i+=2){const y=yf(i);if(y<lim){const h=(lim-y)*(.5+.35*nz(i*.03+o.seed));const gg=x.createLinearGradient(0,y,0,y+h);gg.addColorStop(0,'rgba(255,255,255,.88)');gg.addColorStop(.6,'rgba(240,246,250,.35)');gg.addColorStop(1,'rgba(240,246,250,0)');x.fillStyle=gg;x.fillRect(i,y,2.4,h)}}}
    if(o.trees){for(let k=0;k<o.trees;k++){const px=R()*W,py=yf(px)+2;for(let j=0;j<4;j++){x.fillStyle=rgba(dark,.35+R()*.3);x.beginPath();x.ellipse(px+(R()-.5)*8,py+(R()-.2)*6,2+R()*3,1.5+R()*2.5,0,0,7);x.fill()}}}
    x.restore();
    for(let p=0;p<3;p++){x.strokeStyle=rgba(dark,.25+p*.08);x.lineWidth=.8+p*.7;x.beginPath();for(let i=0;i<=W;i+=step){const y=yf(i)+(p-1)*.8+nz(i*.02+p)*1.2;i?x.lineTo(i,y):x.moveTo(i,y)}x.stroke()}
    return{c,yf};
  }
  function sky(W,H,T){const c=cv(W,H),x=c.getContext('2d');const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,T.sky[0]);g.addColorStop(1,T.sky[1]);x.fillStyle=g;x.fillRect(0,0,W,H);
    if(T.night){seed(5);for(let i=0;i<180;i++){x.fillStyle=`rgba(255,255,255,${R()*.6})`;x.beginPath();x.arc(R()*W,R()*H*.55,R()*1.3,0,7);x.fill()}}
    const sx=W*.46,sy=H*.22,r=T.sun==='big'?H*.11:H*.075;
    if(T.sun!=='none'){const moon=T.sun==='moon';const gl=x.createRadialGradient(sx,sy,r*.6,sx,sy,r*4);gl.addColorStop(0,moon?'rgba(255,248,225,.35)':rgba(T.accent,.28));gl.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=gl;x.fillRect(0,0,W,H);
      if(moon&&T.full){x.fillStyle='#fffaf0';x.beginPath();x.arc(sx,sy,r,0,7);x.fill();x.strokeStyle='rgba(120,110,90,.18)';x.lineWidth=2;x.stroke()}
      else if(moon){const m=cv(Math.ceil(r*2+4),Math.ceil(r*2+4)),mx=m.getContext('2d');mx.fillStyle='#f6efd9';mx.beginPath();mx.arc(r+2,r+2,r,0,7);mx.fill();mx.globalCompositeOperation='destination-out';mx.beginPath();mx.arc(r+2+r*.45,r+2-r*.2,r*.92,0,7);mx.fill();x.drawImage(m,sx-r-2,sy-r-2)}
      else{x.fillStyle=rgba(T.accent,.85);x.beginPath();x.arc(sx,sy,r,0,7);x.fill()}}
    return c}
  function mist(W,H,col,a){const c=cv(W,H),x=c.getContext('2d');seed(31);for(let i=0;i<26;i++){const px=R()*W,py=H*.35+R()*H*.3,rw=W*(.08+R()*.16),rh=H*(.08+R()*.12);const g=x.createRadialGradient(px,py,0,px,py,rw);g.addColorStop(0,rgba(col,a*(.5+R()*.5)));g.addColorStop(1,rgba(col,0));x.save();x.translate(px,py);x.scale(1,rh/rw);x.translate(-px,-py);x.fillStyle=g;x.fillRect(px-rw,py-rw,rw*2,rw*2);x.restore()}return c}
  function brush(x,pts,w0,w1,col){for(let i=0;i<pts.length-1;i++){const t=i/(pts.length-1);x.strokeStyle=col;x.lineCap='round';x.lineWidth=w0+(w1-w0)*t;x.beginPath();x.moveTo(...pts[i]);x.lineTo(...pts[i+1]);x.stroke()}}
  function branchPts(x0,y0,ang,len,n,wig){const p=[[x0,y0]];let a=ang,px=x0,py=y0;for(let i=0;i<n;i++){a+=(R()-.5)*wig;px+=Math.cos(a)*len/n;py+=Math.sin(a)*len/n;p.push([px,py])}return p}
  function blossom(x,px,py,r,col,center){for(let k=0;k<5;k++){const a=k*1.2566+R();x.fillStyle=col;x.beginPath();x.ellipse(px+Math.cos(a)*r*.55,py+Math.sin(a)*r*.55,r*.55,r*.42,a,0,7);x.fill()}x.fillStyle=center;x.beginPath();x.arc(px,py,r*.22,0,7);x.fill()}
  function motif(W,H,T,snow){
    const c=cv(W,H),x=c.getContext('2d');seed(77);const ink='#2a2420';const m=T.motif;
    if(m==='plum'||m==='peach'){const bark=m==='plum'?'#2b231f':'#5a3a2c',fl=m==='plum'?T.accent:'#f2a7b5',cen=m==='plum'?'#f3d36b':'#d9607a';
      const main=branchPts(-20,H*.98,-1.0,W*.42,14,.5);brush(x,main,26,6,bark);
      for(let b=0;b<6;b++){const i=3+Math.floor(R()*9);const p=main[i];const br=branchPts(p[0],p[1],-1.4+R()*1.6,W*(.08+R()*.12),7,.6);brush(x,br,8,2,bark);for(let k=2;k<br.length;k+=2)blossom(x,br[k][0]+(R()-.5)*10,br[k][1]+(R()-.5)*10,10+R()*9,fl,cen)}
      const top=branchPts(W+20,H*.06,2.6,W*.25,10,.4);brush(x,top,14,3,bark);for(let k=3;k<top.length;k+=2)blossom(x,top[k][0],top[k][1]+8,9+R()*7,fl,cen);
      if(snow){x.fillStyle='rgba(255,255,255,.9)';main.forEach((p,i)=>{if(i%2)x.fillRect(p[0]-8,p[1]-14,18,5)})}}
    if(m==='willow'){for(let k=0;k<18;k++){const x0=R()*W*.3,len=H*(.35+R()*.45),sw=30+R()*60;x.strokeStyle='rgba(70,100,60,.8)';x.lineWidth=1.4;x.beginPath();x.moveTo(x0,-10);x.bezierCurveTo(x0+sw,len*.3,x0+sw*.6,len*.7,x0+sw*.5,len);x.stroke();
      for(let t=.1;t<1;t+=.06){const px=x0+sw*(3*t*(1-t)*(1-t)*1+3*t*t*(1-t)*.6+t*t*t*.5),py=len*(3*t*t*(1-t)*.7+3*t*(1-t)*(1-t)*.3+t*t*t);x.fillStyle=`rgba(${110+R()*40},${150+R()*40},80,.85)`;x.beginPath();x.ellipse(px+(R()-.5)*6,py,2.2,7,.4+(R()-.5),0,7);x.fill()}}}
    if(m==='lotus'){for(let k=0;k<7;k++){const px=R()*W,py=H*(.82+R()*.14),r=W*(.05+R()*.05);const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'#5c8f54');g.addColorStop(1,'#2f5e3a');x.fillStyle=g;x.beginPath();x.ellipse(px,py,r,r*.28,(R()-.5)*.2,0,7);x.fill();x.strokeStyle='rgba(210,235,200,.35)';for(let v=0;v<9;v++){x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(v*.7)*r*.95,py+Math.sin(v*.7)*r*.27);x.stroke()}}
      [[.12,.62],[.86,.58],[.7,.7]].forEach(([fx,fy])=>{const px=W*fx,py=H*fy;x.strokeStyle='#3d6b3f';x.lineWidth=4;x.beginPath();x.moveTo(px,py+14);x.quadraticCurveTo(px+10,py+H*.15,px-6,H*.95);x.stroke();
        for(let k=-3;k<=3;k++){x.save();x.translate(px,py+14);x.rotate(k*.32);const g=x.createLinearGradient(0,-48,0,0);g.addColorStop(0,'#f6c3cb');g.addColorStop(1,'#e07a8c');x.fillStyle=g;x.beginPath();x.ellipse(0,-26,11,28,0,0,7);x.fill();x.restore()}x.fillStyle='#e6c35a';x.beginPath();x.arc(px,py+10,7,0,7);x.fill()})}
    if(m==='wheat'||m==='reed'){const gold=m==='wheat'?['#c89a3a','#e1bd62']:['#b9ad8f','#d9d0b8'];for(let k=0;k<70;k++){const px=R()*W,py=H,ht=H*(.18+R()*.3),bend=(R()-.3)*40;x.strokeStyle=rgba(gold[0],.8);x.lineWidth=1.6;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px+bend*.3,py-ht*.6,px+bend,py-ht);x.stroke();
      if(m==='wheat'){for(let j=0;j<7;j++){x.fillStyle=gold[1];x.beginPath();x.ellipse(px+bend+(j%2?3:-3),py-ht-j*6,3,5,(j%2?.5:-.5),0,7);x.fill()}}else{x.strokeStyle=rgba(gold[1],.7);x.lineWidth=5;x.beginPath();x.moveTo(px+bend,py-ht);x.quadraticCurveTo(px+bend+14,py-ht-20,px+bend+26,py-ht-12);x.stroke()}}}
    if(m==='maple'){const top=branchPts(W+20,H*.04,2.7,W*.38,14,.4);brush(x,top,18,3,'#3b2a22');
      const leaf=(px,py,r,col)=>{x.fillStyle=col;x.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,rr=k%2?r*.45:r;x.lineTo(px+Math.cos(a)*rr,py+Math.sin(a)*rr)}x.closePath();x.fill()};
      for(let k=0;k<70;k++){const p=top[2+Math.floor(R()*12)];leaf(p[0]+(R()-.5)*120,p[1]+R()*80,10+R()*12,[T.accent,'#d9762e','#c9452e','#e3a13a'][Math.floor(R()*4)])}
      const low=branchPts(-20,H*.9,-.5,W*.2,8,.5);brush(x,low,12,3,'#3b2a22');for(let k=0;k<20;k++){const p=low[2+Math.floor(R()*6)];leaf(p[0]+(R()-.5)*60,p[1]-R()*40,9+R()*8,T.accent)}}
    if(m==='pine'){const tr=branchPts(W*.06,H*1.02,-1.45,H*.95,10,.18);brush(x,tr,30,12,'#6e3f26');
      const tuft=(px,py,r)=>{for(let k=0;k<26;k++){const a=-Math.PI+R()*Math.PI;x.strokeStyle=`rgba(${25+R()*20},${60+R()*25},${45+R()*20},.85)`;x.lineWidth=1.6;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*r,py+Math.sin(a)*r*.55);x.stroke()}if(snow){x.fillStyle='rgba(255,255,255,.92)';x.beginPath();x.ellipse(px,py-r*.35,r*.9,r*.18,0,0,7);x.fill()}};
      for(let b=0;b<7;b++){const p=tr[2+b];const dir=b%2?1:-.4;const br=branchPts(p[0],p[1],dir>0?-.2:-2.8,W*(.08+R()*.1),6,.3);brush(x,br,9,3,'#5d3622');for(let k=2;k<br.length;k++)tuft(br[k][0],br[k][1],26+R()*16)}}
    return c}
  function pavilion(x,px,py,s,T,night){
    x.save();x.translate(px,py);x.scale(s,s);
    x.fillStyle=mixHex(T.near,'#000000',.35);x.beginPath();x.moveTo(-170,60);x.quadraticCurveTo(-140,-10,-80,-6);x.lineTo(90,-8);x.quadraticCurveTo(160,0,190,70);x.closePath();x.fill();
    x.fillStyle='#e9e2d2';x.fillRect(-92,-22,184,16);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(-92,-8,184,3);
    x.strokeStyle='#7a2c20';x.lineWidth=2;for(let i=-80;i<=80;i+=12){x.beginPath();x.moveTo(i,-22);x.lineTo(i,-36);x.stroke()}x.beginPath();x.moveTo(-84,-36);x.lineTo(84,-36);x.stroke();
    x.fillStyle='#a8382a';[-70,-24,24,70].forEach(c=>x.fillRect(c-4,-104,8,82));
    x.fillStyle='#5a2219';x.fillRect(-82,-112,164,10);
    const roof=(w,y,h,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(-w-26,y+6);x.quadraticCurveTo(-w*.7,y-2,-w*.35,y-h*.55);x.quadraticCurveTo(-8,y-h,0,y-h-4);x.quadraticCurveTo(8,y-h,w*.35,y-h*.55);x.quadraticCurveTo(w*.7,y-2,w+26,y+6);x.quadraticCurveTo(w*.6,y+2,0,y+4);x.quadraticCurveTo(-w*.6,y+2,-w-26,y+6);x.fill()};
    roof(112,-110,62,night?'#16202b':'#2b3430');roof(54,-168,40,night?'#16202b':'#2b3430');
    x.fillStyle=T.accent;x.beginPath();x.arc(0,-214,5,0,7);x.fill();
    if(night){x.fillStyle='rgba(255,200,110,.95)';[-48,48].forEach(c=>{x.beginPath();x.ellipse(c,-90,7,10,0,0,7);x.fill()});const g=x.createRadialGradient(0,-80,0,0,-80,140);g.addColorStop(0,'rgba(255,190,100,.35)');g.addColorStop(1,'rgba(255,190,100,0)');x.fillStyle=g;x.fillRect(-150,-220,300,260)}
    x.restore()}
  function pagoda(x,px,py,s,col){x.save();x.translate(px,py);x.scale(s,s);let y=0,w=40;x.fillStyle=col;
    for(let i=0;i<7;i++){x.fillRect(-w*.42,y-26,w*.84,26);x.beginPath();x.moveTo(-w-10,y-22);x.quadraticCurveTo(-w*.5,y-30,0,y-42);x.quadraticCurveTo(w*.5,y-30,w+10,y-22);x.closePath();x.fill();y-=40;w*=.86}
    x.fillRect(-2,y-30,4,30);x.restore()}
  /* ===== 二十四節氣各自的前景插畫（本站原創；畫在 W×H 的透明畫布上，H=W/2） ===== */
  const S=(W)=>W/2048;
  function crow(x,px,py,s,fly){x.save();x.translate(px,py);x.scale(s,s);x.fillStyle='#1d1a18';
    x.beginPath();x.ellipse(0,0,16,9,-.2,0,7);x.fill();x.beginPath();x.arc(14,-7,6,0,7);x.fill();x.beginPath();x.moveTo(19,-8);x.lineTo(27,-5);x.lineTo(19,-4);x.fill();
    x.beginPath();x.moveTo(-14,0);x.lineTo(-30,6);x.lineTo(-28,-2);x.fill();
    if(fly){x.beginPath();x.moveTo(-4,-4);x.quadraticCurveTo(-10,-34,-30,-40);x.quadraticCurveTo(-14,-18,4,-2);x.fill();x.beginPath();x.moveTo(2,-4);x.quadraticCurveTo(8,-30,26,-36);x.quadraticCurveTo(12,-14,6,0);x.fill()}
    else{x.strokeStyle='#1d1a18';x.lineWidth=2;x.beginPath();x.moveTo(-2,8);x.lineTo(-4,16);x.moveTo(4,8);x.lineTo(4,16);x.stroke()}x.restore()}
  function swallow(x,px,py,s,rot){x.save();x.translate(px,py);x.rotate(rot);x.scale(s,s);x.fillStyle='#1f2630';x.beginPath();
    x.moveTo(30,0);x.quadraticCurveTo(10,-6,-4,-4);x.quadraticCurveTo(-20,-30,-46,-40);x.quadraticCurveTo(-24,-14,-14,0);x.lineTo(-44,22);x.lineTo(-18,6);x.lineTo(-46,10);x.quadraticCurveTo(-22,4,-4,4);x.quadraticCurveTo(-18,28,-40,40);x.quadraticCurveTo(-4,22,4,5);x.quadraticCurveTo(18,6,30,0);x.fill();
    x.fillStyle='#c4442f';x.beginPath();x.arc(24,0,3,0,7);x.fill();x.restore()}
  function goose(x,px,py,s){x.save();x.translate(px,py);x.scale(s,s);x.strokeStyle='#3a3a3a';x.lineWidth=3;x.lineCap='round';x.beginPath();x.moveTo(-22,-6);x.quadraticCurveTo(-8,-2,0,4);x.quadraticCurveTo(8,-2,22,-6);x.stroke();x.restore()}
  function boat(x,px,py,s){x.save();x.translate(px,py);x.scale(s,s);x.fillStyle='#3b2c22';x.beginPath();x.moveTo(-90,0);x.quadraticCurveTo(0,26,96,-6);x.quadraticCurveTo(10,8,-90,0);x.fill();
    x.fillStyle='#2a2420';x.beginPath();x.moveTo(-10,-2);x.lineTo(4,-30);x.lineTo(14,-2);x.fill();x.beginPath();x.moveTo(-22,-30);x.lineTo(4,-46);x.lineTo(30,-30);x.closePath();x.fill();
    x.strokeStyle='#2a2420';x.lineWidth=2;x.beginPath();x.moveTo(12,-24);x.quadraticCurveTo(90,-110,170,-90);x.stroke();x.lineWidth=.8;x.beginPath();x.moveTo(170,-90);x.lineTo(172,10);x.stroke();
    x.strokeStyle='rgba(60,70,80,.35)';x.lineWidth=1.5;for(let i=0;i<4;i++){x.beginPath();x.ellipse(0,10+i*7,120+i*40,4+i*1.5,0,0,Math.PI);x.stroke()}x.restore()}
  function kite(x,px,py,s,col,W,H){x.strokeStyle='rgba(60,60,60,.5)';x.lineWidth=1;x.beginPath();x.moveTo(px,py);x.quadraticCurveTo(px-W*.05,py+H*.4,px-W*.18,H*1.02);x.stroke();
    x.save();x.translate(px,py);x.rotate(-.2);x.scale(s,s);x.fillStyle=col;x.beginPath();x.moveTo(0,-46);x.lineTo(32,0);x.lineTo(0,52);x.lineTo(-32,0);x.closePath();x.fill();
    x.strokeStyle='rgba(255,255,255,.7)';x.lineWidth=2;x.beginPath();x.moveTo(0,-46);x.lineTo(0,52);x.moveTo(-32,0);x.lineTo(32,0);x.stroke();
    x.strokeStyle=col;x.lineWidth=2;x.beginPath();x.moveTo(0,52);for(let i=1;i<7;i++)x.lineTo((i%2?10:-10),52+i*22);x.stroke();x.restore()}
  function dragonfly(x,px,py,s,rot){x.save();x.translate(px,py);x.rotate(rot);x.scale(s,s);x.fillStyle='rgba(200,225,235,.55)';x.strokeStyle='rgba(60,80,90,.6)';x.lineWidth=1;
    [[-1,-1],[-1,1],[1,-1],[1,1]].forEach(([a,b])=>{x.beginPath();x.ellipse(a*6,b*14,6,22,b*(a<0?.5:.2),0,7);x.fill();x.stroke()});
    x.fillStyle='#3b5f6b';x.fillRect(-2,-4,58,4);x.beginPath();x.arc(-4,-2,6,0,7);x.fill();x.restore()}
  function bamboo(x,px,H,s,lean,snow){const segs=7,top=-20;let y=H+20;const segH=(y-top)/segs;x.lineCap='butt';
    for(let i=0;i<segs;i++){const ny=y-segH;const ox=lean*(H-y)/H,nx=lean*(H-ny)/H;const g=x.createLinearGradient(px+ox-10*s,0,px+ox+10*s,0);g.addColorStop(0,'#4f7a45');g.addColorStop(.5,'#8fb879');g.addColorStop(1,'#46703f');
      x.strokeStyle=g;x.lineWidth=18*s;x.beginPath();x.moveTo(px+ox,y);x.lineTo(px+nx,ny+4);x.stroke();x.strokeStyle='#36592f';x.lineWidth=3*s;x.beginPath();x.moveTo(px+nx-11*s,ny+4);x.lineTo(px+nx+11*s,ny+4);x.stroke();
      if(i>1){const dir=i%2?1:-1;for(let k=0;k<4;k++){x.save();x.translate(px+nx,ny+6);x.rotate(dir*(.5+k*.25)+(R()-.5)*.3);x.fillStyle=`rgba(${50+R()*20},${100+R()*30},${55+R()*15},.9)`;x.beginPath();x.ellipse(dir*40*s,0,42*s,7*s,0,0,7);x.fill();
        if(snow){x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.ellipse(dir*40*s,-4*s,30*s,3*s,0,0,7);x.fill()}x.restore()}}y=ny}}
  function bigLeaf(x,px,py,len,wid,rot,col,ribs,torn){x.save();x.translate(px,py);x.rotate(rot);x.fillStyle=col;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(len*.4,-wid,len,0);x.quadraticCurveTo(len*.4,wid,0,0);x.fill();
    x.strokeStyle='rgba(255,255,255,.28)';x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(len,0);x.stroke();x.lineWidth=1;
    for(let i=1;i<ribs;i++){const t=i/ribs;x.beginPath();x.moveTo(len*t,0);x.lineTo(len*t+len*.06,-wid*Math.sin(Math.PI*t)*.9);x.moveTo(len*t,0);x.lineTo(len*t+len*.06,wid*Math.sin(Math.PI*t)*.9);x.stroke()}
    if(torn){x.globalCompositeOperation='destination-out';for(let i=0;i<torn;i++){const t=.2+R()*.7;x.fillRect(len*t,-wid,3,wid*.8)}x.globalCompositeOperation='source-over'}x.restore()}
  function flower(x,px,py,r,n,col,inner,center){for(let k=0;k<n;k++){const a=k/n*Math.PI*2+R()*.2;x.save();x.translate(px,py);x.rotate(a);x.fillStyle=k%2?col:inner;x.beginPath();x.ellipse(r*.55,0,r*.55,r*.16,0,0,7);x.fill();x.restore()}x.fillStyle=center;x.beginPath();x.arc(px,py,r*.18,0,7);x.fill()}
  function peony(x,px,py,r){for(let l=0;l<4;l++){const rr=r*(1-l*.2),n=9-l;for(let k=0;k<n;k++){const a=k/n*Math.PI*2+l*.4;x.fillStyle=l%2?'#e98aa0':'#d9617f';x.beginPath();x.ellipse(px+Math.cos(a)*rr*.45,py+Math.sin(a)*rr*.35,rr*.42,rr*.3,a,0,7);x.fill()}}x.fillStyle='#f4d36b';x.beginPath();x.arc(px,py,r*.12,0,7);x.fill()}
  function leafSpray(x,px,py,n,len,col){for(let k=0;k<n;k++){const a=-Math.PI*.9+R()*Math.PI*.8;bigLeaf(x,px,py,len*(.6+R()*.5),len*.22,a,col,4,0)}}
  function scene(i,W,H,T,snowy){
    const c=cv(W,H),x=c.getContext('2d');seed(100+i);const s=S(W);
    const sub=m=>{const k=motif(W,H,{...T,motif:m},snowy);x.drawImage(k,0,0)};
    switch(i){
    case 0:{sub('plum');[[.3,.34],[.36,.3],[.22,.5]].forEach(([a,b],k)=>crow(x,W*a,H*b,s*1.3,k===0));break}
    case 1:{sub('pine');boat(x,W*.42,H*.92,s*1.2);break}
    case 2:{for(let b=0;b<4;b++){const st=branchPts(-20,H*(.05+b*.06),.2+b*.15,W*(.35+R()*.15),16,.25);x.strokeStyle='#5b7f3e';x.lineWidth=3*s;x.beginPath();st.forEach((p,k)=>k?x.lineTo(...p):x.moveTo(...p));x.stroke();
        for(let k=3;k<st.length;k+=2){flower(x,st[k][0],st[k][1]+6*s,16*s,6,'#f2c230','#f7d75c','#d98a1a');x.fillStyle='#6f9a4a';x.beginPath();x.ellipse(st[k][0]-10*s,st[k][1]-8*s,8*s,3*s,.6,0,7);x.fill()}}break}
    case 3:{sub('reed');x.strokeStyle='rgba(70,110,120,.35)';x.lineWidth=1.5*s;for(let k=0;k<9;k++){const px=W*(.1+R()*.6),py=H*(.84+R()*.12);for(let j=1;j<4;j++){x.beginPath();x.ellipse(px,py,j*26*s,j*6*s,0,0,7);x.stroke()}}
        [[.32,.9],[.5,.94]].forEach(([a,b])=>{x.save();x.translate(W*a,H*b);x.scale(s,s);x.fillStyle='rgba(70,90,100,.5)';x.beginPath();x.ellipse(0,0,40,12,0,0,7);x.fill();x.beginPath();x.moveTo(-36,0);x.lineTo(-60,-14);x.lineTo(-60,14);x.fill();x.restore()});break}
    case 4:{sub('peach');break}
    case 5:{[[.18,.22,-.2],[.27,.3,.1],[.36,.18,-.3],[.12,.4,.2]].forEach(([a,b,r])=>swallow(x,W*a,H*b,s*1.1,r));kite(x,W*.5,H*.16,s*1.3,'#c9463a',W,H);break}
    case 6:{sub('willow');break}
    case 7:{for(let r=0;r<6;r++){const y0=H*(.72+r*.06);x.fillStyle=r%2?'#6f9e5c':'#5e8f4f';x.beginPath();x.moveTo(W*.45,y0);x.quadraticCurveTo(W*.75,y0-H*.04,W*1.02,y0+H*.01);x.lineTo(W*1.02,y0+H*.06);x.quadraticCurveTo(W*.75,y0+H*.02,W*.45,y0+H*.06);x.fill();
        x.fillStyle='rgba(40,80,40,.5)';for(let k=0;k<40;k++){x.beginPath();x.arc(W*(.47+k*.0135),y0+H*.02-Math.sin(k/40*Math.PI)*H*.02,4*s,0,7);x.fill()}}
        leafSpray(x,W*.02,H*1.0,14,160*s,'#4e7b45');peony(x,W*.12,H*.7,90*s);peony(x,W*.24,H*.82,70*s);peony(x,W*.05,H*.5,60*s);break}
    case 8:{for(let k=0;k<8;k++){const px=W*(.02+R()*.45),py=H*(.8+R()*.18),r=W*(.04+R()*.05);const g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'#6fa35f');g.addColorStop(1,'#356b40');x.fillStyle=g;x.beginPath();x.ellipse(px,py,r,r*.3,(R()-.5)*.2,0,7);x.fill()}
        [[.15,.6],[.08,.66]].forEach(([a,b])=>{x.strokeStyle='#3d6b3f';x.lineWidth=4*s;x.beginPath();x.moveTo(W*a,H*b);x.lineTo(W*a+10*s,H);x.stroke();const g=x.createRadialGradient(W*a,H*b,0,W*a,H*b,60*s);g.addColorStop(0,'#7fb26a');g.addColorStop(1,'#3e7547');x.fillStyle=g;x.beginPath();x.ellipse(W*a,H*b,60*s,22*s,-.1,0,7);x.fill()});
        dragonfly(x,W*.3,H*.42,s*1.4,-.3);dragonfly(x,W*.42,H*.3,s,.4);break}
    case 9:{sub('wheat');[[.12,.55],[.2,.62],[.3,.58]].forEach(([a,b])=>{x.save();x.translate(W*a,H*b);x.scale(s,s);x.fillStyle='#7b5a3a';x.beginPath();x.ellipse(0,0,16,11,0,0,7);x.fill();x.beginPath();x.arc(12,-8,8,0,7);x.fill();x.fillStyle='#e9dcc6';x.beginPath();x.ellipse(-2,4,10,5,0,0,7);x.fill();x.fillStyle='#222';x.beginPath();x.arc(15,-9,1.8,0,7);x.fill();x.beginPath();x.moveTo(19,-8);x.lineTo(25,-6);x.lineTo(19,-5);x.fill();x.restore()});break}
    case 10:{for(let r=0;r<5;r++){const y0=H*(.7+r*.065);x.fillStyle=`rgba(${190-r*8},${215-r*6},${210-r*6},.85)`;x.beginPath();x.moveTo(-10,y0);x.quadraticCurveTo(W*.5,y0-H*.05,W+10,y0+H*.02);x.lineTo(W+10,y0+H*.05);x.quadraticCurveTo(W*.5,y0,-10,y0+H*.05);x.fill();
        x.strokeStyle='#5d9a4c';x.lineWidth=2.2*s;for(let k=0;k<90;k++){const px=k/90*W,py=y0+H*.03-Math.sin(k/90*Math.PI)*H*.045;x.beginPath();x.moveTo(px,py);x.lineTo(px-4*s,py-14*s);x.moveTo(px,py);x.lineTo(px+5*s,py-12*s);x.stroke()}}
        x.save();x.translate(W*.3,H*.78);x.scale(s*1.3,s*1.3);x.fillStyle='#3b3a2e';x.beginPath();x.moveTo(-34,-38);x.lineTo(0,-58);x.lineTo(34,-38);x.closePath();x.fill();x.fillStyle='#4b5d6a';x.fillRect(-10,-38,20,34);x.restore();break}
    case 11:{sub('lotus');break}
    case 12:{[.03,.08,.14,.2].forEach((a,k)=>bamboo(x,W*a,H,s*(1.2-k*.12),(k%2?-1:1)*30*s,false));x.fillStyle='rgba(120,160,100,.6)';for(let k=0;k<14;k++){x.save();x.translate(W*(.25+R()*.3),H*(.2+R()*.5));x.rotate(R()*3);x.beginPath();x.ellipse(0,0,24*s,5*s,0,0,7);x.fill();x.restore()}break}
    case 13:{[[-.02,1.02,-.9],[.02,1.02,-.55],[.1,1.02,-1.25],[-.02,.8,-.25]].forEach(([a,b,r])=>bigLeaf(x,W*a,H*b,W*.32,W*.06,r,'#3f7f47',14,6));
        x.save();x.translate(W*.36,H*.48);x.scale(s,s);x.fillStyle='#3a2e22';x.beginPath();x.ellipse(0,0,18,8,-.3,0,7);x.fill();x.fillStyle='rgba(200,220,220,.6)';x.beginPath();x.ellipse(-4,-8,22,6,-.5,0,7);x.fill();x.restore();break}
    case 14:{const br=branchPts(-20,H*.12,.25,W*.3,10,.3);brush(x,br,20*s,4*s,'#5a4632');
        const tung=(px,py,r,rot,col)=>{x.save();x.translate(px,py);x.rotate(rot);x.fillStyle=col;x.beginPath();x.moveTo(0,r*.9);x.bezierCurveTo(-r*1.2,r*.2,-r*.9,-r*.9,0,-r*.4);x.bezierCurveTo(r*.9,-r*.9,r*1.2,r*.2,0,r*.9);x.fill();x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=1.5;x.beginPath();x.moveTo(0,r*.9);x.lineTo(0,-r*.3);x.stroke();x.restore()};
        for(let k=3;k<br.length;k+=2)tung(br[k][0],br[k][1]+40*s,60*s,R()-.5,'#6a8f45');tung(W*.33,H*.45,54*s,.8,'#b8963a');tung(W*.42,H*.68,46*s,-.6,'#c99d3b');tung(W*.26,H*.8,40*s,2.2,'#a88a3f');break}
    case 15:{for(let k=0;k<9;k++){const px=W*(.03+R()*.4),top=H*(.45+R()*.3),bend=(R()-.5)*60*s;x.strokeStyle='#7a6b46';x.lineWidth=4*s;x.beginPath();x.moveTo(px,H);x.quadraticCurveTo(px+bend,top+H*.2,px+bend*1.4,top);x.stroke();
        if(k%3){x.save();x.translate(px+bend*1.4,top);x.rotate(.3+(R()-.5));x.fillStyle='#8c7a4a';x.beginPath();x.moveTo(-26*s,0);x.lineTo(26*s,0);x.lineTo(14*s,-30*s);x.lineTo(-14*s,-30*s);x.closePath();x.fill();x.fillStyle='#5a4b2c';for(let j=0;j<5;j++){x.beginPath();x.arc((-14+j*7)*s,-28*s,3*s,0,7);x.fill()}x.restore()}
        else{x.fillStyle='rgba(120,110,70,.75)';x.beginPath();x.ellipse(px+bend*1.4,top,60*s,18*s,-.3,0,Math.PI*1.4);x.fill()}}break}
    case 16:{sub('reed');[[.2,.18],[.25,.22],[.3,.26],[.15,.22],[.1,.26],[.35,.3]].forEach(([a,b])=>goose(x,W*a,H*b,s*1.1));break}
    case 17:{const br=branchPts(-20,H*.2,.1,W*.36,12,.3);brush(x,br,18*s,4*s,'#4a3a2c');for(let k=2;k<br.length;k++){for(let j=0;j<4;j++)bigLeaf(x,br[k][0],br[k][1],60*s,14*s,(j-1.5)*.7+(R()-.5)*.4+.6,'#2f5a3e',4,0);
        for(let j=0;j<6;j++){x.fillStyle=['#f0a13a','#f4b84e','#e88f2a'][j%3];x.beginPath();x.arc(br[k][0]+(R()-.5)*30*s,br[k][1]+(R()-.2)*24*s,4.5*s,0,7);x.fill()}}break}
    case 18:{leafSpray(x,W*.03,H*1.0,16,150*s,'#4c6f45');[[.08,.72,72,'#f0c040'],[.18,.8,60,'#f7f2e3'],[.03,.55,56,'#e0943a'],[.27,.88,48,'#f0c040']].forEach(([a,b,r,col])=>flower(x,W*a,H*b,r*s,34,col,col,'#9a6a1a'));break}
    case 19:{sub('maple');break}
    case 20:{const br=branchPts(-20,H*.08,.35,W*.4,14,.35);brush(x,br,22*s,4*s,'#3f2e24');for(let k=2;k<br.length;k++){const b2=branchPts(br[k][0],br[k][1],.6+R()*1.4,W*.05,4,.4);brush(x,b2,6*s,2*s,'#3f2e24');
        if(k%2){const [px,py]=b2[b2.length-1];x.fillStyle='#e8762b';x.beginPath();x.arc(px,py+24*s,22*s,0,7);x.fill();x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.arc(px-7*s,py+17*s,6*s,0,7);x.fill();x.fillStyle='#4b5a2e';x.beginPath();x.ellipse(px,py+4*s,12*s,5*s,0,0,7);x.fill()}}break}
    case 21:{leafSpray(x,W*.03,H*1.0,18,130*s,'#24503a');[[.08,.7],[.18,.86],[.04,.52],[.24,.62]].forEach(([a,b])=>{flower(x,W*a,H*b,46*s,10,'#c8303c','#d9474f','#f1cf55');x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.ellipse(W*a,H*b-30*s,30*s,6*s,0,0,7);x.fill()});break}
    case 22:{const tree=(x0,y0,a,len,d)=>{if(d<0||len<8*s)return;const x1=x0+Math.cos(a)*len,y1=y0+Math.sin(a)*len;x.strokeStyle='#3a332e';x.lineWidth=Math.max(1.5,d*3.2*s);x.beginPath();x.moveTo(x0,y0);x.lineTo(x1,y1);x.stroke();
          x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=Math.max(1,d*1.6*s);x.beginPath();x.moveTo(x0,y0-d*1.5*s);x.lineTo(x1,y1-d*1.5*s);x.stroke();tree(x1,y1,a-.35-R()*.3,len*.72,d-1);tree(x1,y1,a+.3+R()*.3,len*.68,d-1)};
        tree(W*.08,H*1.02,-1.5,H*.3,6);tree(W*.2,H*1.02,-1.65,H*.22,5);boat(x,W*.4,H*.95,s);break}
    case 23:{const br=branchPts(-20,H*.95,-.75,W*.4,14,.4);brush(x,br,24*s,5*s,'#2b231f');let n=0;
        for(let b=0;b<4;b++){const p=br[3+b*2];const b2=branchPts(p[0],p[1],-1.2+R()*1.2,W*.1,6,.5);brush(x,b2,7*s,2*s,'#2b231f');for(let k=2;k<b2.length;k++){const px=b2[k][0],py=b2[k][1];n++;
          if(n%3===0){blossom(x,px,py,14*s,'#c23b3b','#f3d36b')}else{x.strokeStyle='#c23b3b';x.lineWidth=1.6*s;for(let q=0;q<5;q++){const a=q*1.2566;x.beginPath();x.ellipse(px+Math.cos(a)*7*s,py+Math.sin(a)*7*s,7*s,5.5*s,a,0,7);x.stroke()}}}}break}
    }
    if(snowy&&[0,1,21,22,23].includes(i)){x.fillStyle='rgba(255,255,255,.85)';for(let k=0;k<60;k++){x.beginPath();x.arc(R()*W,R()*H,(1+R()*2.5)*s*2,0,7);x.fill()}}
    return c}
  return{mountain,sky,mist,motif,scene,pavilion,pagoda,cv};
})();

const Hero=(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)'),small=matchMedia('(max-width: 760px)');
  let T3,R,scene,cam,planes=[],parts=null,flash=null,term=null,running=false,visible=true,t=0,last=0,mx=0,my=0,sy=0,view='today',twTarget=0,tw=0;
  const W=()=>small.matches?1024:2048;
  function tex(c){const t=new T3.CanvasTexture(c);t.anisotropy=4;t.minFilter=T3.LinearFilter;return t}
  function plane(c,D,yOff,hFrac,name,op=1){const vh=2*D*Math.tan(20*Math.PI/180);const h=vh*hFrac,w=h*c.width/c.height;
    const m=new T3.Mesh(new T3.PlaneGeometry(w,h),new T3.MeshBasicMaterial({map:tex(c),transparent:true,depthWrite:false,opacity:op}));m.position.set(0,yOff*vh,-D);m.userData={D,name};scene.add(m);planes.push(m);return m}
  function clear(){planes.forEach(p=>{scene.remove(p);p.geometry.dispose();p.material.map&&p.material.map.dispose();p.material.dispose()});planes=[];if(parts){scene.remove(parts.obj);parts.obj.geometry.dispose();parts=null}}
  function paintFallback(cs){const f=document.getElementById('fallback');if(!f)return;const ctx=f.getContext('2d');f.width=1600;f.height=900;cs.forEach(([c,y,h])=>ctx.drawImage(c,0,0,c.width,c.height,-200,y*900,2000,h*900))}
  function build(i){
    const T=THEMES[i],w=W(),night=!!T.night;const cs=[];
    const skyC=Paint.sky(w/2,w/4,T);
    const farC=Paint.mountain(w,w/4,T.far,mixHex(T.far,'#1a2226',.35),{seed:i*3+1,amp:.55,base:.62,strokes:300,snow:T.snowcap});
    const midC=Paint.mountain(w,w/4,T.mid,mixHex(T.mid,'#0e1614',.45),{seed:i*3+2,amp:.5,base:.68,strokes:600,snow:T.snowcap,trees:night?0:40});
    const nearC=Paint.mountain(w,w/4,T.near,mixHex(T.near,'#070b0a',.45),{seed:i*3+3,amp:.42,base:.78,strokes:900,snow:T.snowcap&&T.d>=.9,trees:70});
    const nx=nearC.c.getContext('2d');const px=w*.6;Paint.pavilion(nx,px,nearC.yf(px)+w*.012,w/2048*1.05,T,night);
    const mistCol=night?mixHex(T.sky[1],'#000000',.2):T.sky[1];
    const motifC=Paint.scene(i,w,w/2,T,['snow'].includes(T.w)&&T.d>.4||T.snowcap);
    if(R){clear();
      plane(skyC,320,.02,1.35,'sky');plane(farC.c,230,-.02,.62,'far');plane(Paint.mist(w,w/4,mistCol,.75),190,-.06,.5,'mist');
      plane(midC.c,150,-.1,.62,'mid');plane(Paint.mist(w,w/4,mistCol,.65),115,-.16,.45,'mist');
      plane(nearC.c,85,-.2,.62,'near');plane(Paint.mist(w,w/4,mistCol,.55),60,-.34,.4,'mist');
      plane(motifC,32,-.06,1.12,'motif');
      particles(T);
      if(T.thunder){flash=new T3.Mesh(new T3.PlaneGeometry(400,200),new T3.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));flash.position.z=-300;scene.add(flash);planes.push(flash)}else flash=null;
    }else{paintFallback([[skyC,-.1,1.1],[farC.c,.14,.5],[midC.c,.26,.5],[nearC.c,.4,.5],[motifC,0,1]])}
  }
  function dot(col){const c=Paint.cv(64,64),x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,30);g.addColorStop(0,col);g.addColorStop(.5,col.replace(/[\d.]+\)$/,'0.5)'));g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return tex(c)}
  function particles(T){
    if(T.w==='none'||reduce.matches&&T.w!=='dew')return;
    const n=Math.round((small.matches?260:700)*(T.d||.5)),g=new T3.BufferGeometry(),pos=new Float32Array(n*3),vel=new Float32Array(n*3);
    for(let k=0;k<n;k++){pos[k*3]=(Math.random()-.5)*90;pos[k*3+1]=(Math.random()-.3)*40;pos[k*3+2]=-8-Math.random()*70;vel[k*3]=(Math.random()-.5)*.6;vel[k*3+1]=-(.6+Math.random()*1.2);vel[k*3+2]=0}
    const cfg={snow:['rgba(255,255,255,1)',.55,1],rain:['rgba(200,215,225,.9)',.28,8],petal:['rgba(244,170,186,1)',.6,.5],leaf:[`rgba(${hex(T.accent).join(',')},1)`,.75,.7],firefly:['rgba(255,225,120,1)',.7,.05],dew:['rgba(230,245,255,1)',.35,0]}[T.w];
    if(T.w==='rain')for(let k=0;k<n;k++)vel[k*3+1]=-(14+Math.random()*8);
    if(T.w==='firefly')for(let k=0;k<n;k++){pos[k*3+1]=-12+Math.random()*14;vel[k*3+1]=(Math.random()-.5)*.4}
    if(T.w==='dew')for(let k=0;k<n;k++){pos[k*3+1]=-14+Math.random()*8}
    g.setAttribute('position',new T3.BufferAttribute(pos,3));
    const m=new T3.PointsMaterial({map:dot(cfg[0]),size:cfg[1]*(T.w==='rain'?.6:1),transparent:true,depthWrite:false,blending:T.w==='firefly'?T3.AdditiveBlending:T3.NormalBlending,sizeAttenuation:true});
    const obj=new T3.Points(g,m);scene.add(obj);parts={obj,pos,vel,n,type:T.w,speed:cfg[2]};
  }
  function step(dt){
    if(parts){const{pos,vel,n,type,speed}=parts;
      for(let k=0;k<n;k++){const i=k*3;if(type==='firefly'){pos[i]+=Math.sin(t*.7+k)*dt*.4;pos[i+1]+=Math.cos(t*.5+k*1.3)*dt*.3}else if(type!=='dew'){pos[i]+=(vel[i]+Math.sin(t*.6+k)*.3*speed)*dt;pos[i+1]+=vel[i+1]*dt*(type==='rain'?1:speed);if(pos[i+1]<-22){pos[i+1]=24;pos[i]=(Math.random()-.5)*90}}}
      parts.obj.geometry.attributes.position.needsUpdate=true;
      if(type==='firefly'||type==='dew')parts.obj.material.opacity=.55+.45*Math.sin(t*(type==='dew'?1.5:3))}
    if(flash){flash.material.opacity=Math.max(0,flash.material.opacity-dt*2);if(Math.random()<dt*.08)flash.material.opacity=.5}
    planes.forEach(p=>{if(p.userData.name==='mist')p.position.x=Math.sin(t*.05+p.userData.D)*6})
  }
  function camUpdate(){const k=1-Math.pow(.04,1/60);tw+=(twTarget-tw)*k;
    cam.position.set(mx*2.2,my*1.2-sy*0.012-tw*4,0);cam.lookAt(mx*.6,-sy*0.01-tw*4,-100)}
  function render(){if(!R)return;camUpdate();R.render(scene,cam)}
  function tick(now){if(!running)return;const dt=Math.min(.05,(now-(last||now))/1000);last=now;if(visible&&!document.hidden){t+=dt;step(dt);render()}requestAnimationFrame(tick)}
  function size(){if(!R)return;const st=document.getElementById('stage');const w=st.clientWidth,h=st.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();render()}
  function init(three){
    T3=three;try{R=new T3.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,alpha:false,powerPreference:'low-power'});R.setPixelRatio(Math.min(devicePixelRatio||1,small.matches?1.5:1.75))}catch(e){R=null;return false}
    scene=new T3.Scene();cam=new T3.PerspectiveCamera(40,1,.1,800);
    document.body.classList.add("gl");if(term!=null)build(term);
    new ResizeObserver(size).observe(document.getElementById('stage'));size();
    new IntersectionObserver(es=>{visible=es[0].isIntersecting}).observe(document.getElementById('stage'));
    addEventListener('pointermove',e=>{mx=(e.clientX/innerWidth-.5);my=-(e.clientY/innerHeight-.5);if(reduce.matches){mx=my=0}},{passive:true});
    addEventListener('scroll',()=>{sy=Math.min(scrollY,900);if(!running)render()},{passive:true});
    if(!reduce.matches){running=true;requestAnimationFrame(tick)}else render();
    return true}
  return{init,setTerm(i){if(i===term)return;term=i;if(!T3){build(i);return}build(i);render()},setView(v){view=v;twTarget=v==='today'?0:1;if(!running)render()},get ok(){return!!R}};
})();

/* 手機版：把山水舞台貼齊節氣卡，讓圖片成為卡片背景 */
(()=>{const mq=matchMedia('(max-width:860px)');const st=document.getElementById('stage');
  function fit(){const card=document.querySelector('.herocard');const on=mq.matches&&document.body.dataset.view==='today'&&card;
    document.body.classList.toggle('cardstage',!!on);
    if(!on){st.style.top=st.style.left=st.style.width=st.style.height='';return}
    const r=card.getBoundingClientRect(),b=document.body.getBoundingClientRect();
    st.style.top=(r.top-b.top)+'px';st.style.left=(r.left-b.left)+'px';st.style.width=r.width+'px';st.style.height=r.height+'px'}
  let q=0;const later=()=>{cancelAnimationFrame(q);q=requestAnimationFrame(fit)};
  addEventListener('resize',later);addEventListener('hashchange',()=>setTimeout(fit,0));mq.addEventListener&&mq.addEventListener('change',later);
  const go=()=>{const card=document.querySelector('.herocard');if(card)new ResizeObserver(later).observe(card);fit();setTimeout(fit,400)};
  document.readyState==='loading'?addEventListener('DOMContentLoaded',go):go()})();
