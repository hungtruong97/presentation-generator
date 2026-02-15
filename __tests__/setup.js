// Test setup: shim globals to match the CDN-loaded browser environment
import React from 'react';
import ReactDOM from 'react-dom/client';
import '@testing-library/jest-dom';

// The source files expect React and ReactDOM on the global/window object
// (loaded via CDN <script> tags in production)
globalThis.React = React;
globalThis.ReactDOM = { createRoot: ReactDOM.createRoot };

// Default window.CONFIG (overridden per-test as needed)
globalThis.window.CONFIG = {
  ANTHROPIC_API_KEY: '',
  OPENAI_API_KEY: '',
  DEFAULT_PROVIDER: 'anthropic',
};
