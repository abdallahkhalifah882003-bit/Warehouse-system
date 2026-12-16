// ربط النظام بـ Firebase: دخول باسم مستخدم + قاعدة بيانات + صلاحيات
firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(),fs=firebase.firestore();
fs.settings({ignoreUndefinedProperties:true,experimentalAutoDetectLongPolling:true});
fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
const DOM='@wh-system.app',toEm=u=>{u=u.trim().toLowerCase();return u.includes('@')?u:u+DOM},V=()=>document.getElementById('v'),G=i=>document.getElementById(i);
const RL={admin:'مدير',user:'مستخدم عادي',viewer:'متابع'},UOK=/^[a-z0-9._-]{3,}$/;
const ERR={'auth/invalid-credential':'اسم المستخدم أو كلمة المرور غلط','auth/wrong-password':'كلمة المرور غلط','auth/user-not-found':'اسم المستخدم مش موجود','auth/invalid-email':'اسم المستخدم فيه رموز غلط','auth/operation-not-allowed':'فعّل Email/Password من Authentication ← Sign-in method','auth/network-request-failed':'مشكلة في النت','auth/too-many-requests':'محاولات كتير، استنى شوية','auth/invalid-api-key':'الـ apiKey في config.js غلط','auth/unauthorized-domain':'ضيف الدومين في Authorized domains','auth/configuration-not-found':'فعّل Authentication في Firebase','auth/email-already-in-use':'اسم المستخدم ده مستخدم بالفعل'};
let ME_USER=null,__busy=false;
const __authReady=new Promise(res=>{auth.onAuthStateChanged(async u=>{
 if(__busy)return;
 if(!u){showLogin();return}
 let s=null;try{s=await fs.doc('users/'+u.uid).get()}catch(e){}
 if(!s||!s.exists||!s.data().role||s.data().role=='none'){V().innerHTML="<div class='card bad'>حسابك لسه متفعّلش أو اتوقف. كلّم المدير.<br><button class='pri' onclick='lo()'>خروج</button></div>";return}
 ME_USER={id:u.uid,name:s.data().name||u.email,role:s.data().role};
 G('who').textContent=ME_USER.name+' ('+(RL[ME_USER.role]||'')+')';res()})});
function lo(){auth.signOut().then(()=>location.reload())}
async function showLogin(){let first=true,ce='';try{first=!(await fs.doc('config/setup').get()).exists}catch(e){ce=e.code||e.message}
 V().innerHTML=`<div class='card'><b>تسجيل الدخول</b><label>اسم المستخدم<input id='lu' autocomplete='username' autocapitalize='none'></label><label>كلمة المرور<span style='display:flex;gap:6px'><input id='lp' type='password' autocomplete='current-password'><button id='le' type='button'>👁</button></span></label><button class='pri' id='lg2'>دخول</button><div id='lm' class='bad'>${ce?'تنبيه الاتصال بقاعدة البيانات: '+ce:''}</div>${first?"<hr><button id='fs' class='pri' style='background:#157347'>أول تشغيل: إنشاء مدير النظام</button>":''}</div>`;
 G('le').onclick=()=>{const p=G('lp');p.type=p.type=='password'?'text':'password'};
 const go2=async()=>{try{await auth.signInWithEmailAndPassword(toEm(G('lu').value),G('lp').value)}catch(e){G('lm').textContent=(ERR[e.code]||'خطأ')+' ['+(e.code||e.message)+']'}};
 G('lg2').onclick=go2;G('lp').onkeydown=e=>{if(e.key=='Enter')go2()};if(first)G('fs').onclick=showSetup}
function showSetup(){V().innerHTML=`<div class='card'><b>إنشاء مدير النظام (مرة واحدة)</b><label>الاسم<input id='sn'></label><label>اسم المستخدم (إنجليزي وأرقام، 3 على الأقل)<input id='su' autocapitalize='none'></label><label>كلمة المرور (6 على الأقل)<input id='sp' type='text'></label><button class='pri' id='sg'>إنشاء</button><div id='sm' class='bad'></div></div>`;
 G('sg').onclick=async()=>{const m=G('sm');try{const u=G('su').value.trim().toLowerCase(),p=G('sp').value,n=G('sn').value.trim();
  if(!UOK.test(u))throw {message:'اسم المستخدم: 3 حروف إنجليزي أو أرقام على الأقل'};if(p.length<6)throw {message:'كلمة المرور قصيرة'};
  __busy=true;const c=await auth.createUserWithEmailAndPassword(toEm(u),p);const b=fs.batch();
  b.set(fs.doc('config/setup'),{by:c.user.uid,ts:Date.now()});b.set(fs.doc('users/'+c.user.uid),{name:n||u,username:u,email:toEm(u),role:'admin'});await b.commit();location.reload()}
  catch(e){__busy=false;m.textContent=(ERR[e.code]||e.message||'تعذر')+(e.code?' ['+e.code+']':'')}}}
function chPw(){V().innerHTML=`<div class='card'><b>تغيير كلمة المرور</b><label>كلمة المرور الحالية<input id='p0' type='password'></label><label>كلمة المرور الجديدة (6 على الأقل)<input id='p1' type='password'></label><button class='pri' id='pg'>حفظ</button><div id='pm2'></div></div>`;
 G('pg').onclick=async()=>{const m=G('pm2');try{const u=auth.currentUser,p1=G('p1').value;if(p1.length<6)throw {message:'كلمة المرور الجديدة قصيرة'};
  await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email,G('p0').value));await u.updatePassword(p1);m.className='ok';m.textContent='تم تغيير كلمة المرور ✓'}
  catch(e){m.className='bad';m.textContent=(e.code=='auth/invalid-credential'||e.code=='auth/wrong-password')?'كلمة المرور الحالية غلط':(e.message||'تعذر')}}}
window.claude={use:async n=>{await __authReady;if(n=='db')return fs;
 if(n=='user')return{isOwner:async()=>ME_USER.role=='admin',canEdit:async()=>ME_USER.role=='admin',me:async()=>({id:ME_USER.id,name:ME_USER.name})}}};
// ---- المستخدمون (للمدير)
async function drawUsers(){
 if(!ME_USER||ME_USER.role!='admin'){V().innerHTML="<div class='card mut'>للمدير فقط</div>";return}
 V().innerHTML=`<div class='card'><b>إضافة مستخدم</b><label>الاسم<input id='un'></label><label>اسم المستخدم للدخول (إنجليزي وأرقام)<input id='ue' autocapitalize='none'></label><label>كلمة المرور (6 على الأقل)<input id='up' type='text'></label><label>النوع<select id='ur'><option value='user'>مستخدم عادي — يسجل العمليات</option><option value='viewer'>متابع — مشاهدة فقط</option><option value='admin'>مدير</option></select></label><button class='pri' id='ua'>إضافة</button><div id='um' class='bad'></div></div><div id='ul'></div><div class='card'><b>تهيئة أولية (مرة واحدة)</b><div class='mut'>لو قاعدة البيانات فاضية: ارفع ملف الاستيراد الموحد علشان تتعمل المخازن الـ12 من شيت المخازن.</div><input id='sf' type='file' accept='.xlsx'><div id='sm'></div></div>`;
 G('ua').onclick=async()=>{const m=G('um');try{const u=G('ue').value.trim().toLowerCase(),p=G('up').value,n=G('un').value.trim(),r=G('ur').value;
  if(!UOK.test(u))throw 'اسم المستخدم: 3 حروف إنجليزي أو أرقام على الأقل';if(p.length<6)throw 'كلمة المرور 6 على الأقل';
  const sec=firebase.apps.find(a=>a.name=='sec')||firebase.initializeApp(firebaseConfig,'sec');
  const c=await sec.auth().createUserWithEmailAndPassword(toEm(u),p);await fs.doc('users/'+c.user.uid).set({name:n||u,username:u,email:toEm(u),role:r});await sec.auth().signOut();
  m.className='ok';m.textContent='تمت الإضافة ✓ — اسم المستخدم: '+u;G('up').value='';loadUsers()}catch(x){m.className='bad';m.textContent=typeof x=='string'?x:((ERR[x.code]||x.message)||'تعذرت الإضافة')}};
 G('sf').onchange=async ev=>{const o=G('sm'),f=ev.target.files[0];if(!f)return;try{
  if((await fs.collection('wh').get()).size){o.textContent='المخازن موجودة بالفعل';return}
  const wb=XLSX.read(await f.arrayBuffer()),r=XLSX.utils.sheet_to_json(wb.Sheets['المخازن'],{header:1,defval:''}).slice(1).filter(x=>String(x[1]).trim());
  let i=0;for(const x of r){i++;await fs.doc('wh/w'+String(i).padStart(2,'0')).set({name:String(x[1]).trim(),main:String(x[2]).trim()=='رئيسي'})}o.textContent='تم إنشاء '+i+' مخزن ✓'}catch(e){o.textContent='تعذر: '+(e.message||'')}};
 loadUsers()}
async function loadUsers(){const s=await fs.collection('users').get(),R={admin:'مدير',user:'مستخدم عادي',viewer:'متابع (مشاهدة)',none:'موقوف'};
 G('ul').innerHTML=`<div class='card'><b>المستخدمون</b><div class='w'><table><tr><th>الاسم</th><th>اسم الدخول</th><th>النوع</th></tr>${s.docs.map(d=>{const u=d.data();return `<tr><td>${esc(u.name)}</td><td>${esc(u.username||u.email||'')}</td><td><select data-u='${d.id}'>${Object.entries(R).map(([k,l])=>`<option value='${k}' ${u.role==k?'selected':''}>${l}</option>`).join('')}</select></td></tr>`}).join('')}</table></div><div class='mut'>لو حد نسي كلمة المرور: غيّر نوعه لـ "موقوف" وضيفله اسم مستخدم جديد.</div></div>`;
 document.querySelectorAll('[data-u]').forEach(sel=>sel.onchange=async()=>{try{await fs.doc('users/'+sel.dataset.u).update({role:sel.value})}catch(e){sel.style.outline='2px solid red'}})}
