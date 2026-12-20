/* ===== 3D 人體穴位模型：與「3D 人體穴位圖」共用同一個有五官的人體與穴位資料（位置為示意） ===== */
const CODE={百會:'GV20',太陽:'EX-HN5',攢竹:'BL2',風池:'GB20',肩井:'GB21',後谿:'SI3',合谷:'LI4',外關:'TE5',內關:'PC6',神門:'HT7',中脘:'CV12',腎俞:'BL23',足三里:'ST36',委中:'BL40',承山:'BL57',三陰交:'SP6',太衝:'LR3',湧泉:'KI1'};
const Body3D=(()=>{
  let mk=1,T,R,scene,cam,fig,mesh,mat,markers={},sel=null,selSide='L',coach=null,cur='meridian',emphs={},anim=null,chLine=null,on=false,inited=false,loaded=false,yaw=.35,pitch=.05,zoom=1,drag=null,raf=0,rings=[],emph=null,labels={},idle=0,ATL=null,MER={};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let cp,cl,fromP,fromL,gp,gl,tw=1;
  const V=a=>new T.Vector3(a[0],a[1],a[2]);
  const site=(n,side)=>{const p=ATL[CODE[n]];side=side||(n===sel?selSide:'L');return p.sites.find(s=>s.side===side)||p.sites.find(s=>s.side==='L')||p.sites[0]};
  // 三個地方共用同一個 3D 畫面：經絡頁、不舒服小幫手、按摩教練。切換時把畫布搬過去
  const HOSTS={meridian:['meridianBody','b3panel'],coach:['rt3dBox',null]};
  const panelEl=()=>HOSTS[cur][1]&&document.getElementById(HOSTS[cur][1]);
  function mount(name){if(!HOSTS[name]||!R)return;const box=document.getElementById(HOSTS[name][0]);if(!box)return;const lab=document.getElementById('b3labels');
    const cap=document.getElementById('b3cap');if(R.domElement.parentNode!==box){box.prepend(R.domElement);box.prepend(lab);box.prepend(cap)}
    if(cur!==name){cur=name;emph=emphs[name]||null;if(loaded){overview()}}}
  const DIST={head:.62,neck:.78,trunk:1.05,upper:.72,lower:.9};
  async function loadAll(){
    const [mj,aj]=await Promise.all([fetch('body.json').then(r=>r.json()),fetch('atlas.json').then(r=>r.json())]);
    ATL={};aj.acupoints.forEach(p=>ATL[p.code]=p);aj.meridians.forEach(m=>MER[m.id]=m);
    const b64=s=>{const bin=atob(s),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u};
    const q=new Uint16Array(mj.nv*4),idx=new Uint32Array(mj.ni);
    let D=typeof MeshoptDecoder!=='undefined'?MeshoptDecoder:null;
    try{await D.ready;D.decodeVertexBuffer(new Uint8Array(q.buffer),mj.nv,8,b64(mj.vb));D.decodeIndexBuffer(new Uint8Array(idx.buffer),mj.ni,4,b64(mj.ib))}
    catch(e){MeshoptRef.decodeVertexBuffer(new Uint8Array(q.buffer),mj.nv,8,b64(mj.vb));MeshoptRef.decodeIndexBuffer(new Uint8Array(idx.buffer),mj.ni,4,b64(mj.ib))}
    const pos=new Float32Array(mj.nv*3);for(let i=0;i<mj.nv;i++)for(let k=0;k<3;k++)pos[i*3+k]=mj.min[k]+q[i*4+k]/65535*(mj.max[k]-mj.min[k]);
    const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(idx,1));g.computeVertexNormals();return g}
  function build(geo){
    scene=new T.Scene();cam=new T.PerspectiveCamera(30,1,.02,30);
    mat=new T.ShaderMaterial({transparent:true,uniforms:{uRim:{value:new T.Color('#8EC9C1')},uTop:{value:new T.Color('#FBFAF7')},uBot:{value:new T.Color('#D9DEDB')}},
      vertexShader:'varying vec3 vN;varying vec3 vW;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vW=normalize(mat3(modelMatrix)*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vP=mv.xyz;gl_Position=projectionMatrix*mv;}',
      fragmentShader:'uniform vec3 uRim;uniform vec3 uTop;uniform vec3 uBot;varying vec3 vN;varying vec3 vW;varying vec3 vP;void main(){vec3 N=normalize(vN),V=normalize(-vP),L=normalize(vec3(.45,.6,.75));vec3 base=mix(uBot,uTop,.5+.5*vW.y);float wrap=max((dot(N,L)+.4)/1.4,0.);vec3 col=base*(.74+.28*wrap);col+=vec3(1.)*pow(max(dot(N,normalize(L+V)),0.),36.)*.1;float rim=pow(1.-max(dot(N,V),0.),2.6);col=mix(col,uRim,rim*.42);gl_FragColor=vec4(col,mix(.93,.99,rim));}'});
    fig=new T.Group();scene.add(fig);mesh=new T.Mesh(geo,mat);mesh.renderOrder=1;fig.add(mesh);
    const sh=Paint.cv(256,256),sx=sh.getContext('2d');const g=sx.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(30,50,45,.22)');g.addColorStop(1,'rgba(30,50,45,0)');sx.fillStyle=g;sx.fillRect(0,0,256,256);
    const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(sh),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.001;fig.add(shadow);
    const Z=new T.Vector3(0,0,1),ring=new T.CircleGeometry(1,32),dot=new T.SphereGeometry(1,16,12);
    Object.keys(CODE).forEach(n=>{const s=site(n),col=MER[ATL[CODE[n]].meridian].color;const grp=new T.Group();grp.position.copy(V(s.position));grp.quaternion.setFromUnitVectors(Z,V(s.normal).normalize());
      const w=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false}));w.scale.setScalar(.0075);w.position.z=.0008;w.renderOrder=3;
      const d=new T.Mesh(dot,new T.MeshBasicMaterial({color:col,transparent:true}));d.scale.setScalar(.0048);d.renderOrder=4;
      const hit=new T.Mesh(new T.SphereGeometry(.02,8,6),new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));hit.userData.n=n;
      // 被身體擋住時（例如手臂內側、腿內側）仍透出淡淡的點，讓位置看得到
      const gh=new T.Mesh(dot,new T.MeshBasicMaterial({color:col,transparent:true,opacity:.45,depthTest:false,depthWrite:false}));gh.scale.setScalar(.0048);gh.renderOrder=9;
      const gr=new T.Mesh(new T.RingGeometry(.0062,.0078,24),new T.MeshBasicMaterial({color:col,transparent:true,opacity:.5,depthTest:false,depthWrite:false,side:T.DoubleSide}));gr.renderOrder=9;
      grp.add(w,d,gh,gr,hit);fig.add(grp);markers[n]={grp,d,w,gh,gr,hit,col}});
    for(let i=0;i<2;i++){const r=new T.Mesh(new T.RingGeometry(.82,1,48),new T.MeshBasicMaterial({color:0xD2553F,transparent:true,depthWrite:false,side:T.DoubleSide}));r.renderOrder=5;r.visible=false;fig.add(r);rings.push(r)}
    cp=new T.Vector3();cl=new T.Vector3(0,.9,0);overviewCam(true)}
  function overviewCam(snap){const asp=R&&R.domElement.clientHeight?R.domElement.clientWidth/R.domElement.clientHeight:1;const d=4.1/zoom*(asp<1?Math.pow(1/asp,.35):1);const p=new T.Vector3(Math.sin(yaw)*Math.cos(pitch)*d,.9+Math.sin(pitch)*d,Math.cos(yaw)*Math.cos(pitch)*d);goTo(p,new T.Vector3(0,.86,0),snap)}
  function goTo(p,l,snap){fromP=cp.clone();fromL=cl.clone();gp=p.clone();gl=l.clone();if(snap||reduce.matches){cp.copy(gp);cl.copy(gl);tw=1}else tw=0;kick()}
  function size(){if(!R)return;const c=R.domElement,w=c.clientWidth,h=c.clientHeight;placeCap();if(!w||!h)return;R.setSize(w,h,false);cam&&(cam.aspect=w/h,cam.updateProjectionMatrix());kick()}
  function placeLabels(){const r=R.domElement.getBoundingClientRect();const L=Object.entries(labels).map(([n,el])=>{const p=V(site(n).position).applyMatrix4(fig.matrixWorld).project(cam);return{el,vis:p.z<1&&Math.abs(p.x)<1.05&&Math.abs(p.y)<1.05,x:(p.x*.5+.5)*r.width,y:(-p.y*.5+.5)*r.height,w:el.offsetWidth||48}}).sort((a,b)=>a.y-b.y);
    // 名稱標籤太靠近時往下錯開，避免疊在一起
    L.forEach((a,i)=>{for(let j=0;j<i;j++){const b=L[j];if(b.vis&&Math.abs(a.x-b.x)<(a.w+b.w)/2&&a.y-b.y<26)a.y=b.y+26}a.el.style.opacity=a.vis?1:0;a.el.style.transform=`translate(${a.x}px,${a.y}px)`})}
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
  function loop(now){raf=0;if(!loaded)return;let more=false;const dt=Math.min(.1,(now-(loop.last||now))/1000);loop.last=now;
    if(tw<1){tw=Math.min(1,tw+dt/1.2);const k=ease(tw);
      // 以球座標插值，鏡頭繞著目標走，不穿過人體
      const a=new T.Spherical().setFromVector3(fromP.clone().sub(fromL)),b=new T.Spherical().setFromVector3(gp.clone().sub(gl));let dth=b.theta-a.theta;if(dth>Math.PI)dth-=Math.PI*2;if(dth<-Math.PI)dth+=Math.PI*2;
      cl.lerpVectors(fromL,gl,k);cp.copy(cl).add(new T.Vector3().setFromSpherical(new T.Spherical(a.radius+(b.radius-a.radius)*k,a.phi+(b.phi-a.phi)*k,a.theta+dth*k)));more=true}
    if(sel&&!reduce.matches){const s=site(sel);rings.forEach((r,i)=>{r.position.copy(V(s.position));r.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),V(s.normal).normalize());const ph=((now/1600)+i*.5)%1;r.scale.setScalar(.007+ph*.019);r.material.opacity=(1-ph)*.85});more=true;
      if(anim&&tw>=1){const t=((now-anim.t0)/1000)%4;const u=Math.min(1,Math.max(0,t/2.6));const e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;anim.finger.position.copy(anim.curve.getPointAt(e));const st=e<.15?0:e<.99?1:2;
        if(st!==anim.st){anim.st=st;const pe=panelEl();pe&&pe.querySelectorAll('.b3steps li').forEach((li,j)=>li.classList.toggle('on',j<=st));capStep(st)}}
      if(coach){const s=site(sel),P=V(s.position),N=V(s.normal).normalize();
        // 按摩示範：指尖往穴位壓下、停住、放開，一輪 3 秒
        const t=coach.paused?2.9:((now-coach.t0)/1000)%3,k=t<.45?t/.45:t<2.4?1:t<3?1-(t-2.4)/.6:0,e=k*k*(3-2*k);
        coach.finger.position.copy(P).addScaledVector(N,.026-.022*e);coach.finger.scale.setScalar(1.6*(1+.18*e));
        const ph=t>=.45&&t<2.4?'按住':'放鬆';if(ph!==coach.ph){coach.ph=ph;Body3D.onPress&&Body3D.onPress(coach.paused?'':ph)}
        rings.forEach((r,i)=>{r.material.opacity*=coach.paused?.3:(.35+.65*e)})}}
    if(!sel&&!drag&&!reduce.matches&&on&&now-idle>2500&&cur!=='coach'){yaw+=.002;overviewCam(true);more=true}
    // 拉遠看全身時把穴位點放大，維持差不多的螢幕大小
    const k2=Math.max(1,cp.distanceTo(cl)/1.1);if(Math.abs(k2-mk)>.01){mk=k2;Object.values(markers).forEach(m=>m.grp.scale.setScalar((m.base||1)*mk))}
    cam.position.copy(cp);cam.lookAt(cl);R.render(scene,cam);placeLabels();
    if(more&&on)raf=requestAnimationFrame(loop)}
  const kick=()=>{if(!raf&&on&&R&&loaded){loop.last=0;raf=requestAnimationFrame(loop)}};
  function setLabels(list){const box=document.getElementById('b3labels');box.replaceChildren();labels={};(list||[]).forEach(n=>{const el=document.createElement('button');el.type='button';el.className='b3lab';el.textContent=n;el.dataset.p=n;box.append(el);labels[n]=el});kick()}
  function paint(){Object.entries(markers).forEach(([n,m])=>{const em=!emph||emph.includes(n);m.d.material.color.set(n===sel||em?m.col:'#B4BDB8');m.d.material.opacity=n===sel||em?1:.55;m.gh.material.color.set(n===sel||em?m.col:'#B4BDB8');m.gh.material.opacity=n===sel||em?.5:.18;m.gr.visible=n===sel||!!(emph&&em);m.base=n===sel?1.3:em?1.1:.7;m.grp.scale.setScalar(m.base*mk)});setLabels(sel?[sel]:emph);kick()}
  // 找一個看得到穴位的鏡頭方向：先試穴位表面的法線方向，被身體擋住就往前面、外側轉，直到視線沒有被擋
  const rc=()=>clearDir.rc||(clearDir.rc=new T.Raycaster());
  function blocked(from,dir,len){const r=rc();r.set(from,dir);r.near=0;r.far=len;const old=mat.side;mat.side=T.DoubleSide;const h=r.intersectObject(mesh,false);mat.side=old;return h.length>0}
  function clearDir(tgt,d0,dist,P){const Y=new T.Vector3(0,1,0),out=new T.Vector3(Math.sign(P.x)||1,0,0),F=new T.Vector3(0,0,1);
    const cands=[d0];[30,-30,60,-60,90,-90,120,-120,150,-150].forEach(a=>cands.push(d0.clone().applyAxisAngle(Y,a*Math.PI/180)));
    cands.push(F.clone().add(out.clone().multiplyScalar(.6)).normalize(),F.clone(),out.clone(),F.clone().negate().add(out).normalize());
    const eye=P.clone();for(const c of cands){const d=c.clone().normalize();const st=eye.clone().addScaledVector(d,.006);if(!blocked(st,d,dist+.1))return d}return d0.clone()}
  // 找穴步驟直接浮在 3D 畫面底部，跟著引導動畫換步驟：手機上不用往下捲就能邊看邊讀
  let capN=null;
  function placeCap(){const cap=document.getElementById('b3cap');if(!cap||!R)return;const c=R.domElement;cap.style.top=(c.offsetTop+c.clientHeight)+'px';cap.style.left=(c.offsetLeft+10)+'px';cap.style.width=(c.clientWidth-20)+'px'}
  function capShow(html){const cap=document.getElementById('b3cap');if(!cap)return;if(!html){cap.hidden=true;return}cap.innerHTML=html;cap.hidden=false;placeCap()}
  function capStep(st){if(!capN||cur==='coach')return;const a=ATL[CODE[capN]].steps,i=Math.max(0,Math.min(a.length-1,st<0?0:st>=2?a.length-1:st));
    capShow(`<div class="b3cap-top"><b>${capN}</b><span>第 ${i+1} 步，共 ${a.length} 步</span><span class="b3cap-dots">${a.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</span></div><p>${esc(a[i])}</p>`)}
  function clearFx(){[anim&&anim.finger,anim&&anim.line,chLine,coach&&coach.finger].forEach(o=>o&&fig&&fig.remove(o));anim=null;chLine=null;coach=null}
  function select(n,opt){opt=opt||{};
    if(!loaded||!CODE[n])return;const keepCam=sel===n&&selSide===(opt.side||'L')&&coach&&opt.coach;sel=n;selSide=opt.side||'L';const p=ATL[CODE[n]],s=site(n);
    clearFx();
    const path=(MER[p.meridian].paths||[]).find(x=>x.side==='L'||x.side==='C');
    if(path){const pts=path.points.map(V);const L=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:MER[p.meridian].color,transparent:true,opacity:.85}));L.renderOrder=2;chLine=L;fig.add(L)}
    const curve=new T.CatmullRomCurve3(s.guide.map(V));
    const finger=new T.Mesh(new T.SphereGeometry(.0045,16,12),new T.MeshBasicMaterial({color:0x0E8C80}));finger.renderOrder=7;
    const line=new T.Line(new T.BufferGeometry().setFromPoints(s.guide.map(V)),new T.LineDashedMaterial({color:0x0E8C80,dashSize:.008,gapSize:.006,transparent:true,opacity:.9}));line.computeLineDistances();line.renderOrder=6;
    if(opt.coach){finger.scale.setScalar(1.6);finger.position.copy(V(s.position)).addScaledVector(V(s.normal).normalize(),.004);fig.add(finger);coach={finger,t0:performance.now(),ph:'',paused:false}}
    else{fig.add(finger,line);anim={curve,finger,line,t0:performance.now()+1300,st:-1}}
    const P=V(s.position),N=V(s.normal).normalize(),up=Math.abs(N.y)>.85?new T.Vector3(0,0,1):new T.Vector3(0,1,0);
    const tgt=P.clone().lerp(V(s.landmark),.3),dist=(DIST[p.region]||.6)*(R.domElement.clientWidth<R.domElement.clientHeight?1.3:1);
    if(!keepCam){const dir=clearDir(tgt,N.clone().add(up.multiplyScalar(.18)).normalize(),dist,V(s.position));goTo(tgt.clone().add(dir.multiplyScalar(dist)),tgt)}
    rings.forEach(r=>r.visible=true);paint();
    if(reduce.matches&&!opt.coach){finger.position.copy(P);setTimeout(()=>{const pe=panelEl();pe&&pe.querySelectorAll('.b3steps li').forEach(li=>li.classList.add('on'))})}
    const pe=panelEl();if(pe)showPanel(n,pe);capN=opt.coach?null:n;if(!opt.coach)capStep(reduce.matches?99:0);kick()}
  function overview(){sel=null;capN=null;if(cur!=='coach')capShow('');rings.forEach(r=>r.visible=false);clearFx();idle=performance.now();if(loaded){if(cur==='coach'){yaw=0;pitch=.05}overviewCam();paint()}
    const pe=panelEl();if(pe)pe.innerHTML='<p class="b3hint">點模型上的圓點或下方穴位名稱，鏡頭會轉過去拉近，示範怎麼找。拖曳可以轉動，滾輪或雙指可以縮放。</p>'}
  function init(three){
    if(inited||!three)return;T=three;
    try{R=new T.WebGLRenderer({canvas:document.getElementById('body3d'),antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setClearColor(0,0)}catch(e){return}
    inited=true;Object.values(HOSTS).forEach(([b])=>{const el=document.getElementById(b);el&&el.classList.add('has3d')});
    document.getElementById('b3labels').addEventListener('click',e=>{const l=e.target.closest('.b3lab');if(l&&cur!=='coach')select(l.dataset.p)});new ResizeObserver(size).observe(R.domElement);
    const c=R.domElement,ray=new T.Raycaster(),mv=new T.Vector2();
    c.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch,moved:false};c.setPointerCapture(e.pointerId)});
    c.addEventListener('pointermove',e=>{if(!drag||!loaded||cur==='coach'&&sel)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;if(drag.moved){if(sel)overview();yaw=drag.yaw-dx*.008;pitch=Math.max(-.5,Math.min(.8,drag.pitch+dy*.005));overviewCam(true)}});
    c.addEventListener('pointerup',e=>{const d=drag;drag=null;idle=performance.now();if(!loaded||d&&d.moved)return;const r=c.getBoundingClientRect();mv.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mv,cam);
      const hs=ray.intersectObjects([mesh,...Object.values(markers).map(x=>x.hit)]);const h=hs.find(x=>x.object.userData.n);if(cur==='coach')return;if(h&&(hs[0].object===h.object||hs[0].distance>h.distance-.03))return select(h.object.userData.n);
      // 點到的是被身體擋住、只透出淡點的穴位，也讓它可以選
      if(h&&hs[0].object===mesh)select(h.object.userData.n)});
    c.addEventListener('wheel',e=>{if(sel||!loaded||cur==='coach')return;e.preventDefault();zoom=Math.max(.8,Math.min(2.6,zoom*(e.deltaY>0?.92:1.08)));overviewCam(true)},{passive:false});
    c.addEventListener('dblclick',()=>{zoom=1;yaw=.35;pitch=.05;overview()});
    overview()}
  let loading=null;
  function ensure(){if(loading||!inited)return;loading=loadAll().then(g=>{build(g);loaded=true;size();paint();overview();if(pending)select(pending[0],pending[1])}).catch(e=>{console.error(e);document.getElementById('meridianBody').classList.remove('has3d')})}
  let pending=null;
  return{steps(n){return ATL&&CODE[n]?ATL[CODE[n]].steps:[]},init,select(n,opt){if(!loaded){pending=[n,opt];ensure();return}select(n,opt)},overview,retheme(){kick()},
    emphasize(list,host){host=host||'meridian';emphs[host]=list;if(host===cur){emph=list;if(loaded)paint()}},
    show(v){on=!!v;if(v&&inited){mount(v);ensure();size();idle=performance.now();kick()}},
    caption(h){capShow(h)},pause(p){if(coach){coach.paused=p;if(!p)coach.t0=performance.now();coach.ph='x';kick()}},onPress:null,get host(){return on?cur:null},get ready(){return inited}};
})();
function showPanel(n,el){const p=PT[n],a=Body3D.steps(n);
  el.innerHTML=`<p class="eyebrow">${p.code}・${esc(p.m)}</p><h3 class="b3name">${n}</h3><ol class="b3steps">${a.map(s=>`<li>${esc(s)}</li>`).join('')}</ol>
   <dl class="b3dl"><dt>按法</dt><dd>${esc(p.how)}每次 1 到 3 分鐘，以微痠不痛為度。</dd><dt>注意</dt><dd>${esc(p.note)}</dd></dl>
   <details class="more tight"><summary>為什麼按這裡、怎麼量指寬</summary><div><dl class="b3dl"><dt>為什麼</dt><dd>${esc(p.why)}</dd></dl>
   <p class="b3hint">一指寬約是自己大拇指的寬度；三指寬是食指、中指、無名指併攏；四指寬再加上小指。</p></div></details>
   <div class="row-btn"><button class="btn" type="button" data-b3replay="${n}">重播示範</button><button class="btn ghost" type="button" data-b3back>回到全身</button></div>`}
// 所有「在 3D 人體上看」的入口共用：示範該穴位、標出選到的按鈕、把 3D 人體捲進畫面（手機上 3D 常在上方看不到）
function show3D(n,{from}={}){
  document.querySelectorAll('#v-meridian [data-p],#v-meridian [data-find3],#v-meridian [data-find]').forEach(x=>{const k=x.dataset.p||x.dataset.find3||x.dataset.find;if(x.classList.contains('chip'))x.setAttribute('aria-pressed',k===n)});
  const cv=$('body3d'),box=$('meridianBody');
  if(!Body3D.ready){FX.toast('3D 人體還在載入，請稍等一下再點');return}
  if(n)Body3D.select(n);else Body3D.overview();
  if(from&&from.classList.contains('btn')&&n)FX.done(from,'3D 示範中',1600);
  // 桌機上 3D 人體固定在左欄：已完整在畫面上就不捲動，只亮一下
  const tgt=cv&&cv.offsetParent?cv:box,r=tgt.getBoundingClientRect(),hb=(document.querySelector('header')||{getBoundingClientRect:()=>({bottom:0})}).getBoundingClientRect().bottom;
  const moved=r.top>=hb-2&&r.bottom<=innerHeight+2?false:FX.toTop(tgt);setTimeout(()=>FX.flash(box),moved&&!FX.reduce()?380:0);
  FX.say(n?`3D 人體正在示範${n}怎麼找`:'回到全身')}
document.addEventListener('click',e=>{const r=e.target.closest('[data-b3replay]');if(r)show3D(r.dataset.b3replay,{from:r});if(e.target.closest('[data-b3back]'))show3D(null)});
$('b3chips').innerHTML=AREAS.map(a=>`<div class="b3grp"><span>${esc(a.label)}</span>${a.pts.map(n=>`<button class="chip sm" type="button" data-p="${n}">${n}</button>`).join('')}</div>`).join('');
// 桌機：「全部穴位」清單放右欄，左欄只留 3D 人體與說明，左欄才夠短、能一直固定在畫面上；手機放回 3D 人體下方
const b3Wide=matchMedia('(min-width: 861px)');
function placeB3All(){const d=$('b3all'),side=document.querySelector('#v-meridian .mside');if(!d||!side)return;
  if(b3Wide.matches){if(d.parentElement!==side)side.append(d)}else if(d.parentElement!==$('meridianBody'))$('meridianBody').append(d)}
placeB3All();b3Wide.addEventListener?b3Wide.addEventListener('change',placeB3All):b3Wide.addListener(placeB3All);
$('b3chips').addEventListener('click',e=>{const b=e.target.closest('[data-p]');if(b)show3D(b.dataset.p,{from:b})});
$('points').addEventListener('click',e=>{const b=e.target.closest('[data-find]');if(b)show3D(b.dataset.find,{from:b})});
