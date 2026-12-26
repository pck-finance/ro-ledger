import * as backend from './backend.js';
const $=i=>document.getElementById(i), pad=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
const sign=n=>(n>0?'+':n<0?'−':'')+fmt(n);
const cls=n=>n>0?'in':n<0?'out':'';
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const day=(s,o)=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString('th-TH-u-ca-buddhist',o)};
const short=s=>day(s,{day:'numeric',month:'short',year:'2-digit'});
const mem={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const put=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};

let init=false, db=null, me='', members=[], stops=[], entries=[], people=[], gotE=false, gotP=false, who=mem.get('ro-who')||'', type='in', editing='', busy=false, readonly=false, undo=null, toastT;

// เหรียญในภาพ
$('coins').innerHTML=[[60,232],[120,232],[180,232],[240,232],[300,232],[90,214],[150,214],[210,214],[270,214],[120,196],[180,196],[240,196]]
 .map(([x,y])=>`<path d="M${x-34} ${y-8}v10a34 11 0 0 0 68 0v-10z" fill="#d18a00"/><ellipse cx="${x}" cy="${y-8}" rx="34" ry="11" fill="#ffd23f"/><ellipse cx="${x}" cy="${y-8}" rx="23" ry="6.5" fill="none" stroke="#e8a913" stroke-width="2.5"/>`).join('');

const valid=e=>e&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&Number.isFinite(e.amount)&&(e.type==='in'||e.type==='out');
const val=e=>e.type==='in'?e.amount:-e.amount;
const name=id=>people.find(p=>p.id===id)?.name||'ไม่ระบุชื่อ';
const sum=a=>{let i=0,o=0;for(const e of a)e.type==='in'?i+=e.amount:o+=e.amount;return{i,o,n:i-o}};
// ประเภทที่คนนี้ลงบ่อยที่สุด ใช้เป็นค่าเริ่มต้นของฟอร์ม
const usual=id=>{let n=0;for(const e of entries)if(e.who===id)n+=e.type==='in'?1:-1;return n>0?'in':n<0?'out':type};
const say=(t,bad)=>{$('note').textContent=t;$('note').hidden=!t};
function toast(t,fn){undo=fn||null;$('toast').firstChild.textContent=t;$('toast').lastChild.hidden=!fn;$('toast').hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>$('toast').hidden=true,fn?9000:3000)}
function fail(e){
  const c=e?.code;
  toast(c==='permission-denied'?'บันทึกไม่ได้ บัญชีนี้ไม่มีสิทธิ์ หรือข้อมูลไม่ถูกรูปแบบ':
    c==='resource-exhausted'?'ใช้เกินโควตาฟรีของวันนี้แล้ว ลองใหม่พรุ่งนี้':c==='not-found'?'รายการนี้ถูกลบไปแล้ว':'บันทึกไม่ได้ ลองกดอีกครั้ง');
}

// เน็ตช้าเกิน 8 วินาที: ไม่ให้ฟอร์มค้าง Firebase จะส่งต่อให้เองเมื่อเน็ตกลับมา
async function send(p){
  const slow=await Promise.race([p.then(()=>false),new Promise(r=>setTimeout(()=>r(true),8000))]);
  if(slow){say('เน็ตช้า รายการล่าสุดยังส่งไม่ถึง อย่าเพิ่งปิดหน้านี้');p.then(()=>say(''),e=>{say('');fail(e)})}
}

function days(){ // รวมยอดต่อวัน พร้อมยอดสะสมจากทุกรายการ
  const m=new Map();for(const e of entries)(m.get(e.date)||m.set(e.date,[]).get(e.date)).push(e);
  let run=0;return[...m.keys()].sort().map(d=>{const s=sum(m.get(d));run+=s.n;return{d,...s,run}});
}
function options(el,list,first){const v=el.value;put(el,`<option value="">${first}</option>`+list.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join(''));el.value=v;if(el.selectedIndex<0)el.value=''}

function draw(){
  if(!gotE)return;
  const all=sum(entries), now=ymd(new Date()), t=sum(entries.filter(e=>e.date===now));
  $('net').textContent=(all.n<0?'−':'')+'฿'+fmt(all.n);
  $('allin').textContent=sign(all.i);$('allout').textContent=sign(-all.o);
  $('todayline').innerHTML=`<span>วันนี้รับ <b class="num">${fmt(t.i)}</b></span><span>จ่าย <b class="num">${fmt(t.o)}</b></span><span>เหลือ <b class="num">${sign(t.n)||0}</b></span>`;
  const ds=days();
  options($('month'),[...new Set(ds.map(x=>x.d.slice(0,7)))].reverse().map(m=>[m,day(m+'-01',{month:'long',year:'numeric'})]),'ทุกเดือน');
  const mo=$('month').value, shown=ds.filter(x=>x.d.startsWith(mo)).reverse(), max=Math.max(1,...shown.flatMap(x=>[x.i,x.o]));
  const bar=(n,c)=>n?`<span class="bar ${c}"><i style="width:calc((100% - 78px)*${n/max})"></i><span class="num">${c==='in'?'+':'−'}${fmt(n)}</span></span>`:'';
  put($('days'),shown.length?`<div class="day cap"><span>วันที่</span><span>รับและจ่าย</span><span class="r">เหลือวันนั้น</span><span class="r">ยอดสะสม</span></div>`+
    shown.map(x=>`<button type="button" class="day" data-d="${x.d}" title="ดูรายการของวันนี้"><span class="d num">${esc(short(x.d))}</span><span class="b">${bar(x.i,'in')}${bar(x.o,'out')}</span><span class="r"><span class="k">เหลือวันนั้น</span><span class="num ${cls(x.n)}">${sign(x.n)}</span></span><span class="r"><span class="k">ยอดสะสม</span><span class="num">${x.run<0?'−':''}${fmt(x.run)}</span></span></button>`).join('')
    :'<p class="empty">ยังไม่มีรายการ พอลงรายการแรกแล้ว ยอดของแต่ละวันจะขึ้นตรงนี้</p>');

  const inMonth=entries.filter(e=>e.date.startsWith(mo));
  put($('people'),people.map(p=>{const s=sum(inMonth.filter(e=>e.who===p.id));return`<tr><td>${esc(p.name)}</td><td class="num in">${fmt(s.i)}</td><td class="num out">${fmt(s.o)}</td><td class="num">${s.n<0?'−':''}${fmt(s.n)}</td></tr>`}).join(''));
  const mn=sum(inMonth).n;
  $('split').textContent=people.length>1&&mn>0?`ถ้าแบ่งกำไรเท่ากัน ${people.length} คน จะได้คนละ ${fmt(mn/people.length)} บาท`:'';

  options($('fwho'),people.map(p=>[p.id,p.name]),'ทุกคน');
  const q=$('q').value.trim().toLowerCase(), fw=$('fwho').value, ft=$('ftype').value;
  const hit=inMonth.filter(e=>(!fw||e.who===fw)&&(!ft||e.type===ft)&&(!q||String(e.item||'').toLowerCase().includes(q)));
  $('count').textContent=hit.length+' รายการ'+(mo?' ใน'+day(mo+'-01',{month:'long',year:'numeric'}):'');
  let last='',h='';
  for(const e of hit){
    if(e.date!==last){h+=(last?'</div>':'')+`<div class="grp" id="d-${e.date}"><h3 style="padding-bottom:6px">${esc(day(e.date,{weekday:'long',day:'numeric',month:'long',year:'numeric'}))}</h3>`;last=e.date}
    h+=`<div class="e"><div><b>${esc(e.item||(e.type==='in'?'รายรับ (ไม่ได้ระบุของ)':'รายจ่าย (ไม่ได้ระบุ)'))}</b><div class="soft" style="font-size:14px">${esc(name(e.who))}${e.time?' · '+esc(e.time):''}</div></div><span class="num ${e.type}">${sign(val(e))}</span>${readonly?'':`<div class="row"><button type="button" data-edit="${esc(e.id)}">แก้ไข</button><button type="button" data-del="${esc(e.id)}">ลบ</button></div>`}</div>`;
  }
  put($('list'),h?h+'</div>':`<p class="empty">${entries.length?'ไม่พบรายการที่ตรงกับตัวกรอง':'ยังไม่มีรายการ'}</p>`);
  put($('items'),[...new Set(entries.map(e=>e.item).filter(Boolean))].slice(0,80).map(x=>`<option value="${esc(x)}">`).join(''));
}
function form(){
  if(gotP&&!people.some(p=>p.id===who))who=people[0]?.id||'';
  put($('whos'),people.length?people.map(p=>`<button type="button" data-w="${esc(p.id)}">${esc(p.name)}</button>`).join(''):`<span class="soft">${gotP?'เพิ่มชื่อก่อนที่ “แก้ชื่อหรือเพิ่มคน” ด้านล่าง':'กำลังโหลด…'}</span>`);
  for(const b of $('whos').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.w===who);
  for(const b of $('kinds').children)b.setAttribute('aria-pressed',b.dataset.t===type);
  $('itemlab').textContent=type==='in'?'ขายอะไร':'จ่ายค่าอะไร';
  $('item').placeholder=type==='in'?'เช่น โล่ 4 อัน':'เช่น ค่าบอท';
  $('ftitle').textContent=editing?'แก้ไขรายการ':'ลงรายการ';
  $('save').textContent=busy?'กำลังบันทึก…':editing?'บันทึกการแก้ไข':'บันทึก';
  $('save').disabled=busy||readonly||!db||!gotE||!who;$('cancel').hidden=!editing;
}
function first(){if(init||!gotE||!gotP)return;init=true;if(!editing&&!$('amount').value){type=usual(who);form()}}
function names(){
  if($('names').contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
  put($('names'),people.map((p,i)=>`<div class="row"><input id="n-${i}" data-p="${esc(p.id)}" value="${esc(p.name)}" maxlength="40" aria-label="ชื่อ"><button type="button" data-ren="${esc(p.id)}">บันทึก</button></div>`).join('')+`<div class="row"><input id="n-new" maxlength="40" placeholder="ชื่อคนใหม่" aria-label="ชื่อคนใหม่"><button type="button" data-ren="">เพิ่ม</button></div>`);
}
function reset(){editing='';for(const i of['amount','item','date','time'])$(i).value=''}

$('whos').onclick=e=>{const b=e.target.closest('button');if(b){who=b.dataset.w;if(!editing){mem.set('ro-who',who);if(!$('amount').value)type=usual(who)}form()}};
$('kinds').onclick=e=>{const b=e.target.closest('button');if(b){type=b.dataset.t;form()}};
$('amount').oninput=e=>{const s=e.target.value.trim()[0];$('amount').setCustomValidity('');if(s==='+'||s==='-'||s==='−'){type=s==='+'?'in':'out';form()}};
$('cancel').onclick=()=>{reset();who=mem.get('ro-who')||who;type=usual(who);form()};
$('form').onsubmit=async ev=>{
  ev.preventDefault();if(busy||!db||!who||readonly)return;
  const raw=$('amount').value.replace(/[,\s฿]/g,'').replace(/^[+\-−]/,''), n=Math.round(Number(raw)*100)/100;
  if(!/^\d*\.?\d+$|^\d+\.$/.test(raw)||!(n>0)){$('amount').setCustomValidity('ใส่ตัวเลขมากกว่า 0');$('amount').reportValidity();return}
  const d=new Date(), old=entries.find(x=>x.id===editing), date=$('date').value;
  const rec={who,type,amount:n,item:$('item').value.trim(),date:date||ymd(d),time:$('time').value||(date?'':pad(d.getHours())+':'+pad(d.getMinutes()))};
  busy=true;form();
  try{
    await send(editing?db.doc('entries/'+editing).update(rec):db.collection('entries').doc().set({...rec,created:Date.now()}));
    toast(editing?'แก้ไขแล้ว':`ลงแล้ว ${type==='in'?'+':'−'}${fmt(n)} ${rec.item}`);reset();if(old)who=mem.get('ro-who')||who;type=usual(who);
  }catch(e){fail(e)}
  busy=false;form();
};
$('list').onclick=async ev=>{
  const b=ev.target.closest('button');if(!b)return;const id=b.dataset.edit||b.dataset.del, e=entries.find(x=>x.id===id);if(!e||!db)return;
  if(b.dataset.edit){editing=id;who=e.who;type=e.type;$('amount').value=e.amount;$('item').value=e.item||'';$('date').value=e.date;$('time').value=e.time||'';form();$('form').scrollIntoView({block:'start'});$('amount').focus({preventScroll:true});return}
  b.disabled=true;const{id:_,...body}=e;
  try{await send(db.doc('entries/'+id).delete());if(editing===id){reset();form()}toast('ลบ '+(e.item||'รายการ')+' '+sign(val(e))+' แล้ว',()=>db.doc('entries/'+id).set(body))}
  catch(x){b.disabled=false;fail(x)}
};
$('toast').lastChild.onclick=async()=>{const f=undo;undo=null;$('toast').hidden=true;try{await f?.()}catch(e){fail(e)}};
$('names').onclick=async ev=>{
  const b=ev.target.closest('button');if(!b||!db||readonly)return;const inp=b.previousElementSibling, v=inp.value.trim();if(!v)return;
  b.disabled=true;
  try{
    if(b.dataset.ren)await send(db.doc('people/'+b.dataset.ren).update({name:v}));
    else{await send(db.collection('people').doc().set({name:v,order:Date.now()}));inp.value=''}
    toast('บันทึกชื่อแล้ว');
  }catch(e){fail(e)}
  b.disabled=false;names();
};
$('days').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;$('q').value=$('fwho').value=$('ftype').value='';draw();$('d-'+b.dataset.d)?.scrollIntoView({block:'start'})};
$('copy').onclick=async()=>{
  const mo=$('month').value, ds=days().filter(x=>x.d.startsWith(mo));
  const t=ds.map(x=>`${short(x.d)}: รับ ${fmt(x.i)} | จ่าย ${fmt(x.o)} | เหลือ ${sign(x.n)||0}`).join('\n')+(ds.length?`\nยอดสะสม ${ds.at(-1).run<0?'−':''}${fmt(ds.at(-1).run)} บาท`:'');
  try{await navigator.clipboard.writeText(t);toast('คัดลอกแล้ว วางในแชตได้เลย')}catch{toast('เบราว์เซอร์ไม่ให้คัดลอก')}
};
for(const i of['q','fwho','ftype','month'])$(i).addEventListener('input',draw);

// ---------- คนที่เข้าใช้ได้ ----------
function drawMembers(){put($('members'),members.map(m=>`<div class="row"><span style="overflow-wrap:anywhere">${esc(m)}${m===me?' <span class="soft">(คุณ)</span>':''}</span>${m===me?'':`<button type="button" data-kick="${esc(m)}">เอาออก</button>`}</div>`).join(''))}
$('members').onclick=async ev=>{
  const b=ev.target.closest('[data-kick]');if(!b||!db)return;const m=b.dataset.kick;b.disabled=true;
  try{await send(db.collection('members').doc(m).delete());toast('เอา '+m+' ออกแล้ว',()=>db.collection('members').doc(m).set({added:Date.now()}))}catch(e){b.disabled=false;fail(e)}
};
$('invite').onsubmit=async ev=>{
  ev.preventDefault();const m=$('mail').value.trim().toLowerCase();if(!db||!m)return;
  if(members.includes(m)){toast('มีอีเมลนี้อยู่แล้ว');return}
  try{await send(db.collection('members').doc(m).set({added:Date.now()}));$('mail').value='';toast('เพิ่มแล้ว ส่งลิงก์ให้เพื่อนได้เลย')}catch(e){fail(e)}
};

// ---------- สำรองและนำเข้า ----------
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify({people,entries},null,1)],{type:'application/json'}));
  a.download='ro-backup-'+ymd(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value='';if(!f||!db||!gotE||!gotP)return;
  let d;try{d=JSON.parse(await f.text())}catch{}
  const okId=x=>typeof x?.id==='string'&&/^[\w-]{1,100}$/.test(x.id);
  if(!Array.isArray(d?.entries)||!Array.isArray(d?.people)){toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของบัญชี RO');return}
  const P=d.people.filter(p=>okId(p)&&p.name&&!people.some(x=>x.id===p.id)), all=d.entries.filter(e=>okId(e)&&valid(e)&&e.amount>0), E=all.filter(e=>!entries.some(x=>x.id===e.id));
  $('import').disabled=true;
  try{ // รหัสที่มีอยู่แล้วจะข้าม จึงไม่ทับรายการเดิม
    for(const p of P)await send(db.doc('people/'+p.id).set({name:String(p.name).slice(0,40),order:Number(p.order)||0}));
    for(const e of E)await send(db.doc('entries/'+e.id).set({who:String(e.who),type:e.type,amount:e.amount,item:String(e.item||'').slice(0,200),date:e.date,time:String(e.time||'').slice(0,5),created:Number(e.created)||0}));
    toast(`นำเข้า ${E.length} รายการ`+(all.length>E.length?` ข้าม ${all.length-E.length} รายการที่มีอยู่แล้ว`:''));
  }catch(e){fail(e)}
  $('import').disabled=false;
};

// ---------- ล็อกอิน ----------
function gate(msg,{login,retry,swap}={}){
  $('gate').hidden=!msg;$('sums').hidden=!!msg;document.querySelector('main').hidden=!!msg;
  $('gmsg').textContent=msg||'';$('login').hidden=!login;$('retry').hidden=!retry;$('swap').hidden=!swap;
}
function stop(){stops.forEach(f=>f());stops=[];db=null;gotE=gotP=init=false;entries=[];people=[];members=[]}
function connect(){
  stop();gate('กำลังโหลดข้อมูล…');
  const late=setTimeout(()=>{if(gotE)say('ข้อมูลอาจไม่ล่าสุด เช็กอินเทอร์เน็ต');else gate('ยังโหลดข้อมูลไม่ได้ เช็กอินเทอร์เน็ต ระบบจะลองต่อให้เอง',{retry:true})},10000);
  const bad=e=>{clearTimeout(late);stop();say('');
    e?.code==='permission-denied'?gate(`อีเมล ${me} ยังไม่ได้รับอนุญาต ให้คนที่ใช้งานอยู่เพิ่มอีเมลนี้ที่ “คนที่เข้าใช้ได้”`,{retry:true,swap:true})
      :gate('หลุดจากฐานข้อมูล ลองใหม่อีกครั้ง',{retry:true})};
  const on=(c,fn)=>stops.push(backend.db.collection(c).onSnapshot(s=>{
    if(s.metadata.fromCache&&s.empty)return;
    if(!s.metadata.fromCache)clearTimeout(late);
    fn(s.docs.map(x=>({...x.data(),id:x.id})));
    if(gotE&&gotP&&!$('gate').hidden)gate('');
  },bad));
  db=backend.db;
  on('people',a=>{gotP=true;people=a.sort((x,y)=>(x.order||0)-(y.order||0));form();names();draw();first()});
  on('entries',a=>{gotE=true;const k=e=>e.date+(e.time||'')+'|'+String(e.created||0).padStart(15,'0');
    entries=a.filter(valid).sort((x,y)=>k(x)<k(y)?1:-1);form();draw();first()});
  on('members',a=>{members=a.map(x=>x.id).sort();drawMembers()});
}
$('login').onclick=$('swap').onclick=async()=>{
  try{await backend.signIn()}catch(e){
    if(/popup-closed|cancelled/.test(e?.code))return;
    toast(e?.code==='auth/popup-blocked'?'เบราว์เซอร์บล็อกหน้าต่างล็อกอิน อนุญาตป๊อปอัปแล้วลองใหม่':e?.code==='auth/unauthorized-domain'?'ยังไม่ได้เพิ่มโดเมนนี้ใน Firebase (Authorized domains)':'ล็อกอินไม่ได้ ลองเปิดใน Chrome หรือ Safari');
  }
};
$('retry').onclick=()=>me?connect():location.reload();
// โหลดหน้าใหม่เพื่อไม่ให้ยอดเงินค้างอยู่ในหน้า
$('logout').onclick=async()=>{await backend.signOut();location.reload()};

form();names();
if(!backend.configured)gate('ยังไม่ได้ตั้งค่า Firebase ดูวิธีใน README');
else try{
  await backend.load();
  backend.onUser(u=>{
    me=(u?.email||'').toLowerCase();$('me').textContent=me;say('');reset();
    if(me)connect();else{stop();gate('จดรายรับรายจ่ายร่วมกับเพื่อน เข้าสู่ระบบเพื่อดูยอด',{login:true})}
  });
}catch{gate('โหลดระบบไม่สำเร็จ เช็กอินเทอร์เน็ต',{retry:true})}
