(() => {
  'use strict';
  const ADMIN_EMAIL = 'tahaflasy@gmail.com';
  const $ = (id) => document.getElementById(id);
  const fmt = (n) => new Intl.NumberFormat('fa-IR').format(Math.round(Number(n)||0));
  const esc = (s='') => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let auth=null, db=null, currentUser=null, loans=[], notices=[], branch={};
  const BRANCH_PUBLIC = {
    address: 'اردبیل، ۱۸ کیلومتری جاده خلخال، ورودی روستای کرگان',
    phone: '09147092466',
    hours: '۸:۰۰ الی ۱۳:۰۰',
    rubikaLink: 'https://rubika.ir/postpankkergan',
    baleLink: 'https://ble.ir/Postban_kargan'
  };
  const DEFAULT_NOTICES = [
    {
      id: 'notice-site-launch',
      dateLabel: 'اطلاعیه باجه کرگان',
      title: 'راه‌اندازی وب‌سایت اطلاع‌رسانی پست بانک باجه کرگان',
      body: 'با هدف دسترسی آسان‌تر اهالی روستای کرگان و مراجعه‌کنندگان به اطلاعات باجه، وب‌سایت اطلاع‌رسانی پست بانک باجه کرگان راه‌اندازی شد. در این وب‌سایت می‌توانید نشانی و موقعیت مکانی باجه، شماره تماس و ساعات کاری، راه‌های ارتباطی، اطلاعیه‌ها و اطلاعات معرفی طرح‌های تسهیلاتی را مشاهده کنید. همچنین جدول‌ها و توضیحات طرح‌ها برای آشنایی اولیه در دسترس قرار گرفته‌اند. این وب‌سایت صرفاً جنبه اطلاع‌رسانی دارد و به‌منزله درگاه رسمی انجام عملیات بانکی، ثبت درخواست تسهیلات یا تأیید نهایی شرایط وام نیست؛ برای دریافت اطلاعات قطعی و انجام امور بانکی، به باجه مراجعه کنید یا از مجاری رسمی بانک استعلام بگیرید.'
    },
    {
      id: 'notice-yalda',
      dateLabel: 'ویژه شب یلدا',
      title: 'شب یلدا؛ آیین دیرینه ایرانیان',
      body: 'شب یلدا یا شب چله، واپسین شب پاییز و بلندترین شب سال است که از غروب آخرین روز پاییز تا طلوع نخستین روز زمستان ادامه دارد. این آیین کهن در فرهنگ ایرانی نمادی از گردهمایی، همدلی، مهرورزی و امید به روشنایی پس از طولانی‌ترین تاریکی سال به شمار می‌رود. خانواده‌ها و دوستان در این شب کنار یکدیگر جمع می‌شوند، با خواندن شعر و داستان، گفت‌وگو و یادآوری خاطرات، لحظات خوشی می‌سازند و خوراکی‌هایی مانند هندوانه، انار و آجیل را با هم تقسیم می‌کنند. در بسیاری از خانواده‌ها فال حافظ نیز بخشی از این رسم دلنشین است. یلدا فرصتی برای پاسداشت پیوندهای خانوادگی، احترام به فرهنگ و سنت‌های ایرانی و زنده نگه‌داشتن آیین‌هایی است که نسل به نسل منتقل شده‌اند. فرارسیدن شب یلدا را به همه ایرانیان تبریک می‌گوییم و برای همگان شبی سرشار از آرامش، شادی و مهربانی آرزو داریم.'
    }
  ];
  const DEFAULT_LOAN_PLANS = [
    {id:'static-hasanat',image:'assets/hasanat.jpg',title:'طرح حسنات',statusLabel:'جزئیات نهایی نیازمند استعلام',description:'تسهیلات قرض‌الحسنه با اتکا به سپرده‌گذاری و میانگین حساب؛ مبلغ نهایی به مدت سپرده‌گذاری، دوره بازپرداخت و ضوابط اعتباری بستگی دارد.',tableRows:[
      {label:'نوع تسهیلات',value:'قرض‌الحسنه'},
      {label:'سقف اشخاص حقیقی',value:'تا ۳۰۰ میلیون تومان (معادل ۳ میلیارد ریال)'},
      {label:'سقف اشخاص حقوقی',value:'تا ۷۵۰ میلیون تومان (معادل ۷٫۵ میلیارد ریال)'},
      {label:'نرخ کارمزد اعلام‌شده',value:'۴ درصد؛ جزئیات قرارداد باید از باجه استعلام شود'},
      {label:'مدت سپرده‌گذاری',value:'۱ تا ۱۲ ماه'},
      {label:'مدت بازپرداخت',value:'۶ تا ۴۸ ماه'},
      {label:'مبنای تعیین مبلغ',value:'مدت و میانگین سپرده‌گذاری و جدول ضرایب مورد تأیید بانک'},
      {label:'ضمانت',value:'اعتبارسنجی و تضامین مورد قبول بانک'}
    ],sourceUrl:'https://vamgard.org/vam/hasanat-postbank'},
    {id:'static-chekame',title:'طرح چکامه',statusLabel:'مهلت اولیه اجرا تا پایان آبان ۱۴۰۵ گزارش شده؛ تمدید را استعلام کنید',description:'طرح تأمین مالی فعالان اقتصادی دارای چک‌های واگذارشده به شعب و باجه‌های پست بانک. تخصیص تسهیلات به تعداد و مبلغ چک‌ها و میانگین حساب وابسته است.',tableRows:[
      {label:'گروه مشمول',value:'اشخاص حقیقی و حقوقی فعال اقتصادی دارای چک واگذارشده و وصول‌شده'},
      {label:'دوره بررسی میانگین',value:'۱ تا ۱۲ ماه'},
      {label:'نرخ سود برای سپرده‌گذاری ۱ تا ۳ ماه',value:'۲۳ درصد'},
      {label:'نرخ سود برای سپرده‌گذاری ۴ تا ۹ ماه',value:'۱۹ درصد'},
      {label:'نرخ سود برای سپرده‌گذاری ۱۰ تا ۱۲ ماه',value:'۱۶ درصد'},
      {label:'بازپرداخت مرابحه',value:'۶، ۱۲، ۲۴ یا ۳۶ ماه؛ طبق ضوابط طرح'},
      {label:'سرمایه در گردش',value:'بازپرداخت یکجا در دوره‌های ۳، ۶ یا ۹ ماهه'},
      {label:'افزایش سقف تشویقی',value:'برای حداقل ۵ چک وصول‌شده در ماه با مبلغ هر چک حداقل ۵۰ میلیون ریال، به ازای هر چک ۵ میلیون ریال به سقف افزوده می‌شود؛ مشروط به ضوابط طرح'},
      {label:'مهلت اولیه اعلام‌شده',value:'از ابتدای اردیبهشت تا پایان آبان ۱۴۰۵؛ وضعیت تمدید نیازمند استعلام'}
    ],sourceUrl:'https://tejaratgardan.ir/با-محوریت-حمایت-از-فعالان-اقتصادی،-از-طرح-تسهیلاتی-چکامه-پست-بانک-ایران-رونمایی-شد/'},
    {id:'static-rahmat3',image:'assets/rahmat3.jpg',title:'طرح رحمت ۳',statusLabel:'طرح دوره قبل؛ وضعیت اجرا و جایگزینی با طرح‌های جدید استعلام شود',description:'تسهیلات قرض‌الحسنه مبتنی بر سپرده‌گذاری و میانگین حساب. اطلاعات زیر مربوط به نسخه منتشرشده طرح رحمت ۳ است و لزوماً به معنای فعال‌بودن آن در حال حاضر نیست.',tableRows:[
      {label:'نوع تسهیلات',value:'قرض‌الحسنه'},
      {label:'سقف اشخاص حقیقی',value:'تا ۳۰۰ میلیون تومان'},
      {label:'سقف اشخاص حقوقی',value:'تا ۷۵۰ میلیون تومان'},
      {label:'کارمزد',value:'۴ درصد'},
      {label:'مدت سپرده‌گذاری',value:'۱ تا ۱۲ ماه'},
      {label:'مدت بازپرداخت',value:'۶ تا ۴۸ ماه'},
      {label:'نمونه قسط',value:'برای ۳۰۰ میلیون تومان و ۴۸ ماه، حدود ۶ میلیون و ۸۱۸ هزار تومان در ماه؛ نمونه محاسباتی'},
      {label:'ضمانت',value:'اعتبارسنجی و ضمانت مورد تأیید بانک'},
      {label:'شرط عمومی',value:'رعایت ضوابط اعتباری و نداشتن موانع بانکی مؤثر'}
    ],sourceUrl:'https://eghtesadegardeshgari.com/60552/شرایط-دریافت-وام-قرض-الحسنه-پست-بانک-مرداد-۱۴۰۵/'},
    {id:'static-rahmat4',title:'طرح رحمت ۴',statusLabel:'اجرای اعلام‌شده از ۱ مرداد ۱۴۰۵؛ شرایط روز استعلام شود',description:'نسخه به‌روزشده طرح قرض‌الحسنه رحمت با امکان دریافت تسهیلات متناسب با مدت سپرده‌گذاری در حساب ویژه رحمت ۴.',tableRows:[
      {label:'نوع تسهیلات',value:'قرض‌الحسنه'},
      {label:'سقف اشخاص حقیقی',value:'تا ۳ میلیارد ریال'},
      {label:'سقف اشخاص حقوقی',value:'تا ۷٫۵ میلیارد ریال'},
      {label:'کارمزد',value:'۴ درصد'},
      {label:'حداکثر بازپرداخت',value:'۴۸ ماه'},
      {label:'مبنای تخصیص',value:'مدت سپرده‌گذاری و میانگین حساب قرض‌الحسنه رحمت ۴'},
      {label:'زمان اجرای اعلام‌شده',value:'از ۱ مرداد ۱۴۰۵'}
    ],sourceUrl:'https://tejaratgardan.ir/رونمایی-از-طرح-تسهیلات-قرضالحسنه-۳-و-۷۵-میلیارد-ریالی-رحمت-۴-پست-بانک-ایران/'},
    {id:'static-deposits',image:'assets/deposit-rates.jpg',title:'سپرده‌های سرمایه‌گذاری مدت‌دار',statusLabel:'نرخ‌های علی‌الحساب اعلام‌شده؛ نرخ روز شعبه ملاک است',description:'جدول نرخ‌های سپرده سرمایه‌گذاری مدت‌دار که در ابلاغیه‌های منتشرشده پست بانک ایران بازنشر شده است. این مورد سپرده‌گذاری است و تسهیلات وام محسوب نمی‌شود.',tableRows:[
      {label:'کوتاه‌مدت عادی',value:'۵ درصد سالانه'},
      {label:'کوتاه‌مدت ویژه سه‌ماهه',value:'۱۲ درصد سالانه'},
      {label:'کوتاه‌مدت ویژه شش‌ماهه',value:'۱۷ درصد سالانه'},
      {label:'بلندمدت یک‌ساله',value:'۲۰٫۵ درصد سالانه'},
      {label:'بلندمدت دوساله',value:'۲۱٫۵ درصد سالانه'},
      {label:'بلندمدت سه‌ساله',value:'۲۲٫۵ درصد سالانه'},
      {label:'نکته',value:'نرخ‌ها علی‌الحساب و تابع بخشنامه‌های جاری و شرایط قرارداد هستند؛ نرخ قطعی و شرایط شکست سپرده را از شعبه استعلام کنید.'}
    ],sourceUrl:'https://armaneghtesadi.com/885143/1403/03/19/'},
    {id:'static-zarin',title:'طرح زرین',statusLabel:'طرح دارای بازه اجرا و شرایط اختصاصی؛ استعلام از باجه',description:'طرح مرتبط با تأمین مالی مازاد سپرده نقدی ضمانت‌نامه‌ها. مشمولان و سقف قابل پرداخت بر اساس ضوابط و اعتبارسنجی تعیین می‌شود.',tableRows:[
      {label:'موضوع طرح',value:'جبران مازاد سپرده نقدی ضمانت‌نامه‌ها'},
      {label:'گروه هدف',value:'مشتریان واجد شرایط ضمانت‌نامه‌ای'},
      {label:'وضعیت اعلام‌شده',value:'تمدید تا پایان خرداد ۱۴۰۶ در گزارش منتشرشده'},
      {label:'نرخ، سقف و بازپرداخت',value:'در گزارش عمومی جزئیات کامل جدول درج نشده؛ استعلام از باجه الزامی است'}
    ],sourceUrl:'https://tejaratgardan.ir/طرح-زرین-پستبانک-ایران-با-افزایش-ضریب-پرداخت-تسهیلات-100-درصدی-تمدید-شد/'}
  ];

  function toast(message){ const el=$('toast'); if(!el)return; el.textContent=message; el.classList.remove('hidden'); clearTimeout(toast.timer); toast.timer=setTimeout(()=>el.classList.add('hidden'),3500); }
  function closeModal(){const m=$('detailModal');if(m){m.remove();document.body.classList.remove('modal-open');}}
  function showModal(title, html){ closeModal(); const wrap=document.createElement('div'); wrap.id='detailModal';wrap.className='modal-backdrop';wrap.setAttribute('role','dialog');wrap.setAttribute('aria-modal','true');wrap.innerHTML=`<div class="modal"><button class="modal-close" aria-label="بستن">×</button><h3>${esc(title)}</h3>${html}</div>`;document.body.appendChild(wrap);document.body.classList.add('modal-open');wrap.addEventListener('click',e=>{if(e.target===wrap||e.target.classList.contains('modal-close'))closeModal();});wrap.querySelector('.modal-close').focus(); }
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();closeMenu();}});
  function setupFirebase(){
    const cfg=window.FIREBASE_CONFIG;
    if(!window.firebase||!cfg||!cfg.apiKey||cfg.apiKey==='YOUR_API_KEY'){console.warn('Firebase config is not set.');loans=DEFAULT_LOAN_PLANS;renderLoans(loans);renderNews([]);renderBranch(BRANCH_PUBLIC);return false;}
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
      const remoteLoans = loanResult.value.docs
        .map(d => ({id:d.id,...d.data()}))
        .filter(x => x.published !== false);
      const remoteNames = new Set(remoteLoans.map(x=>String(x.title||'').replace(/[\s‌]/g,'').toLowerCase()));
      loans = [...DEFAULT_LOAN_PLANS.filter(x=>!remoteNames.has(String(x.title||'').replace(/[\s‌]/g,'').toLowerCase())), ...remoteLoans];
      successCount++;
      renderLoans(loans);
    }else{
      console.warn('Loan plans could not be loaded:', loanResult.reason);
      loans=DEFAULT_LOAN_PLANS;renderLoans(loans);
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
  function loanTableRows(x){
    const rows=[];
    if(Array.isArray(x.tableRows)){
      x.tableRows.forEach(row=>{
        if(Array.isArray(row)&&row.length>=2) rows.push([String(row[0]),String(row[1])]);
        else if(row&&typeof row==='object') rows.push([String(row.label||row.title||'جزئیات'),String(row.value??row.text??'—')]);
      });
    }else if(typeof x.tableRows==='string'){
      x.tableRows.split(/\r?\n/).forEach(line=>{const p=line.split('|');if(p.length>=2&&p[0].trim())rows.push([p[0].trim(),p.slice(1).join('|').trim()]);});
    }
    const add=(label,value)=>{if(value!==undefined&&value!==null&&String(value).trim()!=='')rows.push([label,String(value)]);};
    const title=String(x.title||'').replace(/\s/g,'').toLowerCase();
    if(!rows.length && (title.includes('رحمت۴')||title.includes('رحمت4'))){
      add('سقف تسهیلات حقیقی','تا ۳ میلیارد ریال');
      add('سقف تسهیلات حقوقی','تا ۷٫۵ میلیارد ریال');
      add('کارمزد','۴ درصد');
      add('حداکثر بازپرداخت','۴۸ ماه');
      add('مبنای دریافت','سپرده‌گذاری در حساب قرض‌الحسنه رحمت ۴؛ میزان تسهیلات متناسب با مدت سپرده‌گذاری');
      add('زمان اعلام اجرا','از ۱ مرداد ۱۴۰۵');
    }else if(!rows.length && title.includes('چگامه')){
      add('گروه مشمول','اشخاص حقیقی و حقوقی فعال اقتصادی دارای چک واگذارشده نزد شعب و باجه‌های پست بانک');
      add('نرخ سود سپرده‌گذاری ۱ تا ۳ ماه','۲۳ درصد');
      add('نرخ سود سپرده‌گذاری ۴ تا ۹ ماه','۱۹ درصد');
      add('نرخ سود سپرده‌گذاری ۱۰ تا ۱۲ ماه','۱۶ درصد');
      add('بازپرداخت مرابحه','۶، ۱۲، ۲۴ یا ۳۶ ماه');
      add('سرمایه در گردش','بازپرداخت ۳، ۶ یا ۹ ماه');
      add('سقف مبلغ','در گزارش منتشرشده مشخص نشده؛ استعلام از باجه');
    }else if(!rows.length && title.includes('نیکان')){
      add('سقف فردی منتشرشده','تا ۵۰۰ میلیون ریال');
      add('نرخ کارمزد','۴ درصد');
      add('مبنای تخصیص','۵ درصد رشد منابع حساب‌های قرض‌الحسنه جاری و پس‌انداز اشخاص حقیقی باجه');
      add('دوره‌های منابع','۲ دوره شش‌ماهه');
      add('مدت بازپرداخت','برای شرایط جاری از باجه استعلام شود');
    }
    if(!rows.length){
      add('سقف تسهیلات',x.maxAmount?fmt(x.maxAmount)+' تومان':'در اطلاعات ثبت‌شده مشخص نشده');
      add('نرخ سود / کارمزد',x.rate!==undefined&&x.rate!==null&&x.rate!==''?x.rate+'٪':'طبق ضوابط طرح / استعلام از باجه');
      add('مدت بازپرداخت',x.months?x.months+' ماه':'طبق ضوابط طرح / استعلام از باجه');
      add('وضعیت طرح',x.validity||x.statusLabel||'نیازمند استعلام از باجه');
    }else{
      add('وضعیت طرح',x.validity||x.statusLabel||'شرایط روز را از باجه استعلام کنید');
    }
    return rows;
  }
    function loanTableHtml(x){
    const rows=loanTableRows(x);
    const title=String(x.title||'').replace(/\s/g,'').toLowerCase();
    let source='';
    if(x.sourceUrl) source=`<small class="loan-source-link">منبع اطلاعات طرح: <a href="${esc(x.sourceUrl)}" target="_blank" rel="noopener noreferrer">مشاهده منبع</a></small>`;
    else if(title.includes('رحمت۴')||title.includes('رحمت4'))source='<small class="loan-source-link">منبع اطلاع‌رسانی: <a href="https://tejaratgardan.ir/%D8%B1%D9%88%D9%86%D9%85%D8%A7%DB%8C%DB%8C-%D8%A7%D8%B2-%D8%B7%D8%B1%D8%AD-%D8%AA%D8%B3%D9%87%DB%8C%D9%84%D8%A7%D8%AA-%D9%82%D8%B1%D8%B6%D8%A7%D9%84%D8%AD%D8%B3%D9%86%D9%87-%DB%B3-%D9%88/" target="_blank" rel="noopener">گزارش روابط عمومی پست بانک ایران</a></small>';
    else if(title.includes('چگامه'))source='<small class="loan-source-link">منبع اطلاعات: <a href="https://armaneghtesadi.com/966080/1405/03/06/" target="_blank" rel="noopener">گزارش شرایط طرح چگامه</a></small>';
    else if(title.includes('نیکان'))source='<small class="loan-source-link">منبع اطلاعات: <a href="https://tejaratgardan.ir/%D9%85%D8%A8%D9%84%D8%BA-%D8%AA%D8%B3%D9%87%DB%8C%D9%84%D8%A7%D8%AA-%D9%82%D8%B1%D8%B6-%D8%A7%D9%84%D8%AD%D8%B3%D9%86%D9%87-%D8%B7%D8%B1%D8%AD-%D9%86%DB%8C%DA%A9%D8%A7%D9%86-%D9%BE%D8%B3%D8%AA-%D8%A8/" target="_blank" rel="noopener">اطلاعیه‌های منتشرشده درباره طرح نیکان</a></small>';
    return `<div class="loan-table-wrap"><table class="loan-details-table"><tbody>${rows.map(r=>`<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table></div>${source}`;
  }
  function renderLoans(items){
    const grid=$('loanGrid');if(!grid)return;
    const q=($('loanSearch')?.value||'').trim().toLowerCase();
    const filtered=items.filter(x=>(x.title||'').toLowerCase().includes(q)||(x.description||'').toLowerCase().includes(q));
    if(!filtered.length){grid.innerHTML='<div class="empty-state">در حال حاضر طرحی برای نمایش ثبت نشده است. برای دریافت شرایط روز به باجه مراجعه کنید.</div>';return;}
    grid.innerHTML=filtered.map(x=>`<article class="loan-card"><span class="status-tag">${esc(x.statusLabel||'نیازمند استعلام')}</span><h3>${esc(x.title||'طرح تسهیلاتی')}</h3><p>${esc(x.description||'برای اطلاع از شرایط این طرح به باجه مراجعه کنید.')}</p>${loanTableHtml(x)}<button type="button" data-loan="${esc(x.id)}">مشاهده شرایط و مدارک ←</button></article>`).join('');
    grid.querySelectorAll('[data-loan]').forEach(b=>b.addEventListener('click',()=>{
      const x=loans.find(v=>String(v.id)===String(b.dataset.loan));if(!x)return;
      const docs=Array.isArray(x.documents)?x.documents:[];
      const details = `${x.description?`<p class="loan-modal-description">${esc(x.description)}</p>`:''}
        <h4 class="loan-docs-title">جدول شرایط و مشخصات طرح</h4>
        ${loanTableHtml(x)}
        <h4 class="loan-docs-title">مدارک و توضیحات تکمیلی</h4>
        <ul class="loan-docs-list">${docs.map(d=>`<li>${esc(d)}</li>`).join('')||'<li>مدارک هویتی، شغلی و تضامین موردنیاز با توجه به ضوابط طرح؛ فهرست نهایی را از باجه دریافت کنید.</li>'}</ul>
        <p class="loan-source-note"><b>توجه:</b> شرایط، سقف پرداخت و مدارک ممکن است با بخشنامه‌های جدید تغییر کند. پیش از اقدام، جزئیات نهایی را از باجه پست بانک کرگان استعلام کنید.</p>`;
      showModal(x.title||'جزئیات طرح',details);
    }));
  }
  function renderNews(items){
    const el=$('newsList');if(!el)return;
    const all=[...DEFAULT_NOTICES,...(Array.isArray(items)?items:[])];
    const seen=new Set();
    const visible=all.filter(x=>{
      const key=String(x.title||x.id||'').replace(/[\\s‌]/g,'').toLowerCase();
      if(!key||seen.has(key))return false;
      seen.add(key);return x.published!==false;
    });
    if(!visible.length){el.innerHTML='<div class="empty-state">هنوز اطلاعیه‌ای منتشر نشده است.</div>';return;}
    el.innerHTML=visible.map(x=>`<article class="news-card"><time>${esc(x.dateLabel||'اطلاعیه باجه')}</time><h3>${esc(x.title||'اطلاعیه')}</h3><p>${esc(x.body||'')}</p></article>`).join('');
  }
  function renderCall(x){const a=$('callLink');if(!a)return;const raw=String(x.phone||'').replace(/[\u06F0-\u06F9]/g,d=>d.charCodeAt(0)-0x06F0).replace(/[\u0660-\u0669]/g,d=>d.charCodeAt(0)-0x0660);const num=raw.replace(/[^\d+]/g,'');if(num.replace(/\D/g,'').length>=5){a.href='tel:'+num;a.classList.remove('hidden');}else{a.removeAttribute('href');a.classList.add('hidden');}}
  function renderBranch(x){
    const fixed={...BRANCH_PUBLIC};
    renderCall(fixed);
    $('branchAddress').textContent=fixed.address;
    $('branchPhone').textContent='۰۹۱۴۷۰۹۲۴۶۶';
    $('branchHours').textContent=fixed.hours;
    // Exact Google Maps dropped-pin coordinates supplied for the branch.
    const mapCoordinates='38.1117332,48.4758130';
    $('mapHint').textContent='مختصات دقیق باجه: 38.1117332, 48.4758130';
    $('mapLink').href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(mapCoordinates);
    const setChannel=(id,value)=>{const el=$(id);if(!el)return;el.href=value;el.classList.remove('hidden');};
    setChannel('rubikaChannelLink',fixed.rubikaLink);
    setChannel('baleChannelLink',fixed.baleLink);
    const telegram=$('telegramChannelLink');if(telegram)telegram.classList.add('hidden');
  }
  function renderProfile(){const info=$('profileInfo'),inBtn=$('googleSignIn'),outBtn=$('googleSignOut'),ic=document.querySelector('.profile-icon');if(!info)return;if(currentUser){info.textContent=`واردشده: ${currentUser.displayName||''} ${currentUser.email?'('+currentUser.email+')':''}`.trim();inBtn?.classList.add('hidden');outBtn?.classList.remove('hidden');if(ic&&currentUser.photoURL){ic.textContent='';const im=document.createElement('img');im.src=currentUser.photoURL;im.alt='تصویر حساب';im.referrerPolicy='no-referrer';im.onerror=()=>{ic.textContent='◎';};ic.appendChild(im);}}else{info.textContent='هنوز وارد نشده‌اید.';inBtn?.classList.remove('hidden');outBtn?.classList.add('hidden');if(ic)ic.textContent='◎';}}
  async function signIn(){if(!auth){toast('ابتدا تنظیمات Firebase را در firebase-config.js کامل کنید.');return;}try{const p=new firebase.auth.GoogleAuthProvider();await auth.signInWithPopup(p);}catch(e){console.error(e);if(e.code==='auth/popup-closed-by-user'||e.code==='auth/cancelled-popup-request')return;if(e.code==='auth/popup-blocked'||e.code==='auth/operation-not-supported-in-this-environment'){try{await auth.signInWithRedirect(new firebase.auth.GoogleAuthProvider());return;}catch(_){}}toast(e.code==='auth/unauthorized-domain'?'دامنه سایت در Authorized domains فایربیس ثبت نشده است.':e.code==='auth/network-request-failed'?'برای وارد شدن با اکانت گوگل فیلترشکن خود را روشن کنید.':'ورود با گوگل انجام نشد: '+(e.message||e.code));}}
  function calc(silent){const aRaw=$('calcAmount').value,rRaw=$('calcRate').value,mRaw=$('calcMonths').value;const amount=Number(aRaw),rate=Number(rRaw),months=Math.floor(Number(mRaw));if(aRaw===''||rRaw===''||mRaw===''||!(amount>0)||!(rate>=0&&rate<=100)||!(months>0&&months<=600)){['monthlyResult','totalResult','interestResult'].forEach(id=>{$(id).textContent='—';});if(!silent)toast('مبلغ، نرخ و مدت معتبر وارد کنید.');return;}const r=rate/1200;const monthly=r===0?amount/months:amount*r/(1-Math.pow(1+r,-months));$('monthlyResult').textContent=fmt(monthly)+' تومان';$('totalResult').textContent=fmt(monthly*months)+' تومان';$('interestResult').textContent=fmt(monthly*months-amount)+' تومان';}
  $('calculateBtn')?.addEventListener('click',()=>calc());calc(true);['calcAmount','calcRate','calcMonths'].forEach(id=>$(id)?.addEventListener('input',()=>calc(true)));$('loanSearch')?.addEventListener('input',()=>renderLoans(loans));$('googleSignIn')?.addEventListener('click',signIn);$('googleSignOut')?.addEventListener('click',()=>auth?.signOut().then(()=>toast('از حساب خارج شدید.')));$('profileNav')?.addEventListener('click',()=>{location.hash='profile';});function closeMenu(){const n=$('mainNav'),b=$('menuToggle');if(n)n.classList.remove('open');if(b)b.setAttribute('aria-expanded','false');}
  $('menuToggle')?.addEventListener('click',e=>{e.stopPropagation();const open=$('mainNav').classList.toggle('open');$('menuToggle').setAttribute('aria-expanded',String(open));});document.querySelectorAll('#mainNav a').forEach(a=>a.addEventListener('click',closeMenu));document.addEventListener('click',e=>{if(!e.target.closest('.navwrap'))closeMenu();});
  (function(){const nav=$('bottomNav');if(!nav)return;const links=[...nav.querySelectorAll('a[href^="#"]')];if(!links.length)return;const setActive=id=>links.forEach(a=>a.classList.toggle('active',a.getAttribute('href')==='#'+id));links.forEach(a=>a.addEventListener('click',e=>{const id=a.getAttribute('href').slice(1),target=$(id);if(!target)return;e.preventDefault();setActive(id);target.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});if(history.replaceState)history.replaceState(null,'','#'+id);}));if(!('IntersectionObserver' in window))return;const io=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting)setActive(entry.target.id);}}, {rootMargin:'-25% 0px -65% 0px',threshold:0});links.forEach(a=>{const section=$(a.getAttribute('href').slice(1));if(section)io.observe(section);});})();
  setupFirebase();
  window.PostBankApp={get db(){return db;},get auth(){return auth;},get user(){return currentUser;},adminEmail:ADMIN_EMAIL,toast,escape:esc,loadPublicData};
})();
