import '@testing-library/jest-dom'

class ResizeObserverMock {
  observe() {
    // no-op in jsdom
  }

  unobserve() {
    // no-op in jsdom
  }

  disconnect() {
    // no-op in jsdom
  }
}

globalThis.ResizeObserver = ResizeObserverMock as typeof ResizeObserver

if (!window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {
      // deprecated no-op
    },
    removeListener() {
      // deprecated no-op
    },
    addEventListener() {
      // no-op
    },
    removeEventListener() {
      // no-op
    },
    dispatchEvent() {
      return false
    },
  })) as typeof window.matchMedia
}

if (!HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = () => {
    // no-op in jsdom
  }
}

const svgElementPrototype = SVGElement.prototype as SVGElement & {
  getBBox?: () => { x: number; y: number; width: number; height: number }
}

if (!svgElementPrototype.getBBox) {
  svgElementPrototype.getBBox = () => ({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  })
}
