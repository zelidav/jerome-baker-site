/* Ask JB: the site's chat assistant.
 * Loaded on every page by feedback.js (one loader line there, so no page needs its own tag).
 * The conversation lives in this tab only (sessionStorage) and is sent whole to the JB app's
 * /api/site-bot/chat each turn; the app answers from the live catalog, gives an order's shipping
 * stage once the visitor types the phone number on that order, and can pass a message to the team.
 * Replies are always written with textContent: nothing from the server is treated as HTML.
 */
(function () {
  if (window.__jbAsk) return;
  window.__jbAsk = true;

  var ENDPOINT = "https://jbcustomer.cannacrypted.com/api/site-bot/chat";
  var KEY = "jbask.v1", MAX_TURNS = 16, MAX_CHARS = 700;
  var HELLO = "Hi, I'm Ask JB, an AI assistant. Ask about the glass, repairs, auctions, or an order. " +
              "For an order I'll need the phone number it was placed with.";

  var css = "" +
    "#jbask-root{all:initial;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif}" +
    "#jbask-root *{box-sizing:border-box;font-family:inherit}" +
    "#jbask-btn{position:fixed;right:max(12px,env(safe-area-inset-right));bottom:calc(max(12px,env(safe-area-inset-bottom)) + 54px);z-index:76;" +
      "min-height:44px;padding:0 14px;border:3px solid #111;border-radius:0;background:#FFF100;color:#111;font-size:13px;font-weight:800;" +
      "cursor:pointer;box-shadow:4px 4px 0 #111}" +
    "#jbask-btn:hover,#jbask-btn:focus-visible{background:#fff}" +
    "body.has-dock #jbask-btn{bottom:calc(146px + env(safe-area-inset-bottom))}" +
    "#jbask-panel{position:fixed;right:16px;bottom:122px;z-index:78;width:min(380px,calc(100vw - 32px));height:min(520px,calc(100vh - 150px));" +
      "background:#fff;color:#111;border:3px solid #111;box-shadow:6px 6px 0 #111;display:none;flex-direction:column}" +
    "body.has-dock #jbask-panel{bottom:calc(202px + env(safe-area-inset-bottom));height:min(480px,calc(100vh - 230px))}" +
    "#jbask-panel.open{display:flex}" +
    "#jbask-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:#2A3B8E;color:#fff}" +
    "#jbask-head b{font-size:15px;font-weight:800}" +
    "#jbask-head span{font-size:11px;opacity:.85;display:block;font-weight:400}" +
    "#jbask-x{border:0;background:transparent;color:#fff;font-size:22px;line-height:1;min-width:44px;min-height:44px;cursor:pointer}" +
    "#jbask-log{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f6f6f2}" +
    ".jbask-m{max-width:86%;padding:9px 11px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word;border:2px solid #111}" +
    ".jbask-m.bot{align-self:flex-start;background:#fff}" +
    ".jbask-m.me{align-self:flex-end;background:#FFF100}" +
    ".jbask-m.wait{opacity:.6;font-style:italic}" +
    "#jbask-form{display:flex;gap:8px;padding:10px;border-top:3px solid #111;background:#fff}" +
    "#jbask-in{flex:1;min-width:0;font-size:16px;padding:9px 10px;border:2px solid #111;border-radius:0;color:#111;background:#fff}" +
    "#jbask-send{border:2px solid #111;background:#2A3B8E;color:#fff;font-size:14px;font-weight:800;padding:0 14px;min-height:44px;cursor:pointer}" +
    "#jbask-send:disabled{opacity:.5;cursor:default}" +
    "#jbask-btn:focus-visible,#jbask-x:focus-visible,#jbask-in:focus-visible,#jbask-send:focus-visible{outline:3px solid #DA2342;outline-offset:2px}" +
    "@media print{#jbask-root{display:none}}";

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }

  function load() {
    try {
      var a = JSON.parse(sessionStorage.getItem(KEY) || "[]");
      return Array.isArray(a) ? a.filter(function (m) {
        return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string";
      }).slice(-MAX_TURNS) : [];
    } catch (e) { return []; }
  }
  function save(turns) { try { sessionStorage.setItem(KEY, JSON.stringify(turns.slice(-MAX_TURNS))); } catch (e) {} }

  function init() {
    var turns = load(), busy = false;
    var root = el("div", { id: "jbask-root" });
    var btn = el("button", { id: "jbask-btn", type: "button", "aria-expanded": "false", "aria-controls": "jbask-panel" }, "Ask JB");
    var panel = el("div", { id: "jbask-panel", role: "dialog", "aria-label": "Ask JB, the AI assistant" });
    var head = el("div", { id: "jbask-head" });
    var title = el("div", {});
    title.appendChild(el("b", {}, "Ask JB"));
    title.appendChild(el("span", {}, "AI assistant. A person follows up on messages."));
    var x = el("button", { id: "jbask-x", type: "button", "aria-label": "Close chat" }, "\u00d7");
    head.appendChild(title); head.appendChild(x);
    var log = el("div", { id: "jbask-log", role: "log", "aria-live": "polite" });
    var form = el("form", { id: "jbask-form" });
    var input = el("input", { id: "jbask-in", type: "text", maxlength: String(MAX_CHARS), autocomplete: "off",
                              placeholder: "Type a question", "aria-label": "Your question" });
    var send = el("button", { id: "jbask-send", type: "submit" }, "Send");
    form.appendChild(input); form.appendChild(send);
    panel.appendChild(head); panel.appendChild(log); panel.appendChild(form);
    root.appendChild(panel); root.appendChild(btn);
    document.head.appendChild(el("style", {}, css));
    document.body.appendChild(root);

    function bubble(role, text, cls) {
      var b = el("div", { "class": "jbask-m " + (role === "user" ? "me" : "bot") + (cls ? " " + cls : "") }, text);
      log.appendChild(b); log.scrollTop = log.scrollHeight;
      return b;
    }
    function draw() {
      log.textContent = "";
      bubble("assistant", HELLO);
      for (var i = 0; i < turns.length; i++) bubble(turns[i].role, turns[i].content);
    }
    function open() {
      draw(); panel.classList.add("open"); btn.setAttribute("aria-expanded", "true");
      // the feedback panel sits in the same corner: close it so the two never stack
      var fb = document.getElementById("jbfb-panel"); if (fb) fb.classList.remove("open");
      input.focus();
    }
    function close() { panel.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); }

    btn.addEventListener("click", function () { panel.classList.contains("open") ? close() : open(); });
    x.addEventListener("click", function () { close(); btn.focus(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && panel.classList.contains("open")) { close(); btn.focus(); }
    });
    // opening Feedback closes the chat for the same reason
    document.addEventListener("click", function (e) {
      if (e.target && e.target.id === "jbfb-btn") close();
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = input.value.trim().slice(0, MAX_CHARS);
      if (!q || busy) return;
      busy = true; send.disabled = true; input.value = "";
      turns.push({ role: "user", content: q }); save(turns);
      bubble("user", q);
      var wait = bubble("assistant", "Thinking\u2026", "wait");
      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: turns.slice(-MAX_TURNS) })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          var a = (j && typeof j.reply === "string" && j.reply.trim()) || "Sorry, I didn't get that. Try again.";
          wait.textContent = a; wait.classList.remove("wait");
          turns.push({ role: "assistant", content: a }); save(turns);
        })
        .catch(function () {
          wait.textContent = "I couldn't reach the assistant. Check your connection and try again.";
          wait.classList.remove("wait");
          turns.pop(); save(turns);   // the question was never answered, so it is not history
          input.value = q;
        })
        .then(function () { busy = false; send.disabled = false; log.scrollTop = log.scrollHeight; input.focus(); });
    });
  }

  if (document.body) init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
})();
