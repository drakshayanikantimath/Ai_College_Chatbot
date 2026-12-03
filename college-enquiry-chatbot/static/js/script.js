document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chat-form");
  const userInput = document.getElementById("user-input");
  const chatMessages = document.getElementById("chat-messages");
  const clearBtn = document.getElementById("clear-chat-btn");
  const collegeSelect = document.getElementById("college-select");
  const suggestionButtons = document.querySelectorAll(".suggestion-btn");

  if (!chatForm || !userInput || !chatMessages) return;

  function appendMessage(role, text, metaText = "", suggestions = []) {
    const row = document.createElement("div");
    row.className = `msg-row ${role}`;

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

    row.appendChild(bubble);
    chatMessages.appendChild(row);
    chatMessages.scrollTop = chatMessages.scrollHeight;
  }

  async function sendQuestion(question) {
    const trimmed = question.trim();
    if (!trimmed) return;
    appendMessage("user", trimmed);
    userInput.value = "";

    const collegeId = collegeSelect ? collegeSelect.value : "";

    try {
      const res = await fetch("/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, college_id: collegeId || null }),
      });
      const data = await res.json();
      if (!res.ok) {
        appendMessage("bot", data.error || "Unable to process query.");
        return;
      }
      const scopeLabel = data.college_name ? `[${data.college_name}] ` : "[General VTU] ";
      const updatedNote = data.last_updated ? ` · Updated: ${data.last_updated.slice(0, 10)}` : "";
      const meta = data.is_fallback
        ? `${scopeLabel}Cosine similarity: ${data.similarity} (fallback)`
        : `${scopeLabel}${data.category} (${data.matched_source}) · Cosine similarity: ${data.similarity}${updatedNote}`;
      appendMessage("bot", data.answer, meta, data.suggestions || []);
    } catch {
      appendMessage("bot", "Network error contacting Flask backend.");
    }
  }

  chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    sendQuestion(userInput.value);
  });

  suggestionButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      sendQuestion(btn.getAttribute("data-question") || "");
    });
  });

  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      chatMessages.innerHTML = "";
      appendMessage("bot", "Chat cleared. Select a VTU college above and ask your question.");
    });
  }
});
