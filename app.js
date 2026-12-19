(() => {
  'use strict';
  const ADMIN_EMAIL = 'tahaflasy@gmail.com';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => new Intl.NumberFormat('fa-IR').format(Math.round(Number(n)||0));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let auth=null, db=null, currentUser=null, loans=[], notices=[], branch={};
  function toast(message){ const el=$('toast'); if(!el)return; el.textContent=message; el.classList.remove('hidden'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.add('hidden'),3500); }
  function showModal(title, html){ const old=$('detailModal'); if(old)old.remove(); const wrap=document.createElement('div'); wrap.id='detailModal';wrap.className='modal-backdrop';wrap.innerHTML=`<div class="modal"><button class="modal-close" aria-label="بستن">×</button><h3>${esc(title)}</h3>${html}</div>`;document.body.appendChild(wrap);wrap.addEventListener('click',e=>{if(e.target===wrap||e.target.classList.contains('modal-close'))wrap.remove();}); }
  function setupFirebase(){
    const cfg=window.FIREBASE_CONFIG;
    if(!window.firebase||!cfg||!cfg.apiKey||cfg.apiKey==='YOUR_API_KEY'){console.warn('Firebase config is not set.');renderLoans([]);renderNews([]);return false;}
    try{if(!firebase.apps.length)firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();auth.onAuthStateChanged(user=>{currentUser=user;renderProfile();});loadPublicData();return true;}catch(e){console.error(e);toast('راه‌اندازی Firebase ناموفق بود؛ تنظیمات را بررسی کنید.');return false;}
  }
  async function loadPublicData(){
    if(!db)return;
    // Fetch each public section independently so one failed request does not
    // make the whole website look broken or show a misleading Firestore-rules warning.
    const results = await Promise.allSettled([
      db.collection('loanPlans').get(),
      db.collection('notices').get(),
      db.collection('settings').doc('branch').get()
    ]);
    let successCount = 0;
    const [loanResult, noticeResult, branchResult] = results;

    if(loanResult.status === 'fulfilled'){
      loans = loanResult.value.docs
        .map(d => ({id:d.id,...d.data()}))
        .filter(x => x.published !== false);
      successCount++;
      renderLoans(loans);
    }else{
      console.warn('Loan plans could not be loaded:', loanResult.reason);
    }

    if(noticeResult.status === 'fulfilled'){
      notices = noticeResult.value.docs
        .map(d => ({id:d.id,...d.data()}))
        .filter(x => x.published !== false)
        .sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));
      successCount++;
      renderNews(notices);
    }else{
      console.warn('Notices could not be loaded:', noticeResult.reason);
    }

    if(branchResult.status === 'fulfilled'){
      branch = branchResult.value.exists ? branchResult.value.data() : {};
      successCount++;
      renderBranch(branch);
    }else{
      console.warn('Branch settings could not be loaded:', branchResult.reason);
    }

    if(successCount === 0){
      toast('ارتباط با سرویس اطلاعات برقرار نشد؛ اتصال اینترنت را بررسی کنید و دوباره تلاش کنید.');
    }
  }
  // If the page was opened while the device was offline, retry when it reconnects.
  window.addEventListener('online', () => loadPublicData());
  function renderLoans(items){const grid=$('loanGrid');if(!grid)return;const q=($('loanSearch')?.value||'').trim().toLowerCase();const filtered=items.filter(x=>(x.title||'').toLowerCase().includes(q)||(x.description||'').toLowerCase().includes(q));if(!filtered.length){grid.innerHTML='<div class="empty-state">در حال حاضر طرحی برای نمایش ثبت نشده است. برای دریافت شرایط روز به باجه مراجعه کنید.</div>';return;}grid.innerHTML=filtered.map(x=>`<article class="loan-card"><span class="status-tag">${esc(x.statusLabel||'نیازمند استعلام')}</span><h3>${esc(x.title||'طرح تسهیلاتی')}</h3><p>${esc(x.description||'برای اطلاع از شرایط این طرح به باجه مراجعه کنید.')}</p><div class="loan-meta"><div><small>سقف اعلامی</small><b>${x.maxAmount?fmt(x.maxAmount)+' تومان':'استعلام از باجه'}</b></div><div><small>نرخ / کارمزد</small><b>${x.rate!==undefined&&x.rate!==null&&x.rate!==''?esc(x.rate)+'٪':'استعلام از باجه'}</b></div><div><small>بازپرداخت</small><b>${x.months?esc(x.months)+' ماه':'طبق ضوابط طرح'}</b></div><div><small>وضعیت</small><b>${esc(x.validity||'نیازمند تأیید باجه')}</b></div></div><button type="button" data-loan="${esc(x.id)}">مشاهده شرایط و مدارک</button></article>`).join('');grid.querySelectorAll('[data-loan]').forEach(b=>b.addEventListener('click',()=>{const x=loans.find(v=>v.id===b.dataset.loan);if(!x)return;const docs=Array.isArray(x.documents)?x.documents:[];showModal(x.title||'جزئیات طرح',`<p>${esc(x.description||'')}</p><ul>${docs.map(d=>`<li>${esc(d)}</li>`).join('')||'<li>مدارک اختصاصی را از باجه استعلام کنید.</li>'}</ul><p><b>نکته:</b> اطلاعات این صفحه قطعی یا تعهدآور نیست؛ شرایط نهایی را با باجه بررسی کنید.</p>`);}));}
  function renderNews(items){const el=$('newsList');if(!el)return;if(!items.length){el.innerHTML='<div class="empty-state">هنوز اطلاعیه‌ای منتشر نشده است.</div>';return;}el.innerHTML=items.map(x=>`<article class="news-card"><time>${esc(x.dateLabel||'اطلاعیه باجه')}</time><h3>${esc(x.title||'اطلاعیه')}</h3><p>${esc(x.body||'')}</p></article>`).join('');}
  function renderBranch(x){$('branchAddress').textContent=x.address||'نشانی باجه هنوز توسط مدیر ثبت نشده است.';$('branchPhone').textContent=x.phone||'—';$('branchHours').textContent=x.hours||'—';$('mapHint').textContent=x.lat&&x.lng?'موقعیت ثبت‌شده باجه؛ برای بازکردن نقشه کلیک کنید.':'موقعیت دقیق پس از ثبت توسط مدیر نمایش داده می‌شود.';const link=x.lat&&x.lng?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.lat+','+x.lng)}`:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.address||'Post Bank Korgan');$('mapLink').href=link;const tg=$('telegramChannelLink');if(tg){const url=String(x.telegramLink||'').trim();if(/^https?:\/\/(t\.me|telegram\.me)\//i.test(url)){tg.href=url;tg.classList.remove('hidden');}else{tg.removeAttribute('href');tg.classList.add('hidden');}}}
  function renderProfile(){const info=$('profileInfo'),inBtn=$('googleSignIn'),outBtn=$('googleSignOut');if(!info)return;if(currentUser){info.textContent=`واردشده با ${currentUser.email||''}`;inBtn?.classList.add('hidden');outBtn?.classList.remove('hidden');}else{info.textContent='هنوز وارد نشده‌اید.';inBtn?.classList.remove('hidden');outBtn?.classList.add('hidden');}}
  async function signIn(){if(!auth){toast('ابتدا تنظیمات Firebase را در firebase-config.js کامل کنید.');return;}try{const p=new firebase.auth.GoogleAuthProvider();await auth.signInWithPopup(p);}catch(e){console.error(e);toast(e.code==='auth/unauthorized-domain'?'دامنه سایت در Authorized domains فایربیس ثبت نشده است.':e.code==='auth/network-request-failed'?'برای وارد شدن با اکانت گوگل فیلترشکن خود را روشن کنید.':'ورود با گوگل انجام نشد: '+(e.message||e.code));}}
  function calc(){const amount=Number($('calcAmount').value),rate=Number($('calcRate').value),months=Math.floor(Number($('calcMonths').value));if(!(amount>0)||!(rate>=0)||rate>100||!(months>0)||months>600){['monthlyResult','totalResult','interestResult'].forEach(id=>{$(id).textContent='—';});return;}const r=rate/1200;const monthly=r===0?amount/months:amount*r/(1-Math.pow(1+r,-months));$('monthlyResult').textContent=fmt(monthly);$('totalResult').textContent=fmt(monthly*months);$('interestResult').textContent=fmt(monthly*months-amount);}
  ['calcAmount','calcRate','calcMonths'].forEach(id=>$(id)?.addEventListener('input',()=>{const rg=$(id+'Range');if(rg)rg.value=$(id).value;calc();}));['calcAmount','calcMonths'].forEach(id=>$(id+'Range')?.addEventListener('input',e=>{$(id).value=e.target.value;calc();}));calc();$('loanSearch')?.addEventListener('input',()=>renderLoans(loans));$('googleSignIn')?.addEventListener('click',signIn);$('googleSignOut')?.addEventListener('click',()=>auth?.signOut().then(()=>toast('از حساب خارج شدید.')));$('profileNav')?.addEventListener('click',()=>{location.hash='profile';});$('menuToggle')?.addEventListener('click',()=>$('mainNav').classList.toggle('open'));document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',()=>$('mainNav').classList.remove('open')));
  // چک‌لیست مدارک: وضعیت تیک‌ها در همین مرورگر ذخیره می‌شود
  (function(){const boxes=[...document.querySelectorAll('.checklist input')];if(!boxes.length)return;const KEY='pb-docs-checked';let saved=[];try{saved=JSON.parse(localStorage.getItem(KEY)||'[]');}catch(e){}boxes.forEach((b,i)=>{b.checked=saved.includes(i);});const prog=$('docProgress');const update=()=>{const n=boxes.filter(b=>b.checked).length;if(prog)prog.textContent=n?`${fmt(n)} از ${fmt(boxes.length)} مورد آماده است`:'';try{localStorage.setItem(KEY,JSON.stringify(boxes.map((b,i)=>b.checked?i:-1).filter(i=>i>=0)));}catch(e){}};boxes.forEach(b=>b.addEventListener('change',update));update();})();
  setupFirebase();
  window.PostBankApp={get db(){return db;},get auth(){return auth;},get user(){return currentUser;},adminEmail:ADMIN_EMAIL,toast,escape:esc,loadPublicData};
})();
