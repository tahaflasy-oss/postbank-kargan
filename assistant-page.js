(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const messagesEl = $("messages");
  const welcomeEl = $("welcome");
  const chatScrollEl = $("chatScroll");
  const inputEl = $("input");
  const sendBtn = $("sendBtn");
  const newChatBtn = $("newChatBtn");
  const backBtn = $("backBtn");
  const statusEl = document.querySelector(".status");
  const endpoint = window.AI_ASSISTANT_CONFIG?.endpoint || "";
  let history = [];
  let busy = false;

  /* فقط وقتی کیبورد باز است ارتفاع را دستی تنظیم کن؛ در بقیه حالت‌ها صفحه تمام‌قد است */
  function setAppHeight() {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement.style;
    const keyboardOpen = vv.scale <= 1.01 && window.innerHeight - vv.height > 150;
    if (keyboardOpen) {
      root.setProperty("--app-h", vv.height + "px");
      root.setProperty("--app-top", vv.offsetTop + "px");
    } else {
      root.removeProperty("--app-h");
      root.removeProperty("--app-top");
    }
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", setAppHeight);
    window.visualViewport.addEventListener("scroll", setAppHeight);
  }
  window.addEventListener("orientationchange", () => setTimeout(setAppHeight, 120));
  setAppHeight();

  const now = () => new Date().toLocaleTimeString("fa-IR", {hour:"2-digit", minute:"2-digit"});
  const botIcon = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.9A8 8 0 1 1 21 12Z" fill="currentColor"/><circle cx="8.5" cy="12" r="1.3" fill="#007A4D"/><circle cx="12" cy="12" r="1.3" fill="#007A4D"/><circle cx="15.5" cy="12" r="1.3" fill="#007A4D"/></svg>';

  /* فقط بخش پیام‌ها اسکرول می‌شود، نه کل صفحه */
  function scrollDown() {
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  }
  function focusInput() {
    try { inputEl.focus({preventScroll:true}); } catch (_) { inputEl.focus(); }
  }

  function addUser(text) {
    welcomeEl.classList.add("hidden");
    messagesEl.classList.remove("is-empty");
    const row = document.createElement("div");
    row.className = "row user";
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.textContent = text;
    row.append(bubble);
    messagesEl.append(row);
    scrollDown();
  }
  function addBot(text, isError=false) {
    const row = document.createElement("div");
    row.className = "row bot";
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.innerHTML = botIcon;
    const content = document.createElement("div");
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    if (isError) bubble.style.borderColor = "rgba(180,65,45,.28)";
    bubble.textContent = text;
    const meta = document.createElement("div");
    meta.className = "bot-meta";
    const time = document.createElement("time");
    time.textContent = now();
    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "copy-btn";
    copy.textContent = "کپی پاسخ";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "کپی شد ✓";
      } catch (_) {
        copy.textContent = "کپی ممکن نیست";
      }
      setTimeout(() => copy.textContent = "کپی پاسخ", 1600);
    });
    meta.append(time, copy);
    content.append(bubble, meta);
    row.append(avatar, content);
    messagesEl.append(row);
    scrollDown();
  }
  function showTyping() {
    const row = document.createElement("div");
    row.className = "row bot typing-row";
    const avatar = document.createElement("div");
    avatar.className = "avatar";
    avatar.innerHTML = botIcon;
    const bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    row.append(avatar, bubble);
    messagesEl.append(row);
    scrollDown();
    return row;
  }
  function setBusy(value) {
    busy = value;
    sendBtn.disabled = value;
    if (statusEl) statusEl.innerHTML = value ? '<i></i> در حال دریافت پاسخ…' : '<i></i> آماده پاسخ‌گویی';
  }
  async function getBotReply() {
    if (!endpoint || endpoint.includes("YOUR-WORKER")) {
      throw new Error("آدرس Cloudflare Worker در فایل ai-config.js تنظیم نشده است.");
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
    let response;
    try {
      response = await fetch(endpoint, {
        method: "POST",
        headers: {"Content-Type":"application/json"},
        body: JSON.stringify({messages: history.slice(-20)}),
        signal: controller.signal
      });
    } finally {
      clearTimeout(timer);
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `خطای سرور (${response.status})`);
    const answer = data.response || data.answer || data.result;
    if (typeof answer !== "string" || !answer.trim()) throw new Error("پاسخی از سرویس دریافت نشد.");
    return answer.trim();
  }
  async function send(text) {
    const value = (text || inputEl.value).trim();
    if (!value || busy) return;
    addUser(value);
    history.push({role:"user", content:value});
    inputEl.value = "";
    autoGrow();
    setBusy(true);
    const typing = showTyping();
    try {
      const reply = await getBotReply();
      history.push({role:"assistant", content:reply});
      typing.remove();
      addBot(reply);
    } catch (error) {
      typing.remove();
      history.pop();
      const message = error.name === "AbortError"
        ? "زمان پاسخ‌گویی تمام شد؛ لطفاً دوباره تلاش کنید."
        : error instanceof TypeError
        ? "ارتباط با سرویس برقرار نشد؛ اینترنت خود را بررسی کنید."
        : error.message || "در حال حاضر پاسخ‌گویی ممکن نیست. لطفاً بعداً تلاش کنید.";
      addBot(message, true);
    } finally {
      setBusy(false);
      focusInput();
    }
  }
  function autoGrow() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 130) + "px";
  }

  inputEl.maxLength = 2000;
  /* لمس دکمه ارسال فوکوس کادر را نگیرد تا کیبورد و کادر جابه‌جا نشوند */
  sendBtn.addEventListener("pointerdown", event => event.preventDefault());
  sendBtn.addEventListener("click", () => send());
  inputEl.addEventListener("input", autoGrow);
  inputEl.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      send();
    }
  });
  document.querySelectorAll(".prompt-card").forEach(card =>
    card.addEventListener("click", () => send(card.dataset.prompt || card.textContent.trim()))
  );
  newChatBtn.addEventListener("click", () => {
    if (busy) return;
    history = [];
    messagesEl.innerHTML = "";
    messagesEl.classList.add("is-empty");
    welcomeEl.classList.remove("hidden");
    if (chatScrollEl) chatScrollEl.scrollTop = 0;
    inputEl.value = "";
    autoGrow();
    focusInput();
  });
  backBtn.addEventListener("click", () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = "index.html";
  });
  autoGrow();
})();