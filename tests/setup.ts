import "@testing-library/jest-dom";

// Polyfill ResizeObserver for ECharts + jsdom component tests
if (typeof window !== "undefined" && !window.ResizeObserver) {
  window.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
