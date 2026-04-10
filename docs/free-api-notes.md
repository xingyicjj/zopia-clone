# Free API Notes

更新时间：2026-04-07

## 已确认的官方免费层 / 免费额度

### 1. OpenRouter Free Models

- 官方页面：<https://openrouter.ai/openrouter/free>
- 结论：可作为文本模型的免费入口，适合做 LLM provider 原型。

### 2. Hugging Face Inference Providers

- 官方定价页：<https://huggingface.co/docs/inference-providers/main/en/pricing>
- 官方总览：<https://huggingface.co/docs/inference-providers/main/en/index>
- 结论：官方文档写明 Free 用户每月有 credits，可用于文本和图像原型。

### 3. Cloudflare Workers AI

- 官方定价页：<https://developers.cloudflare.com/workers-ai/platform/pricing/>
- 结论：官方文档写明每天有 10,000 Neurons 免费额度，适合轻量文本/图像接入。

## 没有确认到稳定免费层的部分

### 视频 API

- Replicate 官方文档：<https://replicate.com/docs/topics/models/official-models>
- 结论：官方文档能确认其为官方模型与计费入口，但没有在当前查到的官方页里确认“长期稳定免费层”。因此本项目默认将视频层保留为 mock provider，并把真实视频 API 视为后续付费扩展。
