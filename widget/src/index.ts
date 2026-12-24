/**
 * ReplyDesk chat widget. Install on any site with:
 *   <script src="https://cdn.example.com/replydesk.js" data-workspace="demo-coffee" async></script>
 */
(function () {
  const script = document.currentScript as HTMLScriptElement | null;
  const workspace = script?.dataset.workspace ?? "demo-coffee";
  const apiUrl = script?.dataset.api ?? "http://localhost:4000";
  const brand = script?.dataset.color ?? "#2563eb";

  const visitorKey = "replydesk_visitor";
  const visitorId =
    localStorage.getItem(visitorKey) ??
    (() => {
      const id = crypto.randomUUID();
      localStorage.setItem(visitorKey, id);
      return id;
    })();

  const host = document.createElement("div");
  const root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
    <style>
      :host { all: initial; font-family: ui-sans-serif, system-ui, sans-serif; }
      .bubble { position: fixed; right: 20px; bottom: 20px; width: 56px; height: 56px; border-radius: 50%;
        background: ${brand}; color: #fff; border: 0; cursor: pointer; font-size: 24px;
        box-shadow: 0 6px 20px rgba(0,0,0,.25); }
      .panel { position: fixed; right: 20px; bottom: 88px; width: 340px; max-height: 480px; display: none;
        flex-direction: column; background: #fff; border-radius: 12px; overflow: hidden;
        box-shadow: 0 12px 40px rgba(0,0,0,.25); }
      .panel.open { display: flex; }
      header { background: #0b1437; color: #fff; padding: 14px 16px; font-weight: 600; }
      .log { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; min-height: 240px; }
      .msg { max-width: 80%; padding: 8px 12px; border-radius: 12px; font-size: 14px; line-height: 1.4; }
      .me { align-self: flex-end; background: ${brand}; color: #fff; }
      .them { align-self: flex-start; background: #f1f5f9; color: #0f172a; }
      form { display: flex; border-top: 1px solid #e2e8f0; }
      input { flex: 1; border: 0; padding: 12px; font-size: 14px; outline: none; }
      button.send { border: 0; background: none; color: ${brand}; font-weight: 600; padding: 0 14px; cursor: pointer; }
    </style>
    <div class="panel" role="dialog" aria-label="Chat with us">
      <header>Chat with us</header>
      <div class="log" aria-live="polite"></div>
      <form><input aria-label="Message" placeholder="Type a message…" /><button class="send" type="submit">Send</button></form>
    </div>
    <button class="bubble" aria-label="Open chat">💬</button>
  `;
  document.body.appendChild(host);

  const panel = root.querySelector(".panel") as HTMLDivElement;
  const log = root.querySelector(".log") as HTMLDivElement;
  const form = root.querySelector("form") as HTMLFormElement;
  const input = root.querySelector("input") as HTMLInputElement;

  const add = (text: string, who: "me" | "them") => {
    const el = document.createElement("div");
    el.className = `msg ${who}`;
    el.textContent = text;
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  };

  root.querySelector(".bubble")!.addEventListener("click", () => {
    panel.classList.toggle("open");
    if (panel.classList.contains("open")) input.focus();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    add(text, "me");
    try {
      const res = await fetch(`${apiUrl}/widget/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspace, visitorId, text }),
      });
      const data = (await res.json()) as { reply?: string };
      if (data.reply) add(data.reply, "them");
    } catch {
      add("Sorry, we couldn't send that. Please try again.", "them");
    }
  });
})();
