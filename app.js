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
  const STATIC_LOANS = [
    {id:'static-rahmat4',title:'طرح رحمت ۴',description:'تسهیلات قرض‌الحسنه با ایجاد میانگین حساب در حساب ویژه رحمت ۴؛ شرایط نهایی و ضرایب باید از باجه استعلام شود.',statusLabel:'طرح معرفی‌شده در سال ۱۴۰۵',maxAmount:'۳۰۰ میلیون (حقیقی) / ۷۵۰ میلیون (حقوقی)',rate:'۴٪ کارمزد',months:48,validity:'نیازمند استعلام روز',detail:`<p>بر اساس اطلاعیه‌های منتشرشده، طرح رحمت ۴ از اول مرداد ۱۴۰۵ در شعب و باجه‌های بانکی روستایی معرفی شد. تسهیلات قرض‌الحسنه با کارمزد ۴ درصد و بازپرداخت حداکثر ۴۸ ماهه اعلام شده است.</p><div class="detail-table-wrap"><table class="detail-table"><tbody><tr><th>نوع تسهیلات</th><td>قرض‌الحسنه</td></tr><tr><th>سقف اشخاص حقیقی</th><td>۳ میلیارد ریال (۳۰۰ میلیون تومان)</td></tr><tr><th>سقف اشخاص حقوقی</th><td>۷٫۵ میلیارد ریال (۷۵۰ میلیون تومان)</td></tr><tr><th>کارمزد</th><td>۴ درصد</td></tr><tr><th>حداکثر بازپرداخت</th><td>۴۸ ماه</td></tr><tr><th>مبنای امتیاز</th><td>میانگین موجودی حساب و ضوابط طرح</td></tr></tbody></table></div><p class="detail-warning">این اطلاعات جایگزین بخشنامه جاری نیست. رحمت ۴ جدیدتر از رحمت ۳ است؛ جزئیات جدول ضرایب و امکان افتتاح حساب را حضوری استعلام کنید.</p>`},
    {id:'static-rahmat3',title:'طرح رحمت ۳',description:'نسخه پیشین طرح قرض‌الحسنه رحمت؛ برای اطلاع و مقایسه سوابق طرح درج شده و فعال بودن آن باید بررسی شود.',statusLabel:'نسخه پیشین؛ وضعیت فعلی نامشخص',maxAmount:'طبق ضوابط دوره اجرا',rate:'۴٪ کارمزد (گزارش‌شده)',months:48,validity:'صرفاً با استعلام باجه',detail:`<p>طرح رحمت ۳ از نسخه‌های پیشین تسهیلات قرض‌الحسنه پست‌بانک بود و بر اساس میانگین حساب و مدت سپرده‌گذاری امتیاز تسهیلات ایجاد می‌کرد. در اطلاعیه‌های بعدی، طرح رحمت ۴ به‌عنوان نسخه به‌روزشده معرفی شده است.</p><div class="detail-table-wrap"><table class="detail-table"><tbody><tr><th>نوع</th><td>قرض‌الحسنه</td></tr><tr><th>مبنای محاسبه</th><td>میانگین حساب و مدت سپرده‌گذاری</td></tr><tr><th>کارمزد گزارش‌شده</th><td>۴ درصد</td></tr><tr><th>وضعیت</th><td>فعال بودن نسخه ۳ تأیید نشده؛ نسخه ۴ نیز معرفی شده است.</td></tr></tbody></table></div><p class="detail-warning">به دلیل جایگزینی/به‌روزرسانی طرح، سقف و جدول ضرایب رحمت ۳ را بدون بخشنامه معتبر جاری نمی‌توان قطعی دانست.</p>`},
    {id:'static-hasanat',title:'طرح حسنات',description:'تسهیلات قرض‌الحسنه مبتنی بر سپرده‌گذاری؛ مبلغ نهایی به مدت سپرده و ضریب بازپرداخت وابسته است.',statusLabel:'نیازمند استعلام شرایط جاری',maxAmount:'تا ۳۰۰ میلیون (حقیقی)',rate:'۴٪ (اطلاعات منتشرشده)',months:'۶ تا ۴۸',validity:'نیازمند تأیید باجه',detail:`<p>در اطلاعات منتشرشده درباره طرح حسنات، تسهیلات بر پایه سپرده‌گذاری در حساب قرض‌الحسنه و ضرایب مدت سپرده‌گذاری/بازپرداخت معرفی شده است.</p><div class="detail-table-wrap"><table class="detail-table"><tbody><tr><th>نوع حساب</th><td>قرض‌الحسنه</td></tr><tr><th>سقف اعلام‌شده حقیقی</th><td>تا ۳۰۰ میلیون تومان</td></tr><tr><th>سقف اعلام‌شده حقوقی</th><td>تا ۷۵۰ میلیون تومان</td></tr><tr><th>نرخ/کارمزد منتشرشده</th><td>۴ درصد؛ جزئیات قرارداد باید استعلام شود</td></tr><tr><th>مدت بازپرداخت گزارش‌شده</th><td>۶ تا ۴۸ ماه</td></tr><tr><th>سپرده‌گذاری گزارش‌شده</th><td>۱ تا ۱۲ ماه</td></tr></tbody></table></div><img class="scheme-poster" src="assets/hasanat.jpg" alt="اطلاعیه تصویری طرح حسنات"><p class="detail-warning">اطلاعات و جدول ضرایب تصویر ممکن است مربوط به نسخه قبلی طرح باشد؛ ارقام و امکان ثبت‌نام را پیش از اقدام از باجه استعلام کنید.</p>`},
    {id:'static-chakameh',title:'طرح چکامه',description:'طرح اعتباری ویژه فعالان اقتصادی دارای چک‌های واگذاری و وصول‌شده؛ دارای ضوابط سپرده و میانگین حساب.',statusLabel:'مهلت اعلام‌شده تا پایان آبان ۱۴۰۵',maxAmount:'متناسب با چک‌ها و میانگین حساب',rate:'۱۶٪، ۱۹٪ و ۲۳٪',months:'۶ تا ۳۶',validity:'مهلت اولیه اعلام‌شده سپری شده',detail:`<p>طرح چکامه برای حمایت از فعالان اقتصادی دارای چک‌های ناشی از فروش کالا و خدمات معرفی شد. امتیاز بر اساس تعداد و مبلغ چک‌های واگذاری و نقدشده و میانگین حساب محاسبه می‌شد.</p><div class="detail-table-wrap"><table class="detail-table"><tbody><tr><th>مخاطبان</th><td>اشخاص حقیقی و حقوقی فعال اقتصادی</td></tr><tr><th>شرط مهم</th><td>چک‌های واگذاری و وصول‌شده در شعب/باجه‌های پست‌بانک و میانگین حساب</td></tr><tr><th>نرخ‌های اعلامی</th><td>۱۶٪، ۱۹٪ و ۲۳٪ متناسب با مدت سپرده‌گذاری و بازپرداخت</td></tr><tr><th>سرمایه در گردش</th><td>مرابحه/خرید دین؛ تسویه یکجا در دوره‌های ۳، ۶ یا ۹ ماهه</td></tr><tr><th>سایر تسهیلات</th><td>اقساط ماهانه ۶ تا ۳۶ ماه</td></tr><tr><th>بازه اجرای اعلام‌شده</th><td>از اول اردیبهشت تا پایان آبان ۱۴۰۵</td></tr></tbody></table></div><img class="scheme-poster" src="assets/chakameh.jpg" alt="تصویر طرح چکامه"><p class="detail-warning">بازه اجرای اولیه اعلام‌شده پایان یافته است. ادامه یا تمدید طرح را از باجه استعلام کنید؛ تصویر پیوست نسخه ارسالی شماست و ممکن است کیفیت/جزئیات کامل بخشنامه را نداشته باشد.</p>`}
  ];
  function renderLoans(items){
    const grid=$('loanGrid');if(!grid)return;
    const q=($('loanSearch')?.value||'').trim().toLowerCase();
    const all=[...STATIC_LOANS,...items];
    const filtered=all.filter(x=>(x.title||'').toLowerCase().includes(q)||(x.description||'').toLowerCase().includes(q));
    if(!filtered.length){grid.innerHTML='<div class="empty-state">طرحی با این عنوان پیدا نشد.</div>';return;}
    grid.innerHTML=filtered.map(x=>`<article class="loan-card"><span class="status-tag">${esc(x.statusLabel||'نیازمند استعلام')}</span><h3>${esc(x.title||'طرح تسهیلاتی')}</h3><p>${esc(x.description||'برای اطلاع از شرایط این طرح به باجه مراجعه کنید.')}</p><div class="loan-meta"><div><small>سقف اعلامی</small><b>${typeof x.maxAmount==='number'?fmt(x.maxAmount)+' تومان':esc(x.maxAmount||'استعلام از باجه')}</b></div><div><small>نرخ / کارمزد</small><b>${esc(x.rate??'استعلام از باجه')}${typeof x.rate==='number'?'٪':''}</b></div><div><small>بازپرداخت</small><b>${esc(x.months||'طبق ضوابط طرح')}${typeof x.months==='number'?' ماه':''}</b></div><div><small>وضعیت</small><b>${esc(x.validity||'نیازمند تأیید باجه')}</b></div></div><button type="button" data-loan="${esc(x.id)}">مشاهده شرایط و جدول ←</button></article>`).join('');
    grid.querySelectorAll('[data-loan]').forEach(b=>b.addEventListener('click',()=>{
      const x=all.find(v=>v.id===b.dataset.loan);if(!x)return;
      if(x.detail){showModal(x.title||'جزئیات طرح',x.detail);return;}
      const docs=Array.isArray(x.documents)?x.documents:[];
      showModal(x.title||'جزئیات طرح',`<p>${esc(x.description||'')}</p><ul>${docs.map(d=>`<li>${esc(d)}</li>`).join('')||'<li>مدارک اختصاصی را از باجه استعلام کنید.</li>'}</ul><p><b>نکته:</b> اطلاعات این صفحه قطعی یا تعهدآور نیست؛ شرایط نهایی را با باجه بررسی کنید.</p>`);
    }));
  }
  function renderNews(items){const el=$('newsList');if(!el)return;if(!items.length){el.innerHTML='<div class="empty-state">هنوز اطلاعیه‌ای منتشر نشده است.</div>';return;}el.innerHTML=items.map(x=>`<article class="news-card"><time>${esc(x.dateLabel||'اطلاعیه باجه')}</time><h3>${esc(x.title||'اطلاعیه')}</h3><p>${esc(x.body||'')}</p></article>`).join('');}
  function renderCall(x){const a=$('callLink');if(!a)return;const raw=String(x.phone||'').replace(/[\u06F0-\u06F9]/g,d=>d.charCodeAt(0)-0x06F0).replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x0660);const num=raw.replace(/[^\d+]/g,'');if(num.replace(/\D/g,'').length>=5){a.href='tel:'+num;a.classList.remove('hidden');}else{a.removeAttribute('href');a.classList.add('hidden');}}
  function renderBranch(x){const fixed={address:'اردبیل، ۱۸ کیلومتری جاده خلخال، ورودی روستای کرگان',phone:'09147092466',hours:'۸:۰۰ الی ۱۳:۰۰',lat:38.1117332,lng:48.4758130};x={...x,...fixed};renderCall(x);$('branchAddress').textContent=x.address;$('branchPhone').textContent=x.phone;$('branchHours').textContent=x.hours;const hasCoords=true;$('mapHint').textContent=hasCoords?'موقعیت ثبت‌شده باجه؛ برای بازکردن نقشه کلیک کنید.':'موقعیت دقیق پس از ثبت توسط مدیر نمایش داده می‌شود.';const link=hasCoords?`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(x.lat+','+x.lng)}`:'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(x.address||'Post Bank Korgan');$('mapLink').href=link;const tg=$('telegramChannelLink');if(tg){const url=String(x.telegramLink||'').trim();if(/^https?:\/\/(t\.me|telegram\.me)\//i.test(url)){tg.href=url;tg.classList.remove('hidden');}else{tg.removeAttribute('href');tg.classList.add('hidden');}}}
  function renderProfile(){const info=$('profileInfo'),inBtn=$('googleSignIn'),outBtn=$('googleSignOut'),ic=document.querySelector('.profile-icon');if(!info)return;if(currentUser){info.textContent=`واردشده: ${currentUser.displayName||''} ${currentUser.email?'('+currentUser.email+')':''}`.trim();inBtn?.classList.add('hidden');outBtn?.classList.remove('hidden');if(ic&&currentUser.photoURL){ic.textContent='';const im=document.createElement('img');im.src=currentUser.photoURL;im.alt='تصویر حساب';im.referrerPolicy='no-referrer';im.onerror=()=>{ic.textContent='◎';};ic.appendChild(im);}}else{info.textContent='هنوز وارد نشده‌اید.';inBtn?.classList.remove('hidden');outBtn?.classList.add('hidden');if(ic)ic.textContent='◎';}}
  async function signIn(){if(!auth){toast('ابتدا تنظیمات Firebase را در firebase-config.js کامل کنید.');return;}try{const p=new firebase.auth.GoogleAuthProvider();await auth.signInWithPopup(p);}catch(e){console.error(e);if(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')return;if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){try{await auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());return;}catch(_){}}toast(e.code==='auth/unauthorized-domain'?'دامنه سایت در Authorized domains فایربیس ثبت نشده است.':e.code==='auth/network-request-failed'?'برای وارد شدن با اکانت گوگل فیلترشکن خود را روشن کنید.':'ورود با گوگل انجام نشد: '+(e.message||e.code));}}
  function calc(silent){const aRaw=$('calcAmount').value,rRaw=$('calcRate').value,mRaw=$('calcMonths').value;const amount=Number(aRaw),rate=Number(rRaw),months=Math.floor(Number(mRaw));if(aRaw===''||rRaw===''||mRaw===''||!(amount>0)||!(rate>=0&&rate<=100)||!(months>0&&months<=600)){['monthlyResult','totalResult','interestResult'].forEach(id=>{$(id).textContent='—';});if(!silent)toast('مبلغ، نرخ و مدت معتبر وارد کنید.');return;}const r=rate/1200;const monthly=r===0?amount/months:amount*r/(1-Math.pow(1+r,-months));$('monthlyResult').textContent=fmt(monthly)+' تومان';$('totalResult').textContent=fmt(monthly*months)+' تومان';$('interestResult').textContent=fmt(monthly*months-amount)+' تومان';}
  $('calculateBtn')?.addEventListener('click',()=>calc());calc(true);['calcAmount','calcRate','calcMonths'].forEach(id=>$(id)?.addEventListener('input',()=>calc(true)));$('loanSearch')?.addEventListener('input',()=>renderLoans(loans));$('googleSignIn')?.addEventListener('click',signIn);$('googleSignOut')?.addEventListener('click',()=>auth?.signOut().then(()=>toast('از حساب خارج شدید.')));$('profileNav')?.addEventListener('click',()=>{location.hash='profile';});function closeMenu(){const n=$('mainNav'),b=$('menuToggle');if(n)n.classList.remove('open');if(b)b.setAttribute('aria-expanded','false');}
  $('menuToggle')?.addEventListener('click',e=>{e.stopPropagation();const open=$('mainNav').classList.toggle('open');$('menuToggle').setAttribute('aria-expanded',String(open));});document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('click',e=>{if(!e.target.closest('.navwrap'))closeMenu();});
  (function(){const links=[...document.querySelectorAll('#bottomNav a')];if(!links.length)return;const setActive=id=>links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));links.forEach(a=>a.addEventListener('click',()=>setActive(a.getAttribute('href').slice(1))));window.addEventListener('scroll',()=>{if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-6)setActive('contact');},{passive:true});if(!('IntersectionObserver' in window))return;const ids=links.map(a=>a.getAttribute('href').slice(1));const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)setActive(e.target.id);}),{rootMargin:'-40% 0px -55% 0px'});ids.forEach(id=>{const s=document.getElementById(id);if(s)io.observe(s);});})();
  setupFirebase();
  window.PostBankApp={get db(){return db;},get auth(){return auth;},get user(){return currentUser;},adminEmail:ADMIN_EMAIL,toast,escape:esc,loadPublicData};
})();
