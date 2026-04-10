# Zopia Workflow Clone

A practical local-first clone of the Zopia-style video ideation flow:

- idea input
- project settings
- script generation
- entities and visual anchors
- storyboard
- timeline
- asset queue and status polling
- pluggable provider routing

The goal is not to copy a closed-source product. The goal is to recreate the product shape with a stable engineering baseline that still runs without any API keys.

## Run

```bash
npm install
npm run dev
```

To run the frontend and local API gateway together:

```bash
npm run dev:full
```

Available dev commands:

- `npm run dev` starts the Vite frontend
- `npm run dev:api` starts the local API gateway on `http://localhost:8787`
- `npm run dev:full` starts both together

## Verify

```bash
npm run test
npm run build
npm run lint
```

## What is implemented

### Local workflow baseline

- deterministic script, entity, storyboard and timeline generation
- orchestration canvas powered by React Flow with auto layout
- snapshot history in local storage
- export to JSON, Markdown and storyboard CSV
- local mock image and video assets

### Real provider hooks

- `openrouter-free`
  Server-side text generation through `https://openrouter.ai/api/v1/chat/completions`
- `hf-inference`
  Server-side text generation through `https://router.huggingface.co/v1/chat/completions`
- `cloudflare-workers-ai`
  Server-side image generation through the Workers AI REST API when credentials are configured
- `hf-image`
  Server-side image generation through Hugging Face Inference models
- `replicate-video`
  Server-side video prediction through Replicate APIs

### Asset queue

- image jobs complete immediately when local mock mode is used
- Cloudflare image jobs return real data URLs when configured
- video jobs are queued asynchronously and exposed through `/api/assets/status`
- the frontend polls queued jobs and updates timeline/storyboard status automatically

## Environment variables

Copy `.env.example` and fill the providers you want:

- `OPENROUTER_API_KEY`
- `OPENROUTER_TEXT_MODEL` optional
- `HF_TOKEN`
- `HF_TEXT_MODEL` optional
- `HF_IMAGE_MODEL` optional, defaults to `black-forest-labs/FLUX.1-schnell`
- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`
- `REPLICATE_API_TOKEN`
- `REPLICATE_VIDEO_MODEL_OWNER` optional, defaults to `wan-video`
- `REPLICATE_VIDEO_MODEL_NAME` optional, defaults to `wan-2.7-t2v`
- `REPLICATE_VIDEO_RESOLUTION` optional, defaults to `720p`
- `ZOPIA_STRICT_REAL_MODE` optional (`1` or `true` to disable all mock/local fallback)

## Current provider status

- Text:
  OpenRouter and Hugging Face are wired on the server.
- Image:
  Cloudflare Workers AI and Hugging Face image providers are wired.
- Video:
  The async queue and polling flow are wired; `replicate-video` creates real Replicate predictions when `REPLICATE_API_TOKEN` is configured, and the frontend can refresh or retry jobs individually.

## Replicate video notes

- The server creates predictions through the official model prediction endpoint.
- The frontend polls `/api/assets/status`, and the server refreshes Replicate jobs against the prediction id.
- Each asset card exposes `Refresh`, `Retry`, and `Open remote` actions when a remote URL exists.
- As of April 8, 2026, the default wired model is `wan-video/wan-2.7-t2v`, but you can override it via environment variables.

## Notes

- The browser never needs secret keys.
- By default, remote failures can fall back to deterministic local pipeline behavior.
- Enable `ZOPIA_STRICT_REAL_MODE=1` to force real providers only and fail fast on any missing wiring/credentials/error.
- The orchestration canvas is rendered with `@xyflow/react` and auto-laid out with `@dagrejs/dagre`.
- Free-tier notes collected during setup are in [docs/free-api-notes.md](D:/zopia-clone/docs/free-api-notes.md).
