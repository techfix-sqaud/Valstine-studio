import "@testing-library/jest-dom/vitest";

// jsdom lacks ResizeObserver/matchMedia, which react-resizable-panels and
// recharts' ResponsiveContainer need — stub them so component tests don't throw.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
Object.assign(globalThis, { ResizeObserver: globalThis.ResizeObserver ?? ResizeObserverStub });

// jsdom's DOMRect is not a real constructor in this environment, which
// react-resizable-panels' Group/Panel layout code needs at mount time —
// stub a minimal constructable DOMRect so components using <Group>/<Panel>
// (e.g. the Polyglot Notebook workspace) can be unit-tested.
class DOMRectStub {
  x = 0;
  y = 0;
  width = 0;
  height = 0;
  top = 0;
  right = 0;
  bottom = 0;
  left = 0;
  constructor(x = 0, y = 0, width = 0, height = 0) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    this.top = y;
    this.left = x;
    this.right = x + width;
    this.bottom = y + height;
  }
  static fromRect(rect?: { x?: number; y?: number; width?: number; height?: number }) {
    return new DOMRectStub(rect?.x, rect?.y, rect?.width, rect?.height);
  }
  toJSON() {
    return { ...this };
  }
}
Object.assign(globalThis, { DOMRect: DOMRectStub });

if (!window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList;
}
