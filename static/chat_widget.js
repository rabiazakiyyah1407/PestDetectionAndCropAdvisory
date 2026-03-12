const apiUrl = "http://localhost:3000/chat"; // Change when deploying

document.addEventListener("DOMContentLoaded", () => {

  /* ICON */
  const icon = document.createElement("div");
  icon.id = "krishi-icon";
  icon.title = "Open KrishiBot";
  icon.textContent = "🌾";
  document.body.appendChild(icon);

  /* CHAT WINDOW */
  const win = document.createElement("div");
  win.id = "krishi-window";
  document.body.appendChild(win);

  win.innerHTML = `
    <div class="header">
      <div>🌱 KrishiBot</div>
      <button id="krishi-close">✕</button>
    </div>

    <div id="krishi-body"></div>

    <div class="controls">
      <input id="krishi-input" placeholder="Ask about crop, weather, prices..." />
      <button id="krishi-send">Send</button>
      <button id="krishi-mic">🎤</button>
    </div>
  `;

  const body = document.getElementById("krishi-body");
  const input = document.getElementById("krishi-input");
  const sendBtn = document.getElementById("krishi-send");
  const micBtn = document.getElementById("krishi-mic");
  const closeBtn = document.getElementById("krishi-close");

  /* OPEN / CLOSE */
  function openChat() {
    win.classList.add("show");
    input.focus();
  }
  function closeChat() {
    win.classList.remove("show");
  }

  icon.addEventListener("click", openChat);
  closeBtn.addEventListener("click", closeChat);

  /* MESSAGE APPEND */
  function appendMessage(text, who = "bot") {
    const el = document.createElement("div");
    el.className = "msg " + (who === "user" ? "user" : "bot");
    el.textContent = text;
    body.appendChild(el);
    body.scrollTop = body.scrollHeight;
  }

  /* SEND MESSAGE */
  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    appendMessage(text, "user");
    input.value = "";

    appendMessage("...", "bot");

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text })
      });

      const json = await res.json();

      const botMsgs = body.querySelectorAll(".msg.bot");
      const lastBot = botMsgs[botMsgs.length - 1];
      if (lastBot && lastBot.textContent === "...") lastBot.remove();

      const reply = json.reply || json.result || "No response";
      appendMessage(reply, "bot");

      if ("speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(reply);
        u.lang = "en-IN";
        speechSynthesis.speak(u);
      }

    } catch (e) {
      console.error(e);
      appendMessage("Error contacting server.", "bot");
    }
  }

  sendBtn.addEventListener("click", sendMessage);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") sendMessage();
  });

  /* VOICE INPUT */
  micBtn.addEventListener("click", () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech recognition not supported!");
      return;
    }

    const rec = new SR();
    rec.lang = "en-IN";
    rec.start();

    rec.onresult = (e) => {
      input.value = e.results[0][0].transcript;
      sendMessage();
    };
  });
});
