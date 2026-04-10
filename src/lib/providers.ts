import type { ProviderAccess, ProviderKind, ProviderOption, Settings } from '../types'

export const providerCatalog: ProviderOption[] = [
  {
    id: 'local-text',
    kind: 'text',
    label: 'Local Text (Deterministic)',
    access: 'built-in',
    summary: 'Deterministic local script generation for offline baseline and testing.',
    envKeys: [],
  },
  {
    id: 'openrouter-free',
    kind: 'text',
    label: 'OpenRouter',
    access: 'free-tier',
    summary: 'Server-side script generation through OpenRouter chat completions.',
    docsUrl: 'https://openrouter.ai/openrouter/free',
    envKeys: ['OPENROUTER_API_KEY'],
  },
  {
    id: 'hf-inference',
    kind: 'text',
    label: 'Hugging Face Text',
    access: 'free-tier',
    summary: 'Server-side script generation through Hugging Face inference routing.',
    docsUrl: 'https://huggingface.co/docs/inference-providers/main/en/pricing',
    envKeys: ['HF_TOKEN'],
  },
  {
    id: 'local-image',
    kind: 'image',
    label: 'Local Image (Mock)',
    access: 'built-in',
    summary: 'Immediate mock keyframes for local/offline development.',
    envKeys: [],
  },
  {
    id: 'cloudflare-workers-ai',
    kind: 'image',
    label: 'Cloudflare Workers AI',
    access: 'free-tier',
    summary: 'Real image generation through Workers AI REST API.',
    docsUrl: 'https://developers.cloudflare.com/workers-ai/platform/pricing/',
    envKeys: ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'],
  },
  {
    id: 'hf-image',
    kind: 'image',
    label: 'Hugging Face Image',
    access: 'free-tier',
    summary: 'Real image generation through Hugging Face inference models.',
    docsUrl: 'https://huggingface.co/docs/inference-providers/main/en/index',
    envKeys: ['HF_TOKEN', 'HF_IMAGE_MODEL(optional)'],
  },
  {
    id: 'local-video',
    kind: 'video',
    label: 'Local Video (Mock Queue)',
    access: 'built-in',
    summary: 'Asynchronous local mock queue for video job simulation.',
    envKeys: [],
  },
  {
    id: 'replicate-video',
    kind: 'video',
    label: 'Replicate Video',
    access: 'paid',
    summary: 'Remote video generation using Replicate prediction APIs.',
    docsUrl: 'https://replicate.com/docs/topics/models/official-models',
    envKeys: ['REPLICATE_API_TOKEN'],
  },
]

export const kindLabels: Record<ProviderKind, string> = {
  text: 'Text Providers',
  image: 'Image Providers',
  video: 'Video Providers',
}

export const accessToneMap: Record<ProviderAccess, string> = {
  'built-in': 'Built-in',
  'free-tier': 'Free',
  trial: 'Trial',
  paid: 'Paid',
}

export const defaultSettings: Settings = {
  aspectRatio: '9:16',
  visualStyle: 'Neo-Noir',
  targetDuration: 45,
  textProvider: 'local-text',
  imageProvider: 'local-image',
  videoProvider: 'local-video',
}

export function getProviderById(id: string) {
  return providerCatalog.find((provider) => provider.id === id)
}
