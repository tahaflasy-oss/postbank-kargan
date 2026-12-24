/* رابط کاربری دستیار؛ برای پاسخ واقعی باید نشانی Worker تنظیم شود. */
(()=>{
 const launcher=document.getElementById('pbi-ai-launcher'),panel=document.getElementById('pbi-ai-panel');
 if(!launcher||!panel)return;
 const close=panel.querySelector('[data-pbi-close]'),messages=panel.querySelector('.pbi-ai-messages'),form=panel.querySelector('form'),input=panel.querySelector('textarea'),send=panel.querySelector('.pbi-ai-send'),suggestions=panel.querySelector('.pbi-ai-suggestions');
 const open=()=>{panel.classList.add('pbi-open');panel.setAttribute('aria-hidden','false');launcher.setAttribute('aria-expanded','true');setTimeout(()=>input.focus(),80)};
 const hide=()=>{panel.classList.remove('pbi-open');panel.setAttribute('aria-hidden','true');launcher.setAttribute('aria-expanded','false')};
 launcher.addEventListener('click',()=>panel.classList.contains('pbi-open')?hide():open());close.addEventListener('click',hide);
 function addMessage(text,kind){const el=document.createElement('div');el.className='pbi-ai-msg '+kind;el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight;return el}
 suggestions.addEventListener('click',e=>{const b=e.target.closest('button');if(b){input.value=b.textContent;input.focus()}});
 input.addEventListener('input',()=>{input.style.height='auto';input.style.height=Math.min(input.scrollHeight,100)+'px'});
 form.addEventListener('submit',e=>{e.preventDefault();const value=input.value.trim();if(!value)return;addMessage(value,'user');input.value='';input.style.height='';send.disabled=true;
 const thinking=document.createElement('div');thinking.className='pbi-ai-thinking';thinking.innerHTML='<span class="pbi-ai-dots"><i></i><i></i><i></i></span><span>در حال فکر کردن…</span>';messages.appendChild(thinking);messages.scrollTop=messages.scrollHeight;
 // این نسخه فقط رابط کاربری است و تا زمان اتصال Worker پاسخ تولید نمی‌کند.
 window.setTimeout(()=>{thinking.remove();addMessage('رابط دستیار آماده است؛ برای دریافت پاسخ هوش مصنوعی، اتصال امن Cloudflare Worker هنوز باید پیکربندی شود.','assistant');send.disabled=false;messages.scrollTop=messages.scrollHeight},900);
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&panel.classList.contains('pbi-open'))hide()});
})();
