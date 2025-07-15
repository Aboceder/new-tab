/// <reference types="chrome"/>

declare global {
  interface Window {
    chrome: typeof chrome;
  }
}

// 确保Chrome API在全局可用
export {};
