// يربط النظام بـ Firebase: تسجيل دخول + قاعدة بيانات + صلاحيات
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),fs=firebase.firestore();
fs.settings({ignoreUndefinedProperties:true});
fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
let ME_USER=null;
const __authReady=new Promise(res=>{
 auth.onAuthStateChanged(async u=>{
  const v=document.getElementById('v');
  if(!u){showLogin();return}
  let s=null;try{s=await fs.doc('users/'+u.uid).get()}catch(e){}
  if(!s||!s.exists||!s.data().role||s.data().role=='none'){v.innerHTML="<div class='card bad'>حسابك لسه متفعّلش أو اتوقف. كلّم المدير.<br><button class='pri' onclick='lo()'>خروج</button></div>";return}
  ME_USER={id:u.uid,name:s.data().name||u.email,role:s.data().role};
  document.getElementById('who').textContent=ME_USER.name+' ('+({admin:'مدير',user:'موظف',viewer:'متابعة'}[ME_USER.role]||'')+')';
  res()})});
function lo(){auth.signOut().then(()=>location.reload())}
function showLogin(){document.getElementById('v').innerHTML="<div class='card'><b>تسجيل الدخول</b><label>الإيميل<input id='le' type='email' autocomplete='username'></label><label>كلمة السر<input id='lp' type='password' autocomplete='current-password'></label><button class='pri' id='lg2'>دخول</button><div id='lm' class='bad'></div></div>";
 const go2=async()=>{try{await auth.signInWithEmailAndPassword(document.getElementById('le').value.trim(),document.getElementById('lp').value)}catch(e){document.getElementById('lm').textContent='الإيميل أو كلمة السر غلط'}};
 document.getElementById('lg2').onclick=go2;document.getElementById('lp').onkeydown=e=>{if(e.key=='Enter')go2()}}
window.claude={use:async n=>{await __authReady;if(n=='db')return fs;
 if(n=='user')return{isOwner:async()=>ME_USER.role=='admin',canEdit:async()=>ME_USER.role=='admin',me:async()=>({id:ME_USER.id,name:ME_USER.name})}}};
// ---- المستخدمون (للمدير)
async function drawUsers(){const v=document.getElementById('v');
 if(!ME_USER||ME_USER.role!='admin'){v.innerHTML="<div class='card mut'>للمدير فقط</div>";return}
 v.innerHTML=`<div class='card'><b>إضافة مستخدم</b><label>الاسم<input id='un'></label><label>الإيميل<input id='ue' type='email'></label><label>كلمة السر (6 حروف أو أكتر)<input id='up' type='text'></label><label>الصلاحية<select id='ur'><option value='user'>موظف — تسجيل عمليات</option><option value='viewer'>مدير متابعة — مشاهدة فقط</option><option value='admin'>مدير كامل</option></select></label><button class='pri' id='ua'>إضافة</button><div id='um' class='bad'></div></div><div id='ul'></div><div class='card'><b>تهيئة أولية (مرة واحدة)</b><div class='mut'>لو قاعدة البيانات فاضية: ارفع ملف الاستيراد الموحد علشان تتعمل المخازن الـ12 من شيت المخازن.</div><input id='sf' type='file' accept='.xlsx'><div id='sm'></div></div>`;
 document.getElementById('ua').onclick=async()=>{const m=document.getElementById('um');try{const e=document.getElementById('ue').value.trim(),p=document.getElementById('up').value,n=document.getElementById('un').value.trim(),r=document.getElementById('ur').value;
  if(!e||p.length<6)throw 'اكتب الإيميل وكلمة سر 6 حروف على الأقل';
  const sec=firebase.apps.find(a=>a.name=='sec')||firebase.initializeApp(firebaseConfig,'sec');
  const c=await sec.auth().createUserWithEmailAndPassword(e,p);await fs.doc('users/'+c.user.uid).set({name:n||e,email:e,role:r});await sec.auth().signOut();
  m.className='ok';m.textContent='تمت الإضافة ✓';document.getElementById('up').value='';loadUsers()}catch(x){m.className='bad';m.textContent=typeof x=='string'?x:(x.message||'تعذرت الإضافة')}};
 document.getElementById('sf').onchange=async ev=>{const o=document.getElementById('sm'),f=ev.target.files[0];if(!f)return;try{
  if((await fs.collection('wh').get()).size){o.textContent='المخازن موجودة بالفعل';return}
  const wb=XLSX.read(await f.arrayBuffer()),r=XLSX.utils.sheet_to_json(wb.Sheets['المخازن'],{header:1,defval:''}).slice(1).filter(x=>String(x[1]).trim());
  let i=0;for(const x of r){i++;await fs.doc('wh/w'+String(i).padStart(2,'0')).set({name:String(x[1]).trim(),main:String(x[2]).trim()=='رئيسي'})}o.textContent='تم إنشاء '+i+' مخزن ✓'}catch(e){o.textContent='تعذر: '+(e.message||'')}};
 loadUsers()}
async function loadUsers(){const s=await fs.collection('users').get(),R={admin:'مدير كامل',viewer:'مدير متابعة (مشاهدة)',user:'موظف (تسجيل عمليات)',none:'موقوف'};
 document.getElementById('ul').innerHTML=`<div class='card'><b>المستخدمون</b><div class='w'><table><tr><th>الاسم</th><th>الإيميل</th><th>الصلاحية</th></tr>${s.docs.map(d=>{const u=d.data();return `<tr><td>${esc(u.name)}</td><td>${esc(u.email||'')}</td><td><select data-u='${d.id}'>${Object.entries(R).map(([k,l])=>`<option value='${k}' ${u.role==k?'selected':''}>${l}</option>`).join('')}</select></td></tr>`}).join('')}</table></div></div>`;
 document.querySelectorAll('[data-u]').forEach(sel=>sel.onchange=async()=>{try{await fs.doc('users/'+sel.dataset.u).update({role:sel.value})}catch(e){sel.style.outline='2px solid red'}})}
