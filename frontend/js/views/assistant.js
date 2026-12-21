import {
  createProject,
  requestBlueprint,
  sendChatMessage
} from "../services/api.js";

import { escapeHTML } from "../utils/text.js";

// Format Gemini replies so Markdown symbols do not appear as raw text.
function formatAssistantReply(content) {
  const codeBlocks = [];

  // Temporarily protect code blocks.
  let prepared = escapeHTML(String(content || "")).replace(
    /```([a-zA-Z0-9_-]*)\s*\n([\s\S]*?)```/g,
    (_, language, code) => {
      const token = `CODEBLOCK${codeBlocks.length}END`;
      codeBlocks.push(code);
      return token;
    }
  );

  function formatInline(text) {
    return text
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.*?)\*/g, "<em>$1</em>");
  }

  const lines = prepared.split("\n");
  const html = [];

  let paragraph = [];
  let listType = null;
  let listItems = [];

  function closeParagraph() {
    if (paragraph.length) {
      html.push(`<p>${formatInline(paragraph.join(" "))}</p>`);
      paragraph = [];
    }
  }

  function closeList() {
    if (listType && listItems.length) {
      html.push(
        `<${listType}>${listItems
          .map((item) => `<li>${formatInline(item)}</li>`)
          .join("")}</${listType}>`
      );
    }

    listType = null;
    listItems = [];
  }

  for (const originalLine of lines) {
    const line = originalLine.trim();

    if (!line) {
      closeParagraph();
      closeList();
      continue;
    }

    // Restore protected code blocks.
    const codeMatch = line.match(/^CODEBLOCK(\d+)END$/);

    if (codeMatch) {
      closeParagraph();
      closeList();

      const code = codeBlocks[Number(codeMatch[1])];

      html.push(`
        <pre style="
          overflow-x:auto;
          padding:12px;
          border-radius:8px;
          background:var(--surface);
          border:1px solid var(--border);
          white-space:pre;
        "><code>${code}</code></pre>
      `);

      continue;
    }

    // Headings.
    const heading = line.match(/^#{1,3}\s+(.+)$/);

    if (heading) {
      closeParagraph();
      closeList();

      html.push(
        `<h3 style="margin:12px 0 6px">${formatInline(heading[1])}</h3>`
      );

      continue;
    }

    // Bullet points.
    const bullet = line.match(/^[-*•]\s+(.+)$/);

    if (bullet) {
      closeParagraph();

      if (listType !== "ul") {
        closeList();
        listType = "ul";
      }

      listItems.push(bullet[1]);
      continue;
    }

    // Numbered lists.
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);

    if (numbered) {
      closeParagraph();

      if (listType !== "ol") {
        closeList();
        listType = "ol";
      }

      listItems.push(numbered[1]);
      continue;
    }

    closeList();
    paragraph.push(line);
  }

  closeParagraph();
  closeList();

  return html.join("");
}

export async function renderAssistant(root) {
  let currentBlueprint = null;
  let conversation = [];
  let sending = false;

  root.innerHTML = `
    <div style="display:flex;flex-direction:column;gap:16px">

      <section class="panel" style="padding:20px">
        <h1>PaperClip <em>AI Assistant</em></h1>
        <p style="margin-top:6px;font-size:14px">
          Your companion for studying, programming and project planning.
        </p>
      </section>

      <section class="panel" style="
        padding:18px;
        display:flex;
        flex-direction:column;
        gap:12px;
      ">

        <div style="
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:10px;
        ">
          <div>
            <h2 style="margin:0">Chat</h2>
            <p style="font-size:12px;margin-top:4px">
              PaperClip AI Assistant
            </p>
          </div>

          <button type="button" id="chat-clear" class="btn btn-glass">
            New chat
          </button>
        </div>

        <div
          id="chat-messages"
          aria-live="polite"
          style="
            height:300px;
            min-height:180px;
            overflow-y:auto;
            display:flex;
            flex-direction:column;
            gap:10px;
            padding:12px;
            border:1px solid var(--border);
            border-radius:12px;
            background:var(--surface);
          "
        >
          <div style="
            align-self:flex-start;
            max-width:85%;
            padding:11px 14px;
            border:1px solid var(--border);
            border-radius:12px;
            background:var(--panel);
          ">
            <b style="font-size:13px">PaperClip AI</b>
            <p style="margin-top:5px;font-size:14px">
              Hi! What can I help you with today?
            </p>
          </div>
        </div>

        <form id="chat-form" style="
          display:flex;
          flex-direction:column;
          gap:9px;
        ">
          <textarea
            id="chat-input"
            rows="3"
            maxlength="2000"
            required
            placeholder="Type your message here..."
            style="
              display:block;
              width:100%;
              min-height:85px;
              max-height:180px;
              resize:vertical;
              box-sizing:border-box;
              padding:12px;
              border:1px solid var(--border);
              border-radius:10px;
              font:inherit;
            "
          ></textarea>

          <div style="
            display:flex;
            justify-content:space-between;
            align-items:center;
            gap:10px;
            flex-wrap:wrap;
          ">
            <span style="font-size:12px;color:var(--muted)">
              Enter to send · Shift + Enter for a new line
            </span>

            <button
              type="submit"
              id="chat-send"
              class="btn btn-primary"
            >
              Send
            </button>
          </div>

          <p id="chat-status" aria-live="polite" style="font-size:12px"></p>
        </form>

      </section>

      <details class="panel" id="blueprint-section" style="padding:16px">
        <summary style="cursor:pointer;font-weight:600">
          Generate a Project Blueprint
        </summary>

        <p style="font-size:13px;margin:12px 0">
          Turn your project idea into suggested skills, technologies
          and development tasks.
        </p>

        <form id="ai-form" style="
          display:flex;
          flex-direction:column;
          gap:10px;
        ">
          <div class="field">
            <label for="ai-prompt">Project idea</label>
            <input
              id="ai-prompt"
              required
              maxlength="200"
              placeholder="e.g. Smart university attendance system"
            />
          </div>

          <div class="row">
            <button type="submit" class="btn btn-primary">
              Generate blueprint
            </button>

            <button type="button" class="btn btn-glass" data-sample>
              Try sample
            </button>
          </div>
        </form>
      </details>

      <div id="blueprint-output"></div>

    </div>
  `;

  const chatMessages = root.querySelector("#chat-messages");
  const chatForm = root.querySelector("#chat-form");
  const chatInput = root.querySelector("#chat-input");
  const chatSend = root.querySelector("#chat-send");
  const chatStatus = root.querySelector("#chat-status");
  const output = root.querySelector("#blueprint-output");

  // Display a message in the chat.
  function displayMessage(role, content) {
    const isUser = role === "user";
    const message = document.createElement("div");

    message.style.cssText = `
      align-self:${isUser ? "flex-end" : "flex-start"};
      max-width:85%;
      padding:11px 14px;
      border:1px solid var(--border);
      border-radius:12px;
      background:${isUser ? "var(--surface)" : "var(--panel)"};
      overflow-wrap:anywhere;
    `;

    const heading = document.createElement("b");
    heading.style.fontSize = "13px";
    heading.textContent = isUser ? "You" : "PaperClip AI";

    const body = document.createElement("div");
    body.style.cssText = `
      margin-top:5px;
      font-size:14px;
      line-height:1.6;
    `;

    if (isUser) {
      body.style.whiteSpace = "pre-wrap";
      body.textContent = content;
    } else {
      body.innerHTML = formatAssistantReply(content);
    }

    message.appendChild(heading);
    message.appendChild(body);

    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    return message;
  }

  // Show the thinking message inside the chat.
  function showThinkingIndicator() {
    const message = displayMessage("model", "Thinking...");

    message.dataset.thinking = "true";
    message.style.opacity = "0.65";

    return message;
  }

  // Enter sends; Shift + Enter creates a new line.
  chatInput.addEventListener("keydown", (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.isComposing
    ) {
      e.preventDefault();
      chatForm.requestSubmit();
    }
  });

  // Send messages to Gemini.
  chatForm.onsubmit = async (e) => {
    e.preventDefault();

    const message = chatInput.value.trim();

    if (!message || sending) return;

    sending = true;
    chatSend.disabled = true;
    chatInput.disabled = true;

    displayMessage("user", message);

    const updatedConversation = [
      ...conversation.slice(-10),
      { role: "user", content: message }
    ];

    chatInput.value = "";

    const thinkingBubble = showThinkingIndicator();

    try {
      const result = await sendChatMessage(updatedConversation);

      if (!result?.reply) {
        throw new Error("The assistant returned an empty response.");
      }

      conversation = [
        ...updatedConversation,
        { role: "model", content: result.reply }
      ];

      thinkingBubble.remove();
      displayMessage("model", result.reply);

      chatStatus.textContent = "";

    } catch (error) {
      thinkingBubble.remove();

      displayMessage(
        "model",
        error.message || "Sorry, something went wrong. Please try again."
      );

      chatStatus.textContent = "Message could not be sent.";

    } finally {
      sending = false;
      chatSend.disabled = false;
      chatInput.disabled = false;
      chatInput.focus();
    }
  };

  // Start a new conversation.
  root.querySelector("#chat-clear").onclick = () => {
    if (sending) return;

    conversation = [];

    chatMessages.innerHTML = `
      <div style="
        align-self:flex-start;
        max-width:85%;
        padding:11px 14px;
        border:1px solid var(--border);
        border-radius:12px;
        background:var(--panel);
      ">
        <b style="font-size:13px">PaperClip AI</b>
        <p style="margin-top:5px;font-size:14px">
          Hi again! What can I help you with?
        </p>
      </div>
    `;

    chatStatus.textContent = "";
    chatInput.value = "";
    chatInput.focus();
  };

  // Render project blueprint.
  function renderBlueprint(bp) {
    currentBlueprint = bp;

    output.innerHTML = `
      <section class="panel" style="
        display:flex;
        flex-direction:column;
        gap:14px;
        padding:18px;
      ">
        <div class="row" style="justify-content:space-between">
          <div>
            <span class="chip">${escapeHTML(bp.field)}</span>
            <h2 style="margin-top:8px">${escapeHTML(bp.title)}</h2>
          </div>

          <button class="btn btn-primary" id="save-as-project">
            Save as project
          </button>
        </div>

        <p>${escapeHTML(bp.overview)}</p>

        <div>
          <b style="font-size:14px">Recommended skills and technologies</b>
          <div class="row" style="margin-top:8px;gap:6px">
            ${bp.skillsNeeded.map((s) =>
              `<span class="chip">${escapeHTML(s)}</span>`
            ).join("")}
          </div>
        </div>

        <div>
          <b style="font-size:14px">Development tasks</b>
          <ul class="tasks" style="padding-left:0">
            ${bp.tasks.map((t, i) =>
              `<li><span><b>0${i + 1}.</b> ${escapeHTML(t)}</span></li>`
            ).join("")}
          </ul>
        </div>
      </section>
    `;

    output.querySelector("#save-as-project").onclick = async () => {
      const button = output.querySelector("#save-as-project");
      button.disabled = true;

      try {
        const created = await createProject({
          title: currentBlueprint.title,
          field: currentBlueprint.field,
          description: currentBlueprint.overview,
          skillsNeeded: currentBlueprint.skillsNeeded,
          teamSize: currentBlueprint.teamSize,
          initialTasks: currentBlueprint.tasks
        });

        sessionStorage.setItem("paperclipActiveProject", created.id);
        location.hash = "#teams";

      } catch (error) {
        button.disabled = false;
        alert(error.message || "Could not save the project.");
      }
    };
  }

  // Generate a project blueprint.
  async function generateProjectBlueprint(idea) {
    const button = root.querySelector('#ai-form button[type="submit"]');

    button.disabled = true;
    button.textContent = "Generating...";

    try {
      const blueprint = await requestBlueprint(idea);
      renderBlueprint(blueprint);

    } catch (error) {
      output.innerHTML = `
        <section class="panel" style="padding:16px">
          <p>${escapeHTML(error.message || "Could not generate blueprint.")}</p>
        </section>
      `;

    } finally {
      button.disabled = false;
      button.textContent = "Generate blueprint";
    }
  }

  // Sample project.
  root.querySelector("[data-sample]").onclick = () => {
    const idea = "Smart university attendance system";

    root.querySelector("#ai-prompt").value = idea;
    generateProjectBlueprint(idea);
  };

  // Blueprint form submission.
  root.querySelector("#ai-form").onsubmit = (e) => {
    e.preventDefault();

    const idea = root.querySelector("#ai-prompt").value.trim();

    if (idea) {
      generateProjectBlueprint(idea);
    }
  };
}