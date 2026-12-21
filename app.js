(() => {
  'use strict';
  const ADMIN_EMAIL = 'tahaflasy@gmail.com';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => new Intl.NumberFormat('fa-IR').format(Math.round(Number(n)||0));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let auth=null, db=null, currentUser=null, loans=[], notices=[], branch={};
  function toast(message){ const el=$('toast'); if(!el)return; el.textContent=message; el.classList.remove('hidden'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.add('hidden'),3500); }
  function closeModal(){const m=$('detailModal');if(m){m.remove();document.body.classList.remove('modal-open');}}
  function showModal(title, html){ closeModal(); const wrap=document.createElement('div'); wrap.id='detailModal';wrap.className='modal-backdrop';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.innerHTML=`<div class="modal"><button class="modal-close" aria-label="بستن">×</button><h3>${esc(title)}</h3>${html}</div>`;document.body.appendChild(wrap);document.body.classList.add('modal-open');wrap.addEventListener('click',e=>{if(e.target===wrap||e.target.classList.contains('modal-close'))closeModal();});wrap.querySelector('.modal-close').focus(); }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeMenu();}});
  function setupFirebase(){
    const cfg=window.FIREBASE_CONFIG;
    if(!window.firebase||!cfg||!cfg.apiKey||cfg.apiKey==='YOUR_API_KEY'){console.warn('Firebase config is not set.');renderLoans([]);renderNews([]);return false;}
    try{if(!firebase.apps.length)firebase.initializeApp(cfg);auth=firebase.auth();db=firebase.firestore();auth.getRedirectResult().catch(e=>console.warn(e));auth.onAuthStateChanged(user=>{currentUser=user;renderProfile();});loadPublicData();return true;}catch(e){console.error(e);toast('راه‌اندازی Firebase ناموفق بود؛ تنظیمات را بررسی کنید.');return false;}
  }
  async function loadPublicData(){
    if(!db)return;
    // Fetch each public section independently so one failed request does not
    // make the whole website look broken or show a misleading Firestore-rules warning.
    const results = await Promise.allSettled([
      db.collection('loanPlans').where('published','==',true).get(),
      db.collection('notices').where('published','==',true).get(),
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
  function renderLoans(items){const grid=$('loanGrid');if(!grid)return;const q=($('loanSearch')?.value||'').trim().toLowerCase();const filtered=items.filter(x=>(x.title||'').toLowerCase().includes(q)||(x.description||'').toLowerCase().includes(q));if(!filtered.length){grid.innerHTML='<div class="empty-state">در حال حاضر طرحی برای نمایش ثبت نشده است. برای دریافت شرایط روز به باجه مراجعه کنید.</div>';return;}grid.innerHTML=filtered.map(x=>`<article class="loan-card"><span class="status-tag">${esc(x.statusLabel||'نیازمند استعلام')}</span><h3>${esc(x.title||'طرح تسهیلاتی')}</h3><p>${esc(x.description||'برای اطلاع از شرایط این طرح به باجه مراجعه کنید.')}</p><div class="loan-meta"><div><small>سقف اعلامی</small><b>${x.maxAmount?fmt(x.maxAmount)+' تومان':'استعلام از باجه'}</b></div><div><small>نرخ / کارمزد</small><b>${x.rate!==undefined&&x.rate!==null&&x.rate!==''?esc(x.rate)+'٪':'استعلام از باجه'}</b></div><div><small>بازپرداخت</small><b>${x.months?esc(x.months)+' ماه':'طبق ضوابط طرح'}</b></div><div><small>وضعیت</small><b>${esc(x.validity||'نیازمند تأیید باجه')}</b></div></div><button type="button" data-loan="${esc(x.id)}">مشاهده شرایط و مدارک ←</button></article>`).join('');grid.querySelectorAll('[data-loan]').forEach(b=>b.addEventListener('click',()=>{const x=loans.find(v=>v.id===b.dataset.loan);if(!x)return;const docs=Array.isArray(x.documents)?x.documents:[];showModal(x.title||'جزئیات طرح',`<p>${esc(x.description||'')}</p><ul>${docs.map(d=>`<li>${esc(d)}</li>`).join('')||'<li>مدارک اختصاصی را از باجه استعلام کنید.</li>'}</ul><p><b>نکته:</b> اطلاعات این صفحه قطعی یا تعهدآور نیست؛ شرایط نهایی را با باجه بررسی کنید.</p>`);}));}
  function renderNews(items){const el=$('newsList');if(!el)return;if(!items.length){el.innerHTML='<div class="empty-state">هنوز اطلاعیه‌ای منتشر نشده است.</div>';return;}el.innerHTML=items.map(x=>`<article class="news-card"><time>${esc(x.dateLabel||'اطلاعیه باجه')}</time><h3>${esc(x.title||'اطلاعیه')}</h3><p>${esc(x.body||'')}</p></article>`).join('');}
  function renderCall(x){const a=$('callLink');if(!a)return;const raw=String(x.phone||'').replace(/[\u06F0-\u06F9]/g,d=>d.charCodeAt(0)-0x06F0).replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x0660);const num=raw.replace(/[^\d+]/g,'');if(num.replace(/\D/g,'').length>=5){a.href='tel:'+num;a.classList.remove('hidden');}else{a.removeAttribute('href');a.classList.add('hidden');}}
  function renderBranch(x){renderCall(x);$('branchAddress').textContent=x.address||'نشانی باجه هنوز توسط مدیر ثبت نشده است.';$('branchPhone').textContent=x.phone||'—';$('branchHours').textContent=x.hours||'—';const hasCoords=x.lat!==null&&x.lat!==undefined&&x.lng!==null&&x.lng!==undefined&&x.lat!==''&&x.lng!=='';$('mapHint').textContent=hasCoords?'موقعیت ثبت‌شده باجه؛ برای بازکردن نقشه کلیک کنید.':'موقعیت دقیق پس از ثبت توسط مدیر نمایش داده می‌شود.';const link=hasCoords?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.lat+','+x.lng)}`:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.address||'Post Bank Korgan');$('mapLink').href=link;const tg=$('telegramChannelLink');if(tg){const url=String(x.telegramLink||'').trim();if(/^https?:\/\/(t\.me|telegram\.me)\//i.test(url)){tg.href=url;tg.classList.remove('hidden');}else{tg.removeAttribute('href');tg.classList.add('hidden');}}}
  function renderProfile(){const info=$('profileInfo'),inBtn=$('googleSignIn'),outBtn=$('googleSignOut'),ic=document.querySelector('.profile-icon');if(!info)return;if(currentUser){info.textContent=`واردشده: ${currentUser.displayName||''} ${currentUser.email?'('+currentUser.email+')':''}`.trim();inBtn?.classList.add('hidden');outBtn?.classList.remove('hidden');if(ic&&currentUser.photoURL){ic.textContent='';const im=document.createElement('img');im.src=currentUser.photoURL;im.alt='تصویر حساب';im.referrerPolicy='no-referrer';im.onerror=()=>{ic.textContent='◎';};ic.appendChild(im);}}else{info.textContent='هنوز وارد نشده‌اید.';inBtn?.classList.remove('hidden');outBtn?.classList.add('hidden');if(ic)ic.textContent='◎';}}
  async function signIn(){if(!auth){toast('ابتدا تنظیمات Firebase را در firebase-config.js کامل کنید.');return;}try{const p=new firebase.auth.GoogleAuthProvider();await auth.signInWithPopup(p);}catch(e){console.error(e);if(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')return;if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){try{await auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());return;}catch(_){}}toast(e.code==='auth/unauthorized-domain'?'دامنه سایت در Authorized domains فایربیس ثبت نشده است.':e.code==='auth/network-request-failed'?'برای وارد شدن با اکانت گوگل فیلترشکن خود را روشن کنید.':'ورود با گوگل انجام نشد: '+(e.message||e.code));}}
  function calc(silent){const aRaw=$('calcAmount').value,rRaw=$('calcRate').value,mRaw=$('calcMonths').value;const amount=Number(aRaw),rate=Number(rRaw),months=Math.floor(Number(mRaw));if(aRaw===''||rRaw===''||mRaw===''||!(amount>0)||!(rate>=0&&rate<=100)||!(months>0&&months<=600)){['monthlyResult','totalResult','interestResult'].forEach(id=>{$(id).textContent='—';});if(!silent)toast('مبلغ، نرخ و مدت معتبر وارد کنید.');return;}const r=rate/1200;const monthly=r===0?amount/months:amount*r/(1-Math.pow(1+r,-months));$('monthlyResult').textContent=fmt(monthly)+' تومان';$('totalResult').textContent=fmt(monthly*months)+' تومان';$('interestResult').textContent=fmt(monthly*months-amount)+' تومان';}
  $('calculateBtn')?.addEventListener('click',()=>calc());calc(true);['calcAmount','calcRate','calcMonths'].forEach(id=>$(id)?.addEventListener('input',()=>calc(true)));$('loanSearch')?.addEventListener('input',()=>renderLoans(loans));$('googleSignIn')?.addEventListener('click',signIn);$('googleSignOut')?.addEventListener('click',()=>auth?.signOut().then(()=>toast('از حساب خارج شدید.')));$('profileNav')?.addEventListener('click',()=>{location.hash='profile';});function closeMenu(){const n=$('mainNav'),b=$('menuToggle');if(n)n.classList.remove('open');if(b)b.setAttribute('aria-expanded','false');}
  $('menuToggle')?.addEventListener('click',e=>{e.stopPropagation();const open=$('mainNav').classList.toggle('open');$('menuToggle').setAttribute('aria-expanded',String(open));});document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('click',e=>{if(!e.target.closest('.navwrap'))closeMenu();});
  (function(){const links=[...document.querySelectorAll('#bottomNav a')];if(!links.length)return;const setActive=id=>links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));links.forEach(a=>a.addEventListener('click',()=>setActive(a.getAttribute('href').slice(1))));window.addEventListener('scroll',()=>{if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-6)setActive('contact');},{passive:true});if(!('IntersectionObserver' in window))return;const ids=links.map(a=>a.getAttribute('href').slice(1));const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)setActive(e.target.id);}),{rootMargin:'-40% 0px -55% 0px'});ids.forEach(id=>{const s=document.getElementById(id);if(s)io.observe(s);});})();
  setupFirebase();
  window.PostBankApp={get db(){return db;},get auth(){return auth;},get user(){return currentUser;},adminEmail:ADMIN_EMAIL,toast,escape:esc,loadPublicData};
})();
