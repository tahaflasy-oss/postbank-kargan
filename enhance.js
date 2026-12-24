// ارقام فارسی، دکمه‌ی پاک‌کردن، دکمه‌های کپی و جنبش نتیجه
(() => {
  const fa = s => s.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const digits = root => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());)
      if (!n.parentElement.closest('script,style,textarea') && /[0-9]/.test(n.data)) n.data = fa(n.data);
  };
  digits(document.body);
  new MutationObserver(() => digits(document.body)).observe(document.body, {subtree: true, childList: true, characterData: true});

  const say = t => { const el = document.getElementById('toast'); if (!el) return; el.textContent = t; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2500); };
  const button = (text, label) => Object.assign(document.createElement('button'), {type: 'button', className: 'glass', textContent: text, ariaLabel: label});

  [['branchPhone', 'تلفن'], ['branchAddress', 'نشانی']].forEach(([id, name]) => {
    const el = document.getElementById(id); if (!el) return;
    const b = button('کپی ' + name, 'کپی ' + name + ' باجه');
    b.onclick = async () => {
      const value = el.textContent.trim().replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
      try { await navigator.clipboard.writeText(value); say(name + ' کپی شد'); }
      catch { say('کپی نشد؛ متن را دستی انتخاب کنید'); }
    };
    el.after(b);
  });

  const calc = document.getElementById('calculateBtn');
  const fields = ['calcAmount', 'calcRate', 'calcMonths'].map(id => document.getElementById(id)).filter(Boolean);
  const initial = fields.map(f => f.value);
  const pulse = () => document.querySelectorAll('.calc-results b').forEach(b => { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
  if (calc) {
    const reset = button('پاک کردن و شروع دوباره'); reset.id = 'resetBtn';
    reset.onclick = () => { fields.forEach((f, i) => { f.value = initial[i]; f.dispatchEvent(new Event('input', {bubbles: true})); }); pulse(); say('محاسبه به حالت اولیه برگشت'); };
    calc.after(reset);
    calc.addEventListener('click', pulse);
  }
})();
