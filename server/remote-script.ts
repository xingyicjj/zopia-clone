import type { ScriptData, WorkflowInput } from '../src/types.ts'

interface ChatResponse {
  choices?: Array<{
    message?: {
      content?: string | Array<{ type?: string; text?: string }>
    }
  }>
}

const scriptSystemPrompt = [
  'You are an AI screenplay writer for short-form vertical video.',
  'Return JSON only.',
  'Use this schema exactly:',
  '{"title":"string","tagline":"string","premise":"string","beats":["string"],"voiceover":["string"]}',
  'Write concise, production-ready Chinese copy.',
  'Provide exactly 5 beats and exactly 3 voiceover lines.',
].join(' ')

function readMessageContent(data: ChatResponse) {
  const content = data.choices?.[0]?.message?.content

  if (typeof content === 'string') {
    return content
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => part.text ?? '')
      .join('')
      .trim()
  }

  throw new Error('Model response did not include message content.')
}

export function extractJsonObject(raw: string) {
  const fencedMatch = raw.match(/```json\s*([\s\S]*?)```/i)
  const candidate = fencedMatch?.[1] ?? raw
  const start = candidate.indexOf('{')
  const end = candidate.lastIndexOf('}')

  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Unable to locate JSON object in model response.')
  }

  return JSON.parse(candidate.slice(start, end + 1)) as Partial<ScriptData>
}

function coerceStringList(value: unknown, expectedLength: number, fallback: string[]) {
  if (!Array.isArray(value)) {
    return fallback
  }

  const normalized = value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean)

  return normalized.length >= expectedLength
    ? normalized.slice(0, expectedLength)
    : fallback
}

export function coerceScriptData(value: Partial<ScriptData>, fallback: ScriptData): ScriptData {
  return {
    title: typeof value.title === 'string' && value.title.trim() ? value.title : fallback.title,
    tagline:
      typeof value.tagline === 'string' && value.tagline.trim()
        ? value.tagline
        : fallback.tagline,
    premise:
      typeof value.premise === 'string' && value.premise.trim()
        ? value.premise
        : fallback.premise,
    beats: coerceStringList(value.beats, 5, fallback.beats),
    voiceover: coerceStringList(value.voiceover, 3, fallback.voiceover),
  }
}

function buildUserPrompt(input: WorkflowInput) {
  return [
    `Idea: ${input.idea}`,
    `Aspect ratio: ${input.settings.aspectRatio}`,
    `Visual style: ${input.settings.visualStyle}`,
    `Target duration: ${input.settings.targetDuration}s`,
    'Return JSON only.',
  ].join('\n')
}

async function requestChatJson(
  url: string,
  headers: Record<string, string>,
  body: Record<string, unknown>,
) {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(`Remote provider failed (${response.status}): ${message}`)
  }

  return (await response.json()) as ChatResponse
}

export async function generateScriptWithOpenRouter(
  input: WorkflowInput,
  fallback: ScriptData,
) {
  const apiKey = process.env.OPENROUTER_API_KEY
  if (!apiKey) {
    throw new Error('OPENROUTER_API_KEY is not set.')
  }

  const data = await requestChatJson(
    'https://openrouter.ai/api/v1/chat/completions',
    {
      Authorization: `Bearer ${apiKey}`,
      'HTTP-Referer': 'http://localhost:5173',
      'X-Title': 'zopia-clone',
    },
    {
      model: process.env.OPENROUTER_TEXT_MODEL ?? 'openrouter/free',
      temperature: 0.7,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: scriptSystemPrompt },
        { role: 'user', content: buildUserPrompt(input) },
      ],
    },
  )

  return coerceScriptData(extractJsonObject(readMessageContent(data)), fallback)
}

export async function generateScriptWithHuggingFace(
  input: WorkflowInput,
  fallback: ScriptData,
) {
  const token = process.env.HF_TOKEN
  if (!token) {
    throw new Error('HF_TOKEN is not set.')
  }

  const data = await requestChatJson(
    'https://router.huggingface.co/v1/chat/completions',
    {
      Authorization: `Bearer ${token}`,
    },
    {
      model: process.env.HF_TEXT_MODEL ?? 'openai/gpt-oss-120b',
      temperature: 0.7,
      max_tokens: 700,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: scriptSystemPrompt },
        { role: 'user', content: buildUserPrompt(input) },
      ],
    },
  )

  return coerceScriptData(extractJsonObject(readMessageContent(data)), fallback)
}
