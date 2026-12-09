# ✨ IELTS Lingo - 雅思阅读 AI 划词助手

一款专为雅思阅读（支持普通英文网页及本地沙盒版真题，如 ZYZ）设计的开源 Chrome 划词解析插件。

## 📸 效果预览

<img width="882" height="930" alt="7d7932def27bd2742237a87e827d4055" src="https://github.com/user-attachments/assets/10f55295-c201-492c-88c7-1390c97fc3b8" />

<img width="1971" height="1280" alt="9370d1f5b1601767a9b6c51eaa5eded8" src="https://github.com/user-attachments/assets/4d3875fc-c9e9-4bb0-acfc-9fd063593d74" />

## 🚀 核心功能
- **语境化单词解析**：结合所在段落上下文精准释义，自动标注熟词僻义与高频雅思同义替换。
- **长难句主干拆解**：自动剥离主干与修饰成分，提炼雅思阅读高频考点与逻辑词（如绝对限定词、因果关系）。
- **多模型自由切换**：内置 Google Gemini（默认 `gemini-3-flash-preview`）、DeepSeek、通义千问、Kimi、硅基流动、OpenAI 及自定义 OpenAI 兼容接口。
- **自定义 System Prompt**：可在设置页自由修改提示词，打造专属阅读教练。
- **本地生词本**：支持一键收藏解析结果，并随时导出为 Markdown 文件复盘。
- **隐私安全**：所有 API Key 与生词记录仅保存在本地浏览器，不经过任何第三方服务器。

## 📦 安装指南
1. 点击本页面右侧的 **Releases** 下载最新的 `ielts-lingo-v1.0.0.zip`，解压到本地任意文件夹。
2. 在 Chrome 地址栏输入 `chrome://extensions/` 并回车，打开右上角的 **开发者模式（Developer mode）**。
3. 点击左上角 **加载已解压的扩展程序（Load unpacked）**，选中刚才解压的文件夹。
4. *(可选)* 如果需要在本地 HTML 模考真题（`file://` 开头）中使用，请点击插件卡片的 **详情（Details）**，开启 **允许访问文件网址（Allow access to file URLs）**。

## ⚙️ 配置 API
1. 点击浏览器右上角插件图标（或详情页的 `Extension options`）打开设置页。
2. 选择你常用的 AI 服务商（推荐 Google Gemini 免费额度，或国内直连的 DeepSeek / 通义千问 / Kimi）。
3. 填入你的 API Key，点击 **测试连接**，提示成功后点击 **保存配置** 即可刷新网页划词使用。

