const PROVIDERS = {
    gemini: {
        baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
        model: "gemini-3-flash-preview",
        tip: "在 Google AI Studio 免费申请 Key：",
        url: "https://aistudio.google.com/apikey"
    },
    deepseek: {
        baseUrl: "https://api.deepseek.com",
        model: "deepseek-chat",
        tip: "在 DeepSeek 开放平台申请 Key（国内直连）：",
        url: "https://platform.deepseek.com/api_keys"
    },
    qwen: {
        baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
        model: "qwen-plus",
        tip: "在阿里云百炼平台申请 Key（国内直连）：",
        url: "https://bailian.console.aliyun.com/"
    },
    kimi: {
        baseUrl: "https://api.moonshot.cn/v1",
        model: "moonshot-v1-8k",
        tip: "在 Moonshot 开放平台申请 Key（国内直连）：",
        url: "https://platform.moonshot.cn/console/api-keys"
    },
    siliconflow: {
        baseUrl: "https://api.siliconflow.cn/v1",
        model: "Qwen/Qwen2.5-7B-Instruct",
        tip: "在硅基流动申请 Key（部分小模型免费）：",
        url: "https://cloud.siliconflow.cn/account/ak"
    },
    openai: {
        baseUrl: "https://api.openai.com/v1",
        model: "gpt-4o-mini",
        tip: "在 OpenAI 平台申请 Key：",
        url: "https://platform.openai.com/api-keys"
    },
    custom: {
        baseUrl: "",
        model: "",
        tip: "支持任何兼容 OpenAI 格式的接口（如 One-API、OpenRouter、本地 Ollama 等），请手动填写下方地址与模型名。",
        url: ""
    }
};

const DEFAULT_PROMPT = `你是一位专业的雅思（IELTS）阅读教练。用户会发给你一段网页上的【选中内容】以及它所在的【上下文段落】。请用简体中文、极简清晰的 Markdown 格式回复，不要寒暄废话。

请根据【选中内容】的长度自动切换模式：

【模式 A：如果选中内容是单词或短语（≤ 4个词）】
1. **语境义**：结合上下文，精准解释它在这里的意思（熟词僻义请特别标注）。
2. **雅思同义替换**：列出 3-5 个雅思阅读题干中高频出现的同义替换词/短语。
3. **考点提示**：一句话说明它在句中的情感色彩（褒/贬/中性）或逻辑作用。

【模式 B：如果选中内容是长难句（> 4个词）】
1. **句子主干**：提取核心主谓宾，用一句话说清“谁干了什么”。
2. **结构拆解**：用要点简明拆解从句、插入语或修饰成分。
3. **考点与逻辑**：指出转折、因果、绝对化限定词（如 only, rarely, primarily），提示可能对应的 T/F/NG 陷阱。`;

const providerEl = document.getElementById("provider");
const providerHintEl = document.getElementById("providerHint");
const baseUrlEl = document.getElementById("baseUrl");
const apiKeyEl = document.getElementById("apiKey");
const modelEl = document.getElementById("model");
const promptEl = document.getElementById("systemPrompt");
const statusEl = document.getElementById("status");
const notesListEl = document.getElementById("notesList");

let apiKeysByProvider = {};

function showStatus(text, type = "ok") {
    statusEl.textContent = text;
    statusEl.className = `status ${type}`;
}

function updateProviderHint(key) {
    const info = PROVIDERS[key] || PROVIDERS.custom;
    if (info.url) {
        providerHintEl.innerHTML = `${info.tip}<a href="${info.url}" target="_blank" rel="noreferrer">${info.url}</a>`;
    } else {
        providerHintEl.textContent = info.tip;
    }
}

// 切换服务商时，自动填充对应的 Base URL、默认模型和之前存过的 Key
providerEl.addEventListener("change", () => {
    const key = providerEl.value;
    const preset = PROVIDERS[key];
    updateProviderHint(key);

    if (key !== "custom" && preset) {
        baseUrlEl.value = preset.baseUrl;
        modelEl.value = preset.model;
    }
    apiKeyEl.value = apiKeysByProvider[key] || "";
    showStatus("已切换预设，填好 Key 后请点击“保存配置”", "info");
});

// Tab 切换
document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
        document.querySelectorAll(".panel").forEach((p) => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.add("active");
        if (btn.dataset.tab === "notebook") loadNotes();
    });
});

// 加载配置
async function loadSettings() {
    const data = await chrome.storage.local.get([
        "provider",
        "baseUrl",
        "apiKey",
        "model",
        "systemPrompt",
        "apiKeysByProvider"
    ]);

    const activeProvider = data.provider || "gemini";
    apiKeysByProvider = data.apiKeysByProvider || {};
    if (data.apiKey && !apiKeysByProvider[activeProvider]) {
        apiKeysByProvider[activeProvider] = data.apiKey;
    }

    providerEl.value = activeProvider;
    updateProviderHint(activeProvider);

    const fallback = PROVIDERS[activeProvider] || PROVIDERS.gemini;
    baseUrlEl.value = data.baseUrl || fallback.baseUrl;
    modelEl.value = data.model || fallback.model;
    apiKeyEl.value = apiKeysByProvider[activeProvider] || "";
    promptEl.value = data.systemPrompt || DEFAULT_PROMPT;
}

// 保存配置
document.getElementById("saveBtn").addEventListener("click", async () => {
    const provider = providerEl.value;
    const apiKey = apiKeyEl.value.trim();
    apiKeysByProvider[provider] = apiKey;

    await chrome.storage.local.set({
        provider,
        baseUrl: baseUrlEl.value.trim(),
        apiKey,
        model: modelEl.value.trim(),
        systemPrompt: promptEl.value,
        apiKeysByProvider
    });

    showStatus("✅ 已保存！去网页划词试试吧", "ok");
    setTimeout(() => showStatus("", "ok"), 3000);
});

// 测试连接
document.getElementById("testBtn").addEventListener("click", async () => {
    const apiKey = apiKeyEl.value.trim();
    const baseUrl = baseUrlEl.value.trim();
    const model = modelEl.value.trim();

    if (!apiKey || !baseUrl || !model) {
        showStatus("⚠️ 请先填写完整的 API Key、Base URL 和模型名称", "err");
        return;
    }

    let endpoint = baseUrl.replace(/\/+$/, "");
    if (!endpoint.endsWith("/chat/completions")) {
        endpoint += "/chat/completions";
    }

    showStatus("⏳ 正在测试连接...", "info");

    try {
        const res = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                max_tokens: 15,
                messages: [{ role: "user", content: "Reply OK." }]
            })
        });

        if (!res.ok) {
            const errText = await res.text();
            throw new Error(`HTTP ${res.status}: ${errText.slice(0, 120)}`);
        }

        showStatus("✅ 连接成功！记得点击“保存配置”", "ok");
    } catch (err) {
        showStatus(`❌ 连接失败：${err.message}`, "err");
    }
});

// 恢复默认 Prompt
document.getElementById("resetBtn").addEventListener("click", () => {
    promptEl.value = DEFAULT_PROMPT;
    showStatus("已恢复默认雅思 Prompt，请点击“保存配置”", "info");
});

// 渲染生词本
async function loadNotes() {
    const { notes = [] } = await chrome.storage.local.get("notes");
    if (!notes.length) {
        notesListEl.innerHTML = `<p style="color:#8A8178;font-size:14px;">还没有收藏记录，去网页上划词点一下「☆ 收藏」试试吧！</p>`;
        return;
    }
    notesListEl.innerHTML = notes
        .map(
            (n) => `
    <div class="note-item">
      <div class="note-head">
        <span class="note-word">${escapeHtml(n.selection)}</span>
        <div>
          <span class="note-meta">${escapeHtml(n.date)}</span>
          <button class="del-btn" data-id="${n.id}">删除</button>
        </div>
      </div>
      <div class="note-content">${escapeHtml(n.analysis)}</div>
    </div>`
        )
        .join("");

    notesListEl.querySelectorAll(".del-btn").forEach((btn) => {
        btn.addEventListener("click", async () => {
            const id = Number(btn.dataset.id);
            const { notes = [] } = await chrome.storage.local.get("notes");
            await chrome.storage.local.set({ notes: notes.filter((item) => item.id !== id) });
            loadNotes();
        });
    });
}

// 导出 Markdown
document.getElementById("exportBtn").addEventListener("click", async () => {
    const { notes = [] } = await chrome.storage.local.get("notes");
    if (!notes.length) return alert("生词本目前是空的哦");

    const md = notes
        .map(
            (n) =>
                `## ${n.selection}\n\n> **原句上下文**：${n.context}\n\n${n.analysis}\n\n*来源：${n.url} | 时间：${n.date}*\n\n---`
        )
        .join("\n\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ielts-notes-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
});

document.getElementById("clearBtn").addEventListener("click", async () => {
    if (!confirm("确定清空全部收藏记录吗？")) return;
    await chrome.storage.local.set({ notes: [] });
    loadNotes();
});

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&")
        .replace(/</g, "<")
        .replace(/>/g, ">");
}

loadSettings();