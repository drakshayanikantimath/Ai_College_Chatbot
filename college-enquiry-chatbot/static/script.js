document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const chatMessages = document.getElementById("chat-messages");
  const clearBtn = document.getElementById("clear-chat-btn");
  const suggestionButtons = document.querySelectorAll(".suggestion-btn");

  function appendMessage(role, text, metaText = "", suggestions = []) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

    const avatar = document.createElement("div");
    avatar.className = `avatar ${role === "user" ? "user-avatar" : "bot-avatar"}`;
    avatar.textContent = role === "user" ? "You" : "AI";

    const bubble = document.createElement("div");
    bubble.className = `bubble ${role === "user" ? "user-bubble" : "bot-bubble"}`;

    const p = document.createElement("p");
    p.style.margin = "0";
    p.textContent = text;
    bubble.appendChild(p);

    if (metaText) {
      const meta = document.createElement("div");
      meta.className = "msg-meta";
      meta.textContent = metaText;
      bubble.appendChild(meta);
    }

    if (Array.isArray(suggestions) && suggestions.length > 0) {
      const wrap = document.createElement("div");
      wrap.style.marginTop = "8px";
      wrap.style.display = "flex";
      wrap.style.flexWrap = "wrap";
      wrap.style.gap = "6px";

      suggestions.forEach((q) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn-secondary";
        btn.style.fontSize = "0.78rem";
        btn.style.padding = "5px 10px";
        btn.textContent = q;
        btn.addEventListener("click", () => sendQuestion(q));
        wrap.appendChild(btn);
      });
      bubble.appendChild(wrap);
    }

    row.appendChild(avatar);
    row.appendChild(bubble);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  async function sendQuestion(question) {
    const trimmed = question.trim();
    if (!trimmed) return;

    appendMessage("user", trimmed);
    userInput.value = "";

    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        appendMessage("bot", data.error || "Unable to process request.");
        return;
      }

      const meta = data.is_fallback
        ? `Cosine similarity: ${data.similarity} (below threshold)`
        : `${data.category} · Cosine similarity: ${data.similarity}`;

      appendMessage("bot", data.answer, meta, data.suggestions || []);
    } catch {
      appendMessage("bot", "Network error while contacting the Flask chatbot server.");
    }
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendQuestion(userInput.value);
  });

  suggestionButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const q = btn.getAttribute("data-question") || "";
      sendQuestion(q);
    });
  });

  clearBtn.addEventListener("click", () => {
    chatMessages.innerHTML = "";
    appendMessage(
      "bot",
      "Chat cleared. Ask any question about admissions, courses, campus facilities, or VTU academics."
    );
  });
});
