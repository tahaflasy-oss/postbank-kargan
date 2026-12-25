راهنمای راه‌اندازی دستیار هوشمند پست بانک کرگان

توجه: مدل llama-3.1-8b-instruct در Cloudflare منسوخ شده است (۳۰ مه ۲۰۲۶).
به جای آن از @cf/google/gemma-4-26b-a4b-it استفاده شده است.

الف) Cloudflare
1. وارد dash.cloudflare.com شوید و Workers & Pages را باز کنید.
2. Worker با نام postbank-kargan-ai را باز کنید (اگر نیست، با همین نام بسازید).
3. Edit code را بزنید، همه کد قبلی را پاک کنید، محتوای worker.js را بچسبانید و Deploy کنید.
4. در بخش Bindings (یا Settings > Bindings) یک Binding از نوع Workers AI با نام AI اضافه کنید و Deploy کنید.

ب) GitHub
1. فایل ZIP را باز کنید.
2. در مخزن سایت: Add file > Upload files
3. ai-config.js و assistant-page.js را در همان پوشه فایل‌های قبلی آپلود و Commit کنید.
   (assistant.html و assistant-page.css تغییری نکرده‌اند. worker.js را لازم نیست آپلود کنید.)
4. چند دقیقه صبر کنید و صفحه را دوباره بارگذاری کنید.

ج) تست
صفحه assistant.html را از https://tahaflasy-oss.github.io باز کنید و یک سؤال بپرسید.
باز کردن مستقیم آدرس Worker خطای «دسترسی مجاز نیست» می‌دهد و طبیعی است.
اگر «سرویس موقتاً در دسترس نیست» دیدید: نام Binding و بخش Logs در Worker را بررسی کنید.

امنیت
- هیچ کلیدی در فایل‌های سایت وجود ندارد.
- محدودیت دامنه جلوی سوءاستفاده خارج از مرورگر را کامل نمی‌گیرد. مصرف Workers AI را در داشبورد زیر نظر داشته باشید
  و در صورت نیاز Rate Limiting اضافه کنید.
