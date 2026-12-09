(() => {
    if (window.__ieltsLingoInjected) return;
    window.__ieltsLingoInjected = true;

    const host = document.createElement("div");
    host.id = "ielts-lingo-host";
    host.style.cssText = "position: fixed; z-index: 2147483647; top: 0; left: 0; width: 0; height: 0;";
    document.documentElement.appendChild(host);

    const shadow = host.attachShadow({ mode: "open" });

    const style = document.createElement("style");
    style.textContent = `
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .trigger-btn {
      position: fixed;
      display: none;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      background: #2C2A29;
      color: #FFFBF7;
      border: none;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 500;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.18);
      transition: transform 0.15s ease, background 0.15s ease;
    }
    .trigger-btn:hover { background: #46423F; transform: translateY(-1px); }

    .card {
      position: fixed;
      display: none;
      flex-direction: column;
      width: 390px;
      max-width: calc(100vw - 24px);
      max-height: 460px;
      background: #FFFDF9;
      color: #2C2A29;
      border: 1px solid #EDE6DC;
      border-radius: 14px;
      box-shadow: 0 12px 32px rgba(44, 42, 41, 0.14);
      overflow: hidden;
    }
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 14px;
      background: #FAF5EE;
    }
    .card-title {
      font-size: 13px;
      font-weight: 600;
      color: #8C5A3C;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 240px;
    }
    .card-actions { display: flex; align-items: center; gap: 6px; }
    .icon-btn {
      border: none;
      background: transparent;
      color: #7A726A;
      font-size: 12px;
      padding: 4px 8px;
      border-radius: 6px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .icon-btn:hover { background: #EFE7DC; color: #2C2A29; }
    .icon-btn.saved { color: #B45309; font-weight: 600; }

    .card-body {
      padding: 14px 16px;
      overflow-y: auto;
      font-size: 13.5px;
      line-height: 1.65;
      color: #33302E;
    }
    .card-body h1, .card-body h2, .card-body h3 {
      font-size: 14px;
      margin: 10px 0 6px;
      color: #2C2A29;
    }
    .card-body p { margin: 0 0 8px; }
    .card-body ul { margin: 4px 0 8px; padding-left: 18px; }
    .card-body li { margin-bottom: 4px; }
    .card-body strong { color: #1F1D1B; font-weight: 600; }
    .card-body code {
      background: #F4ECE1;
      padding: 1px 5px;
      border-radius: 4px;
      font-size: 12.5px;
    }
    .loading { color: #9C9288; font-size: 13px; }
    .error { color: #C0392B; background: #FDF2F2; padding: 10px; border-radius: 8px; font-size: 13px; }
  `;

    const triggerBtn = document.createElement("button");
    triggerBtn.className = "trigger-btn";
    triggerBtn.textContent = "✨ 雅思解析";

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
    <div class="card-header">
      <div class="card-title" id="lingo-title">IELTS Lingo</div>
      <div class="card-actions">
        <button class="icon-btn" id="lingo-save" title="保存到生词本">☆ 收藏</button>
        <button class="icon-btn" id="lingo-close" title="关闭">✕</button>
      </div>
    </div>
    <div class="card-body" id="lingo-body"></div>
  `;

    shadow.appendChild(style);
    shadow.appendChild(triggerBtn);
    shadow.appendChild(card);

    const titleEl = shadow.getElementById("lingo-title");
    const bodyEl = shadow.getElementById("lingo-body");
    const saveBtn = shadow.getElementById("lingo-save");
    const closeBtn = shadow.getElementById("lingo-close");

    let currentSelection = "";
    let currentContext = "";
    let currentMarkdown = "";
    let activePort = null;

    function renderMarkdown(md) {
        const escaped = md
            .replace(/&/g, "&")
            .replace(/</g, "<")
            .replace(/>/g, ">");

        const lines = escaped.split("\n");
        let html = "";
        let inList = false;

        for (let raw of lines) {
            let line = raw
                .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                .replace(/`([^`]+)`/g, "<code>$1</code>");

            if (/^\s*[-*•]\s+/.test(line)) {
                if (!inList) { html += "<ul>"; inList = true; }
                html += `<li>${line.replace(/^\s*[-*•]\s+/, "")}</li>`;
            } else {
                if (inList) { html += "</ul>"; inList = false; }
                if (/^###\s+/.test(line)) {
                    html += `<h3>${line.replace(/^###\s+/, "")}</h3>`;
                } else if (/^##\s+/.test(line)) {
                    html += `<h2>${line.replace(/^##\s+/, "")}</h2>`;
                } else if (line.trim() !== "") {
                    html += `<p>${line}</p>`;
                }
            }
        }
        if (inList) html += "</ul>";
        return html;
    }

    function hideAll() {
        triggerBtn.style.display = "none";
        card.style.display = "none";
        if (activePort) {
            activePort.disconnect();
            activePort = null;
        }
    }

    function getSurroundingContext(selection) {
        try {
            let node = selection.anchorNode;
            if (node && node.nodeType === Node.TEXT_NODE) node = node.parentElement;
            while (node && node.innerText && node.innerText.length < 120 && node.parentElement) {
                if (["P", "DIV", "LI", "ARTICLE", "SECTION", "TD"].includes(node.tagName)) break;
                node = node.parentElement;
            }
            const text = (node?.innerText || selection.toString()).replace(/\s+/g, " ").trim();
            return text.slice(0, 800);
        } catch {
            return selection.toString();
        }
    }

    document.addEventListener("mouseup", (e) => {
        if (e.composedPath().includes(host)) return;

        setTimeout(() => {
            const sel = window.getSelection();
            const text = sel ? sel.toString().trim() : "";

            if (!text || text.length > 1000) {
                triggerBtn.style.display = "none";
                return;
            }

            currentSelection = text;
            currentContext = getSurroundingContext(sel);

            const x = Math.min(Math.max(e.clientX - 20, 12), window.innerWidth - 110);
            const y = Math.max(e.clientY - 40, 12);

            triggerBtn.style.left = `${x}px`;
            triggerBtn.style.top = `${y}px`;
            triggerBtn.style.display = "inline-flex";
        }, 30);
    }, true);

    document.addEventListener("mousedown", (e) => {
        if (e.composedPath().includes(host)) return;
        hideAll();
    });

    closeBtn.addEventListener("click", hideAll);

    triggerBtn.addEventListener("click", () => {
        const rect = triggerBtn.getBoundingClientRect();
        triggerBtn.style.display = "none";

        const cardW = 390;
        const cardH = 380;
        const left = Math.min(Math.max(rect.left, 12), window.innerWidth - cardW - 12);
        const top = rect.bottom + cardH > window.innerHeight
            ? Math.max(12, rect.top - cardH - 8)
            : rect.bottom + 6;

        card.style.left = `${left}px`;
        card.style.top = `${top}px`;
        card.style.display = "flex";

        titleEl.textContent = currentSelection.length > 26
            ? currentSelection.slice(0, 26) + "..."
            : currentSelection;
        bodyEl.innerHTML = `<div class="loading">正在结合上下文解析...</div>`;
        saveBtn.textContent = "☆ 收藏";
        saveBtn.classList.remove("saved");
        currentMarkdown = "";

        if (activePort) activePort.disconnect();
        activePort = chrome.runtime.connect({ name: "ielts-stream" });

        activePort.onMessage.addListener((msg) => {
            if (msg.type === "CHUNK") {
                currentMarkdown += msg.text;
                bodyEl.innerHTML = renderMarkdown(currentMarkdown);
            } else if (msg.type === "ERROR") {
                bodyEl.innerHTML = `<div class="error">⚠️ ${msg.error}</div>`;
            }
        });

        activePort.postMessage({
            type: "QUERY",
            selection: currentSelection,
            context: currentContext
        });
    });

    saveBtn.addEventListener("click", async () => {
        if (!currentMarkdown || saveBtn.classList.contains("saved")) return;
        const { notes = [] } = await chrome.storage.local.get("notes");
        notes.unshift({
            id: Date.now(),
            selection: currentSelection,
            context: currentContext,
            analysis: currentMarkdown,
            url: location.href,
            date: new Date().toLocaleString()
        });
        await chrome.storage.local.set({ notes });
        saveBtn.textContent = "★ 已收藏";
        saveBtn.classList.add("saved");
    });
})();