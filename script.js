// ══════════════════════════════
//  USER DATABASE (demo)
// ══════════════════════════════
const USERS = {
  admin:   { pass:'admin123', role:'admin',   name:'Admin User',    permissions:['view','add','edit','delete','restock','export','log_clear'] },
  manager: { pass:'mgr456',   role:'manager', name:'Manager',  permissions:['view','add','edit','restock','export'] },
  viewer:  { pass:'view789',  role:'viewer',  name:'Viewer',  permissions:['view','export'] },
  staff:   { pass:'staff321', role:'staff',   name:' Staff',    permissions:['view','add','restock','export'] },
};

// ══════════════════════════════
//  AUTH STATE
// ══════════════════════════════
let currentUser = null;
let sessionStart = null;
let sessionTimer = null;
let selectedRole = 'admin';

// Check existing session
function checkSession(){
  const saved = sessionStorage.getItem('ipro_session');
  if(saved){
    const s = JSON.parse(saved);
    currentUser = s;
    sessionStart = new Date(s.loginTime);
    showApp();
  }
}

// ── ROLE SELECTOR ──
function selRole(btn, role){
  selectedRole = role;
  document.querySelectorAll('.role-btn').forEach(b=>b.classList.remove('sel'));
  btn.classList.add('sel');
  // Pre-fill username hint
  const hints = {admin:'admin',manager:'manager',viewer:'viewer',staff:'staff'};
  document.getElementById('lUser').placeholder = hints[role] || 'Enter username';
}

// ── AUTO-FILL DEMO CREDENTIALS ──
function fillDemo(user, pass, role){
  document.getElementById('lUser').value = user;
  document.getElementById('lPass').value = pass;
  selectedRole = role;
  document.querySelectorAll('.role-btn').forEach(b=>{
    b.classList.toggle('sel', b.getAttribute('onclick').includes("'"+role+"'"));
  });
  document.getElementById('lErr').classList.remove('show');
}

// ── TOGGLE PASSWORD VISIBILITY ──
function togglePass(){
  const inp = document.getElementById('lPass');
  inp.type = inp.type === 'password' ? 'text' : 'password';
  document.getElementById('eyeBtn').textContent = inp.type === 'password' ? '👁' : '🙈';
}

// ── LOGIN ──
function doLogin(){
  const username = document.getElementById('lUser').value.trim().toLowerCase();
  const password = document.getElementById('lPass').value;
  const btn = document.getElementById('loginBtn');
  const err = document.getElementById('lErr');

  err.classList.remove('show');
  if(!username || !password){ showErr('Enter username and password'); return; }

  // Simulate loading delay
  btn.classList.add('loading');
  setTimeout(()=>{
    btn.classList.remove('loading');
    const user = USERS[username];
    if(!user){ showErr('// USER NOT FOUND — Check credentials'); return; }
    if(user.pass !== password){ showErr('// INVALID PASSWORD — Access denied'); return; }

    // Login success
    currentUser = {
      username, name: user.name, role: user.role,
      permissions: user.permissions,
      loginTime: new Date().toISOString()
    };
    sessionStart = new Date();
    sessionStorage.setItem('ipro_session', JSON.stringify(currentUser));
    aLog('auth', `LOGIN — "${user.name}" [${user.role.toUpperCase()}] signed in`);
    save();
    showApp();
    toast(`Welcome back, ${user.name.split(' ')[0]}!`, 's');
  }, 900);
}

function showErr(msg){
  const err = document.getElementById('lErr');
  err.textContent = msg;
  err.classList.add('show');
  document.getElementById('loginBtn').style.animation = 'shake 0.4s ease';
  setTimeout(()=>document.getElementById('loginBtn').style.animation='',400);
}

// ── SHOW APP ──
function showApp(){
  document.getElementById('loginScreen').style.display = 'none';
  document.getElementById('appScreen').style.display = 'block';

  // Set user info
  document.getElementById('uName').textContent = currentUser.name;
  document.getElementById('uRole').textContent = currentUser.role.toUpperCase();
  document.getElementById('uRole').className = 'user-role ' + currentUser.role;
  document.getElementById('uAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
  document.getElementById('heroWelcome').textContent = 'Welcome back, ' + currentUser.name.split(' ')[0];
  document.getElementById('lcUser').textContent = '// ' + currentUser.name + ' · ' + currentUser.role.toUpperCase();

  // Apply role-based permissions
  applyPermissions();

  // Start session timer
  sessionStart = sessionStart || new Date();
  clearInterval(sessionTimer);
  sessionTimer = setInterval(updateSessionTimer, 1000);

  // Init app
  upKPI(); rTbl(); upCatSel(); buildTicker(); rLog();

  // Scroll reveal
  const obs = new IntersectionObserver(entries=>{
    entries.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add('vis'); obs.unobserve(e.target); }});
  },{threshold:0.12});
  document.querySelectorAll('.reveal').forEach(el=>obs.observe(el));
}

// ── SESSION TIMER ──
function updateSessionTimer(){
  if(!sessionStart) return;
  const diff = Math.floor((new Date() - sessionStart)/1000);
  const h = String(Math.floor(diff/3600)).padStart(2,'0');
  const m = String(Math.floor((diff%3600)/60)).padStart(2,'0');
  const s = String(diff%60).padStart(2,'0');
  const el = document.getElementById('sessionTime');
  if(el) el.textContent = h+':'+m+':'+s;
}

// ── PERMISSION SYSTEM ──
function can(perm){ return currentUser && currentUser.permissions.includes(perm); }
function applyPermissions(){
  const role = currentUser.role;
  // Add product tab visibility
  const tabAdd = document.getElementById('tabAdd');
  if(!can('add')){ tabAdd.classList.add('disabled'); tabAdd.title = 'No permission'; }
  else tabAdd.classList.remove('disabled');
  // Add form
  document.getElementById('addFormWrap').style.display = can('add') ? 'block' : 'none';
  document.getElementById('addLockedMsg').style.display = can('add') ? 'none' : 'block';
  // Clear log btn
  const clrBtn = document.getElementById('clrLogBtn');
  if(!can('log_clear')){ clrBtn.classList.add('ab-lock'); clrBtn.title = 'Admin only'; }
  // Role banner
  const banner = document.getElementById('roleBanner');
  const messages = {
    viewer: 'VIEW ONLY MODE — You can browse and export data. Contact admin to make changes.',
    staff: 'STAFF MODE — You can add products and restock. Edit/Delete requires manager access.',
    manager: 'MANAGER MODE — You can add, edit and restock products. Delete requires admin access.',
    admin: null
  };
  if(messages[role]){
    banner.style.display = 'flex';
    document.getElementById('roleBannerText').innerHTML = `Logged in as <span>${role.toUpperCase()}</span> — ${messages[role]}`;
  }
}

// ── LOGOUT ──
function openLogout(){ document.getElementById('logoutConfirm').classList.add('on'); }
function closeLogout(){ document.getElementById('logoutConfirm').classList.remove('on'); }
function doLogout(){
  aLog('auth', `LOGOUT — "${currentUser.name}" [${currentUser.role.toUpperCase()}] signed out`);
  save();
  closeLogout();
  sessionStorage.removeItem('ipro_session');
  clearInterval(sessionTimer);
  // Reset login form
  document.getElementById('lUser').value='';
  document.getElementById('lPass').value='';
  document.getElementById('lErr').classList.remove('show');
  // Animate out app, show login
  document.getElementById('appScreen').style.display = 'none';
  document.getElementById('loginScreen').style.display = 'flex';
  const wrap = document.querySelector('.login-wrap');
  wrap.style.animation = 'none';
  void wrap.offsetWidth;
  wrap.style.animation = 'lIn 0.8s cubic-bezier(.4,0,.2,1) forwards';
  currentUser = null; sessionStart = null;
  toast('Signed out successfully', 'i');
}

// ══════════════════════════════
//  CURSOR
// ══════════════════════════════
const ret = document.getElementById('ret');
let mx=0,my=0,rx=0,ry=0;
document.addEventListener('mousemove',e=>{mx=e.clientX;my=e.clientY});
(function loop(){
  rx+=(mx-rx)*0.12; ry+=(my-ry)*0.12;
  ret.style.left=rx+'px'; ret.style.top=ry+'px';
  requestAnimationFrame(loop);
})();
document.addEventListener('mousedown',()=>ret.classList.add('clk'));
document.addEventListener('mouseup',()=>ret.classList.remove('clk'));
function bindCursor(){
  document.querySelectorAll('button,select,input,a,.kpi-card,.tab,.chip,.demo-item,.role-btn,.l-btn').forEach(el=>{
    el.addEventListener('mouseenter',()=>ret.classList.add('hov'));
    el.addEventListener('mouseleave',()=>ret.classList.remove('hov'));
  });
}
bindCursor();

// ══════════════════════════════
//  PARTICLES
// ══════════════════════════════
(function(){
  const cv=document.getElementById('cv'),ctx=cv.getContext('2d');
  let W,H;
  function resize(){W=cv.width=window.innerWidth;H=cv.height=window.innerHeight}
  resize();window.addEventListener('resize',resize);
  class Pt{
    constructor(){this.reset()}
    reset(){this.x=Math.random()*W;this.y=Math.random()*H;this.vx=(Math.random()-.5)*.35;this.vy=(Math.random()-.5)*.35;this.r=Math.random()*1.2+.3;this.type=Math.random()<.6?'dot':Math.random()<.5?'cross':'diamond';this.color=Math.random()<.5?'rgba(232,0,13,':'rgba(255,106,0,';this.alpha=Math.random()*.45+.08;this.life=Math.random()*300+200;this.age=0}
    update(){this.x+=this.vx;this.y+=this.vy;this.age++;if(this.x<0||this.x>W||this.y<0||this.y>H||this.age>this.life)this.reset()}
    draw(){const a=this.alpha*(1-this.age/this.life);ctx.globalAlpha=a;ctx.strokeStyle=ctx.fillStyle=this.color+a+')';ctx.lineWidth=.6;if(this.type==='dot'){ctx.beginPath();ctx.arc(this.x,this.y,this.r,0,Math.PI*2);ctx.fill()}else if(this.type==='cross'){const s=this.r*2.5;ctx.beginPath();ctx.moveTo(this.x-s,this.y);ctx.lineTo(this.x+s,this.y);ctx.moveTo(this.x,this.y-s);ctx.lineTo(this.x,this.y+s);ctx.stroke()}else{const s=this.r*2;ctx.beginPath();ctx.moveTo(this.x,this.y-s);ctx.lineTo(this.x+s,this.y);ctx.lineTo(this.x,this.y+s);ctx.lineTo(this.x-s,this.y);ctx.closePath();ctx.fill()}}
  }
  class Line{
    constructor(){this.reset()}
    reset(){this.x=Math.random()<.5?0:W;this.y=Math.random()*H;this.vx=this.x===0?Math.random()*.6+.2:-(Math.random()*.6+.2);this.w=Math.random()*40+15;this.alpha=Math.random()*.08+.02;this.life=Math.random()*400+200;this.age=0}
    update(){this.x+=this.vx*2;this.age++;if(this.x<-100||this.x>W+100||this.age>this.life)this.reset()}
    draw(){ctx.globalAlpha=this.alpha*(1-this.age/this.life);ctx.strokeStyle='rgba(232,0,13,.8)';ctx.lineWidth=.4;ctx.beginPath();ctx.moveTo(this.x,this.y);ctx.lineTo(this.x+this.vx*this.w,this.y);ctx.stroke()}
  }
  const pts=[];for(let i=0;i<70;i++)pts.push(new Pt());
  const lines=[];for(let i=0;i<12;i++)lines.push(new Line());
  function frame(){
    ctx.clearRect(0,0,W,H);
    for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const dx=pts[i].x-pts[j].x,dy=pts[i].y-pts[j].y,d=Math.sqrt(dx*dx+dy*dy);if(d<100){ctx.globalAlpha=(1-d/100)*.06;ctx.strokeStyle='rgba(232,0,13,.5)';ctx.lineWidth=.4;ctx.beginPath();ctx.moveTo(pts[i].x,pts[i].y);ctx.lineTo(pts[j].x,pts[j].y);ctx.stroke()}}
    lines.forEach(l=>{l.update();l.draw()});
    pts.forEach(p=>{p.update();p.draw()});
    ctx.globalAlpha=1;
    requestAnimationFrame(frame);
  }
  frame();
})();

// ══════════════════════════════
//  INVENTORY STATE & LOGIC
// ══════════════════════════════
let P=JSON.parse(localStorage.getItem('ipro3')||'[]');
let LOG=JSON.parse(localStorage.getItem('ipro3_log')||'[]');
let pg=1,pp=10,sF='name',sD=1,sfS='all',sfC='',srQ='';

function save(){localStorage.setItem('ipro3',JSON.stringify(P));localStorage.setItem('ipro3_log',JSON.stringify(LOG.slice(0,200)));upKPI();rLog();buildTicker();bindCursor()}

function aLog(type,msg){LOG.unshift({type,msg,ts:new Date().toISOString(),user:currentUser?currentUser.name:'System'})}
function rLog(){
  const el=document.getElementById('logL');
  const ic={add:'＋',delete:'✕',edit:'✎',restock:'▲',auth:'◉'};
  el.innerHTML=LOG.length?LOG.map(l=>`<div class="li ${l.type}">
    <span class="lt">${new Date(l.ts).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</span>
    <span class="lm">${ic[l.type]||'·'} ${l.msg}${l.user&&l.type!=='auth'?' <span style="color:var(--muted);font-size:11px">— '+l.user+'</span>':''}</span></div>`).join('')
    :'<div class="empty"><div class="empty-g">◫</div><div class="empty-t">// No activity yet</div></div>';
}
function clrLog(){if(!can('log_clear')){toast('Admin access required','e');return}LOG=[];save();rLog()}
function mkSKU(n){return n.slice(0,3).toUpperCase().padEnd(3,'X')+'-'+(Math.floor(Math.random()*90000)+10000)}

function addP(){
  if(!can('add')){toast('Insufficient permissions','e');return}
  const n=document.getElementById('fName').value.trim();
  const pr=parseFloat(document.getElementById('fPrice').value);
  const q=parseInt(document.getElementById('fQty').value);
  const cat=document.getElementById('fCat').value;
  if(!n||isNaN(pr)||isNaN(q)||!cat){toast('Fill all required fields','e');return}
  if(pr<0||q<0){toast('Values must be positive','e');return}
  const p={id:Date.now(),name:n,sku:document.getElementById('fSKU').value.trim()||mkSKU(n),category:cat,price:pr,qty:q,reorder:parseInt(document.getElementById('fRe').value)||5,supplier:document.getElementById('fSup').value.trim(),location:document.getElementById('fLoc').value.trim(),added:new Date().toISOString()};
  P.push(p);aLog('add',`Registered "${n}" [${p.sku}] · Qty:${q} · ₹${pr.toFixed(2)}`);
  save();clrF();stab('inv');rTbl();upCatSel();toast(`"${n}" registered`,'s');
}
function clrF(){['fName','fSKU','fPrice','fQty','fRe','fSup','fLoc'].forEach(id=>document.getElementById(id).value='');document.getElementById('fCat').value=''}

function del(id){
  if(!can('delete')){toast('Delete requires Admin access','e');return}
  const p=P.find(x=>x.id===id);
  if(!p||!confirm(`Delete "${p.name}"?`))return;
  P=P.filter(x=>x.id!==id);aLog('delete',`Deleted "${p.name}" [${p.sku}]`);
  save();rTbl();upCatSel();toast(`"${p.name}" removed`,'e');
}

function openEdit(id){
  if(!can('edit')){toast('Edit requires Manager/Admin access','e');return}
  const p=P.find(x=>x.id===id);if(!p)return;
  document.getElementById('eId').value=id;document.getElementById('eName').value=p.name;document.getElementById('eSKU').value=p.sku;document.getElementById('eCat').value=p.category;document.getElementById('ePrice').value=p.price;document.getElementById('eQty').value=p.qty;document.getElementById('eRe').value=p.reorder||5;document.getElementById('eSup').value=p.supplier||'';document.getElementById('eLoc').value=p.location||'';
  document.getElementById('editM').classList.add('on');
}
function saveE(){
  const id=parseInt(document.getElementById('eId').value);const i=P.findIndex(x=>x.id===id);if(i<0)return;
  const pv={...P[i]};
  P[i]={...P[i],name:document.getElementById('eName').value.trim(),sku:document.getElementById('eSKU').value.trim(),category:document.getElementById('eCat').value,price:parseFloat(document.getElementById('ePrice').value),qty:parseInt(document.getElementById('eQty').value),reorder:parseInt(document.getElementById('eRe').value)||5,supplier:document.getElementById('eSup').value.trim(),location:document.getElementById('eLoc').value.trim()};
  aLog('edit',`Updated "${pv.name}" · qty:${pv.qty}→${P[i].qty} · ₹${pv.price}→₹${P[i].price}`);
  save();closeEdit();rTbl();upCatSel();toast('Product updated','s');
}
function closeEdit(){document.getElementById('editM').classList.remove('on')}

function openRst(id){
  if(!can('restock')){toast('Restock requires Staff/Manager/Admin','e');return}
  const p=P.find(x=>x.id===id);if(!p)return;
  document.getElementById('rId').value=id;document.getElementById('rName').textContent='// '+p.name+' — Current stock: '+p.qty;document.getElementById('rQty').value='';
  document.getElementById('rstM').classList.add('on');
}
function doRst(){
  const id=parseInt(document.getElementById('rId').value);const add=parseInt(document.getElementById('rQty').value);
  if(!add||add<1){toast('Enter valid quantity','e');return}
  const i=P.findIndex(x=>x.id===id);P[i].qty+=add;
  aLog('restock',`Restocked "${P[i].name}" +${add} → now ${P[i].qty}`);
  save();closeRst();rTbl();toast(`+${add} units added`,'s');
}
function closeRst(){document.getElementById('rstM').classList.remove('on')}

function getFilt(){
  let list=[...P];
  if(srQ){const q=srQ.toLowerCase();list=list.filter(p=>p.name.toLowerCase().includes(q)||p.sku.toLowerCase().includes(q)||(p.category||'').toLowerCase().includes(q)||(p.supplier||'').toLowerCase().includes(q))}
  if(sfC)list=list.filter(p=>p.category===sfC);
  if(sfS==='ok')list=list.filter(p=>p.qty>(p.reorder||5));
  if(sfS==='low')list=list.filter(p=>p.qty>0&&p.qty<=(p.reorder||5));
  if(sfS==='out')list=list.filter(p=>p.qty===0);
  list.sort((a,b)=>{let va=sF==='value'?a.price*a.qty:(sF==='qty'?a.qty:a[sF]);let vb=sF==='value'?b.price*b.qty:(sF==='qty'?b.qty:b[sF]);if(typeof va==='string'){va=va.toLowerCase();vb=vb.toLowerCase()}return va<vb?-sD:va>vb?sD:0});
  return list;
}
function doF(){srQ=document.getElementById('srch').value;sfC=document.getElementById('catSel').value;pg=1;rTbl()}
function setSF(btn,v){sfS=v;document.querySelectorAll('.chip').forEach(b=>b.classList.remove('on'));btn.classList.add('on');pg=1;rTbl()}
function doSort(f){if(sF===f)sD*=-1;else{sF=f;sD=1};document.querySelectorAll('.sa').forEach(e=>e.textContent='↕');document.querySelectorAll('thead th').forEach(t=>t.classList.remove('th-srt'));const el=document.getElementById('sa-'+f);if(el){el.textContent=sD===1?'↑':'↓';el.closest('th').classList.add('th-srt')}rTbl()}
function chPP(){pp=parseInt(document.getElementById('ppSel').value);pg=1;rTbl()}

function filterByCard(v){
  sfS=v;document.querySelectorAll('.chip').forEach(b=>{b.classList.toggle('on',b.getAttribute('onclick').includes("'"+v+"'"))});
  stab('inv');pg=1;rTbl();
  document.querySelector('.panel').scrollIntoView({behavior:'smooth',block:'start'});
}

function rTbl(){
  const list=getFilt(),tot=list.length,totP=Math.max(1,Math.ceil(tot/pp));
  if(pg>totP)pg=totP;
  const start=(pg-1)*pp,slice=list.slice(start,start+pp);
  const tb=document.getElementById('tBody'),em=document.getElementById('emptyMsg');
  if(!slice.length){tb.innerHTML='';em.style.display='block'}
  else{
    em.style.display='none';
    const maxQ=Math.max(...P.map(x=>x.qty),1);
    tb.innerHTML=slice.map((p,i)=>{
      const pct=Math.round(p.qty/maxQ*100),r=p.reorder||5;
      let tag,bc;
      if(p.qty===0){tag='<span class="tag t-out">OUT</span>';bc='#e8000d'}
      else if(p.qty<=r){tag='<span class="tag t-lo">LOW</span>';bc='#ff9500'}
      else{tag='<span class="tag t-ok">OK</span>';bc='#00c850'}
      const canEdit=can('edit'),canDel=can('delete'),canRst=can('restock');
      return `<tr style="animation-delay:${i*35}ms">
        <td><div class="pn">${p.name}</div><div class="ps">${p.sku}</div></td>
        <td><span class="tag t-cat">${p.category||'—'}</span></td>
        <td><span class="pv">₹${p.price.toFixed(2)}</span></td>
        <td><div class="sw"><span class="sq">${p.qty}</span><div class="str"><div class="stf" style="width:${pct}%;background:${bc}"></div></div>${tag}</div></td>
        <td><span class="vd">₹${(p.price*p.qty).toLocaleString('en-IN',{maximumFractionDigits:0})}</span></td>
        <td><div class="acts">
          <button class="ab ${canEdit?'ab-e':'ab-lock'}" onclick="${canEdit?'openEdit('+p.id+')':'void(0)'}" title="${canEdit?'Edit':'No permission'}">✎ Edit</button>
          <button class="ab ${canRst?'ab-r':'ab-lock'}" onclick="${canRst?'openRst('+p.id+')':'void(0)'}" title="${canRst?'Restock':'No permission'}" style="font-size:8px">▲ Rst</button>
          <button class="ab ${canDel?'ab-d':'ab-lock'}" onclick="${canDel?'del('+p.id+')':'void(0)'}" title="${canDel?'Delete':'No permission'}">✕</button>
        </div></td>
      </tr>`;
    }).join('');
    bindCursor();
  }
  document.getElementById('pgInfo').textContent=tot?`${start+1}–${Math.min(start+pp,tot)} of ${tot}`:'0 products';
  rPag(totP);
}
function rPag(totP){
  const w=document.getElementById('pgBtns');
  let h=`<button class="pb" onclick="goP(${pg-1})" ${pg===1?'disabled':''}>‹</button>`;
  for(let i=1;i<=totP;i++){if(totP<=7||i===1||i===totP||Math.abs(i-pg)<=1)h+=`<button class="pb ${i===pg?'on':''}" onclick="goP(${i})">${i}</button>`;else if(Math.abs(i-pg)===2)h+=`<span style="color:var(--muted);padding:4px;font-size:11px">…</span>`}
  h+=`<button class="pb" onclick="goP(${pg+1})" ${pg===totP?'disabled':''}>›</button>`;
  w.innerHTML=h;bindCursor();
}
function goP(n){const m=Math.max(1,Math.ceil(getFilt().length/pp));if(n<1||n>m)return;pg=n;rTbl()}

function upKPI(){
  const tot=P.length,val=P.reduce((s,p)=>s+p.price*p.qty,0),low=P.filter(p=>p.qty>0&&p.qty<=(p.reorder||5)).length,out=P.filter(p=>p.qty===0).length,cats=new Set(P.map(p=>p.category).filter(Boolean)).size;
  cntUp('kT',tot);document.getElementById('kV').textContent='₹'+val.toLocaleString('en-IN',{maximumFractionDigits:0});cntUp('kL',low);cntUp('kO',out);cntUp('kC',cats);
}
function cntUp(id,target){const el=document.getElementById(id),start=parseInt(el.textContent)||0,dur=600,steps=30,inc=(target-start)/steps;let c=start,t=0;const iv=setInterval(()=>{c+=inc;t++;el.textContent=Math.round(t>=steps?target:c);if(t>=steps)clearInterval(iv)},dur/steps)}

function upCatSel(){const cats=[...new Set(P.map(p=>p.category).filter(Boolean))];const sel=document.getElementById('catSel'),cur=sel.value;sel.innerHTML='<option value="">All Categories</option>'+cats.map(c=>`<option ${c===cur?'selected':''}>${c}</option>`).join('')}

function rAnal(){
  const topV=[...P].sort((a,b)=>b.price*b.qty-a.price*a.qty).slice(0,6);const maxV=Math.max(...topV.map(p=>p.price*p.qty),1);
  const catQ={};P.forEach(p=>{catQ[p.category||'Other']=(catQ[p.category||'Other']||0)+p.qty});const maxCQ=Math.max(...Object.values(catQ),1);
  const catVal={};P.forEach(p=>{catVal[p.category||'Other']=(catVal[p.category||'Other']||0)+p.price*p.qty});const maxCV=Math.max(...Object.values(catVal),1);
  const ok=P.filter(p=>p.qty>(p.reorder||5)).length,low=P.filter(p=>p.qty>0&&p.qty<=(p.reorder||5)).length,out=P.filter(p=>p.qty===0).length,tot=ok+low+out||1;
  const bar=(items,max,fmt)=>items.length?`<div class="bl">${items.map(([l,v])=>`<div class="br"><span class="bll">${l}</span><div class="blt"><div class="blf" style="width:${(v/max*100).toFixed(0)}%;background:linear-gradient(90deg,var(--red),var(--orange))"></div></div><span class="blv">${fmt(v)}</span></div>`).join('')}</div>`:'<div class="empty-t">// No data</div>';
  const lowItems=P.filter(p=>p.qty<=(p.reorder||5)).sort((a,b)=>a.qty-b.qty).slice(0,5);
  document.getElementById('analG').innerHTML=`
    <div class="ac"><div class="ac-t">// Top Products by Value</div>${bar(topV.map(p=>[p.name,p.price*p.qty]),maxV,v=>'₹'+v.toLocaleString('en-IN',{maximumFractionDigits:0}))}</div>
    <div class="ac"><div class="ac-t">// Stock Volume by Category</div>${bar(Object.entries(catQ).sort((a,b)=>b[1]-a[1]),maxCQ,v=>v+' u')}</div>
    <div class="ac"><div class="ac-t">// Value by Category</div>${bar(Object.entries(catVal).sort((a,b)=>b[1]-a[1]),maxCV,v=>'₹'+v.toLocaleString('en-IN',{maximumFractionDigits:0}))}</div>
    <div class="ac"><div class="ac-t">// Critical Alerts</div>${lowItems.length?`<div style="display:flex;flex-direction:column;gap:7px">${lowItems.map(p=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;background:var(--black);border-left:2px solid ${p.qty===0?'var(--red)':'var(--amber)'}"><div><div style="font-weight:600;font-size:14px">${p.name}</div><div style="font-family:var(--font-m);font-size:9px;color:var(--muted);margin-top:2px">${p.supplier||'No supplier'}</div></div><span class="tag ${p.qty===0?'t-out':'t-lo'}">${p.qty} left</span></div>`).join('')}</div>`:'<div style="font-family:var(--font-m);font-size:10px;color:#00c850;letter-spacing:1px;padding:0.8rem 0">// All items well-stocked ✓</div>'}
    </div>
    <div class="ac" style="grid-column:1/-1"><div class="ac-t">// Stock Status Distribution</div><div class="bl">
      <div class="br"><span class="bll" style="color:#00c850">In Stock</span><div class="blt"><div class="blf" style="width:${(ok/tot*100).toFixed(0)}%;background:#00c850"></div></div><span class="blv" style="color:#00c850">${ok}</span></div>
      <div class="br"><span class="bll" style="color:var(--amber)">Low Stock</span><div class="blt"><div class="blf" style="width:${(low/tot*100).toFixed(0)}%;background:var(--amber)"></div></div><span class="blv" style="color:var(--amber)">${low}</span></div>
      <div class="br"><span class="bll" style="color:var(--red)">Out of Stock</span><div class="blt"><div class="blf" style="width:${(out/tot*100).toFixed(0)}%;background:var(--red)"></div></div><span class="blv" style="color:var(--red)">${out}</span></div>
    </div></div>`;
}

function stab(id){
  const ids=['inv','add','anal','log'];
  document.querySelectorAll('.tab').forEach((b,i)=>b.classList.toggle('on',ids[i]===id));
  document.querySelectorAll('.tp').forEach(p=>p.classList.remove('on'));
  document.getElementById('tp-'+id).classList.add('on');
  if(id==='inv')rTbl();if(id==='anal')rAnal();if(id==='log')rLog();
}

function buildTicker(){
  const items=P.length?[
    ...P.filter(p=>p.qty===0).map(p=>`<span class="ti"><span class="dot"></span>OUT: ${p.name}</span>`),
    ...P.filter(p=>p.qty>0&&p.qty<=(p.reorder||5)).map(p=>`<span class="ti hi"><span class="dot"></span>LOW: ${p.name} (${p.qty} left)</span>`),
    `<span class="ti"><span class="dot"></span>TOTAL VALUE: ₹${P.reduce((s,p)=>s+p.price*p.qty,0).toLocaleString('en-IN',{maximumFractionDigits:0})}</span>`,
    `<span class="ti"><span class="dot"></span>${P.length} PRODUCTS IN SYSTEM</span>`,
  ]:[`<span class="ti"><span class="dot"></span>SYSTEM READY</span>`,`<span class="ti"><span class="dot"></span>ADD YOUR FIRST PRODUCT</span>`];
  const html=items.join('<span style="color:var(--red-dim);margin:0 8px">◈</span>');
  const el=document.getElementById('ticker');
  if(el)el.innerHTML=html+'<span style="color:var(--red-dim);margin:0 20px">◈</span>'+html;
}

function doCSV(){
  if(!can('export')){toast('Export requires permission','e');return}
  if(!P.length){toast('No data to export','w');return}
  const h=['Name','SKU','Category','Price','Qty','Reorder','Total Value','Supplier','Location'];
  const rows=P.map(p=>[p.name,p.sku,p.category,p.price,p.qty,p.reorder||5,(p.price*p.qty).toFixed(2),p.supplier||'',p.location||''].join(','));
  const blob=new Blob([[h.join(','),...rows].join('\n')],{type:'text/csv'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='inventory_'+new Date().toISOString().slice(0,10)+'.csv';a.click();
  toast('CSV exported','s');
}

function toast(msg,type='s'){
  const w=document.getElementById('toastC'),el=document.createElement('div');
  const ic={s:'✓',e:'✕',w:'⚠',i:'◉'};
  el.className=`toast ${type}`;el.innerHTML=`<span>${ic[type]}</span><span>${msg}</span>`;
  w.appendChild(el);setTimeout(()=>el.remove(),3200);
}

// ── SEED DEMO DATA ──
if(!P.length){
  const demo=[
    {id:1,name:'Mechanical Keyboard',sku:'MKB-10234',category:'Electronics',price:3499,qty:12,reorder:5,supplier:'TechZone Ltd',location:'Rack A-1',added:new Date().toISOString()},
    {id:2,name:'Wireless Mouse',sku:'WMS-20198',category:'Electronics',price:999,qty:3,reorder:5,supplier:'TechZone Ltd',location:'Rack A-2',added:new Date().toISOString()},
    {id:3,name:'USB-C Docking Hub',sku:'USB-30456',category:'Electronics',price:1899,qty:0,reorder:3,supplier:'Gadget Plus',location:'Rack A-3',added:new Date().toISOString()},
    {id:4,name:'Ergonomic Chair',sku:'CHR-40123',category:'Furniture',price:22999,qty:5,reorder:2,supplier:'ErgoWorks IN',location:'Floor B',added:new Date().toISOString()},
    {id:5,name:'Standing Desk',sku:'DSK-50789',category:'Furniture',price:18500,qty:7,reorder:2,supplier:'ErgoWorks IN',location:'Floor B',added:new Date().toISOString()},
    {id:6,name:'Notebook A5 Premium',sku:'NTB-60012',category:'Books',price:299,qty:45,reorder:15,supplier:'PaperWorld',location:'Shelf C-1',added:new Date().toISOString()},
    {id:7,name:'Cotton Polo T-Shirt',sku:'CLT-70345',category:'Clothing',price:649,qty:4,reorder:8,supplier:'FabIndia Co',location:'Rack D-2',added:new Date().toISOString()},
    {id:8,name:'Specialty Coffee 500g',sku:'CFE-80678',category:'Food & Beverage',price:849,qty:22,reorder:10,supplier:'BeanFarm PVT',location:'Cold Store E',added:new Date().toISOString()},
    {id:9,name:'Precision Screwdriver Set',sku:'TLS-90901',category:'Tools',price:1299,qty:8,reorder:5,supplier:'ToolMart',location:'Rack F-4',added:new Date().toISOString()},
    {id:10,name:'Laptop Stand Aluminium',sku:'LST-11234',category:'Electronics',price:1799,qty:2,reorder:5,supplier:'Gadget Plus',location:'Rack A-4',added:new Date().toISOString()},
  ];
  P=demo;localStorage.setItem('ipro3',JSON.stringify(P));
}

// ── INIT ──
checkSession();