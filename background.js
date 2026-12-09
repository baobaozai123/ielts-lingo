const DEFAULT_SETTINGS = {
    baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
    apiKey: "",
    model: "gemini-3-flash-preview",
    systemPrompt: `你是一位专业的雅思（IELTS）阅读教练。用户会发给你一段网页上的【选中内容】以及它所在的【上下文段落】。请用简体中文、极简清晰的 Markdown 格式回复，不要寒暄废话。

请根据【选中内容】的长度自动切换模式：

【模式 A：如果选中内容是单词或短语（≤ 4个词）】
1. **语境义**：结合上下文，精准解释它在这里的意思（熟词僻义请特别标注）。
2. **雅思同义替换**：列出 3-5 个雅思阅读题干中高频出现的同义替换词/短语。
3. **考点提示**：一句话说明它在句中的情感色彩（褒/贬/中性）或逻辑作用。

【模式 B：如果选中内容是长难句（> 4个词）】
1. **句子主干**：提取核心主谓宾，用一句话说清“谁干了什么”。
2. **结构拆解**：用要点简明拆解从句、插入语或修饰成分。
3. **考点与逻辑**：指出转折、因果、绝对化限定词（如 only, rarely, primarily），提示可能对应的 T/F/NG 陷阱。`
};

// 点击浏览器右上角插件图标时，直接打开设置与生词本页面
chrome.action.onClicked.addListener(() => {
    chrome.runtime.openOptionsPage();
});

// 监听 content.js 建立的长连接，实现流式输出
chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== "ielts-stream") return;

    let abortController = null;

    port.onDisconnect.addListener(() => {
        if (abortController) abortController.abort();
    });

    port.onMessage.addListener(async (msg) => {
        if (msg.type !== "QUERY") return;

        const stored = await chrome.storage.local.get(Object.keys(DEFAULT_SETTINGS));
        const settings = { ...DEFAULT_SETTINGS, ...stored };

        if (!settings.apiKey.trim()) {
            port.postMessage({
                type: "ERROR",
                error: "尚未填写 API Key。请点击浏览器右上角的插件图标，在设置页填入你的 Gemini API Key。"
            });
            return;
        }

        // 自动规范化 OpenAI 兼容接口路径
        let endpoint = settings.baseUrl.trim().replace(/\/+$/, "");
        if (!endpoint.endsWith("/chat/completions")) {
            endpoint += "/chat/completions";
        }

        abortController = new AbortController();

        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${settings.apiKey.trim()}`
                },
                body: JSON.stringify({
                    model: settings.model.trim() || "gemini-2.5-flash",
                    stream: true,
                    temperature: 0.3,
                    messages: [
                        { role: "system", content: settings.systemPrompt },
                        {
                            role: "user",
                            content: `【选中内容】\n${msg.selection}\n\n【上下文段落】\n${msg.context}`
                        }
                    ]
                }),
                signal: abortController.signal
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`HTTP ${response.status}: ${errText.slice(0, 200)}`);
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder("utf-8");
            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split("\n");
                buffer = lines.pop();

                for (const line of lines) {
                    const trimmed = line.trim();
                    if (!trimmed || !trimmed.startsWith("data:")) continue;
                    const dataStr = trimmed.slice(5).trim();
                    if (dataStr === "[DONE]") {
                        port.postMessage({ type: "DONE" });
                        return;
                    }
                    try {
                        const json = JSON.parse(dataStr);
                        const delta = json.choices?.[0]?.delta?.content;
                        if (delta) {
                            port.postMessage({ type: "CHUNK", text: delta });
                        }
                    } catch (_) {
                        // 忽略非标准片段
                    }
                }
            }
            port.postMessage({ type: "DONE" });
        } catch (err) {
            if (err.name !== "AbortError") {
                port.postMessage({ type: "ERROR", error: err.message || "请求失败，请检查网络或 API 配置。" });
            }
        }
    });
});