import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const cdpBase = process.env.CDP_BASE_URL ?? 'http://127.0.0.1:9222'
const outputDir = process.env.ZOPIA_DUMP_DIR ?? path.resolve('artifacts', 'zopia-cdp')
const filter = (process.env.ZOPIA_TAB_FILTER ?? 'zopia.ai').toLowerCase()

async function fetchJson(url) {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Request failed for ${url}: ${response.status}`)
  }

  return response.json()
}

async function connectPageWebSocket(wsUrl) {
  const socket = new WebSocket(wsUrl)
  const pending = new Map()
  let counter = 0

  const ready = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })

  socket.addEventListener('message', (event) => {
    const payload = JSON.parse(String(event.data))

    if (!payload.id) {
      return
    }

    const resolver = pending.get(payload.id)

    if (!resolver) {
      return
    }

    pending.delete(payload.id)

    if (payload.error) {
      resolver.reject(new Error(payload.error.message ?? 'CDP command failed'))
      return
    }

    resolver.resolve(payload.result)
  })

  await ready

  function send(method, params = {}) {
    const id = ++counter

    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params }))
    })
  }

  return {
    send,
    close() {
      socket.close()
    },
  }
}

function findZopiaPage(targets) {
  return (
    targets.find(
      (target) =>
        target.type === 'page' &&
        `${target.url} ${target.title}`.toLowerCase().includes(filter),
    ) ?? null
  )
}

async function main() {
  const targets = await fetchJson(`${cdpBase}/json/list`)
  const page = findZopiaPage(targets)

  if (!page) {
    throw new Error(`No page matching "${filter}" found in ${cdpBase}/json/list`)
  }

  await mkdir(outputDir, { recursive: true })

  const client = await connectPageWebSocket(page.webSocketDebuggerUrl)

  try {
    await client.send('Page.enable')
    await client.send('Runtime.enable')

    const runtime = await client.send('Runtime.evaluate', {
      expression: `(() => {
        const elements = [...document.querySelectorAll('h1,h2,h3,button,input,textarea,select,a,[role],[aria-label]')]
          .slice(0, 600)
          .map((element) => ({
            tag: element.tagName.toLowerCase(),
            text: (element.innerText || element.textContent || '').trim().slice(0, 240),
            role: element.getAttribute('role'),
            ariaLabel: element.getAttribute('aria-label'),
            className: typeof element.className === 'string' ? element.className : '',
          }))

        return {
          href: location.href,
          title: document.title,
          text: document.body ? document.body.innerText : '',
          html: document.documentElement ? document.documentElement.outerHTML : '',
          elements,
        }
      })()`,
      returnByValue: true,
    })

    const layout = await client.send('Page.getLayoutMetrics')
    const width = Math.ceil(layout.contentSize.width || 1440)
    const height = Math.ceil(layout.contentSize.height || 2000)

    const screenshot = await client.send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: {
        x: 0,
        y: 0,
        width,
        height,
        scale: 1,
      },
    })

    const value = runtime.result?.value

    if (!value) {
      throw new Error('Runtime evaluation returned no value')
    }

    await writeFile(path.join(outputDir, 'page.json'), JSON.stringify(value, null, 2), 'utf8')
    await writeFile(path.join(outputDir, 'page.html'), value.html, 'utf8')
    await writeFile(path.join(outputDir, 'page.txt'), value.text, 'utf8')
    await writeFile(path.join(outputDir, 'page.png'), Buffer.from(screenshot.data, 'base64'))

    console.log(
      JSON.stringify(
        {
          outputDir,
          href: value.href,
          title: value.title,
          elements: value.elements.length,
        },
        null,
        2,
      ),
    )
  } finally {
    client.close()
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
