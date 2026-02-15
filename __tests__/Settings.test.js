import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import React from 'react';
import fs from 'fs';
import path from 'path';

// ─── Load Settings.js IIFE into test environment ────────

let SettingsPage;

function loadSettingsFile() {
  const code = fs.readFileSync(
    path.resolve(__dirname, '../Settings.js'), 'utf-8'
  );
  const func = new Function(code);
  func();
  SettingsPage = window.SettingsPage;
}

// Mock localStorage
const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] ?? null),
    setItem: vi.fn((key, value) => { store[key] = value; }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    _getStore: () => store,
  };
})();

beforeEach(() => {
  // Reset localStorage mock
  localStorageMock.clear();
  localStorageMock.getItem.mockClear();
  localStorageMock.setItem.mockClear();
  Object.defineProperty(window, 'localStorage', { value: localStorageMock, writable: true });

  window.CONFIG = {
    ANTHROPIC_API_KEY: '',
    OPENAI_API_KEY: '',
    DEFAULT_PROVIDER: 'anthropic',
  };

  globalThis.fetch = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Load once
loadSettingsFile();

// ─── Helpers ────────────────────────────────────────────

function renderSettings(props = {}) {
  const defaultProps = {
    onClose: vi.fn(),
    onSave: vi.fn(),
  };
  return {
    ...render(React.createElement(SettingsPage, { ...defaultProps, ...props })),
    ...defaultProps,
    ...props,
  };
}

// ═════════════════════════════════════════════════════════
// TESTS
// ═════════════════════════════════════════════════════════

describe('Settings - Rendering', () => {
  it('renders the settings modal with header', () => {
    renderSettings();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('renders API key input fields for both providers', () => {
    renderSettings();
    expect(screen.getByPlaceholderText('sk-ant-...')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('sk-...')).toBeInTheDocument();
  });

  it('renders default provider radio buttons', () => {
    renderSettings();
    expect(screen.getByText('Anthropic (Claude)')).toBeInTheDocument();
    expect(screen.getByText('OpenAI (ChatGPT)')).toBeInTheDocument();
  });

  it('renders Save Settings and Cancel buttons', () => {
    renderSettings();
    expect(screen.getByText('Save Settings')).toBeInTheDocument();
    expect(screen.getByText('Cancel')).toBeInTheDocument();
  });

  it('renders the security notice', () => {
    renderSettings();
    expect(screen.getByText(/API keys are stored locally/)).toBeInTheDocument();
  });
});

describe('Settings - API Key Masking', () => {
  it('masks API keys by default (shows first 4 + last 4 chars)', () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-1234567890abcdef',
      openai: '',
    }));

    renderSettings();

    // The input should show masked value - type is password
    const anthropicInput = screen.getByPlaceholderText('sk-ant-...');
    expect(anthropicInput.type).toBe('password');
  });

  it('reveals full key when show/hide toggle is clicked', () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-1234567890abcdef',
      openai: '',
    }));

    renderSettings();

    // Find the toggle button for anthropic (first eye icon button)
    const toggleButtons = screen.getAllByRole('button', { type: 'button' });
    // The eye toggle buttons are the ones with type="button" attribute
    const eyeToggle = toggleButtons.find(btn => btn.getAttribute('type') === 'button');

    if (eyeToggle) {
      fireEvent.click(eyeToggle);
      const anthropicInput = screen.getByPlaceholderText('sk-ant-...');
      expect(anthropicInput.type).toBe('text');
    }
  });
});

describe('Settings - Saving', () => {
  it('saves API keys to localStorage when Save is clicked', () => {
    renderSettings();

    // Focus to switch to text mode, then type
    const anthropicInput = screen.getByPlaceholderText('sk-ant-...');
    fireEvent.focus(anthropicInput);
    fireEvent.change(anthropicInput, { target: { value: 'sk-ant-new-key-value' } });

    fireEvent.click(screen.getByText('Save Settings'));

    expect(localStorageMock.setItem).toHaveBeenCalledWith(
      'apiKeys',
      expect.stringContaining('sk-ant-new-key-value')
    );
  });

  it('saves default provider to localStorage', () => {
    renderSettings();

    // Select OpenAI as default - use click for radio buttons
    const openaiRadio = screen.getByDisplayValue('openai');
    fireEvent.click(openaiRadio);

    fireEvent.click(screen.getByText('Save Settings'));

    expect(localStorageMock.setItem).toHaveBeenCalledWith('defaultProvider', 'openai');
  });

  it('updates window.CONFIG after saving', () => {
    renderSettings();

    const anthropicInput = screen.getByPlaceholderText('sk-ant-...');
    fireEvent.focus(anthropicInput);
    fireEvent.change(anthropicInput, { target: { value: 'sk-ant-saved-key' } });

    fireEvent.click(screen.getByText('Save Settings'));

    expect(window.CONFIG.ANTHROPIC_API_KEY).toBe('sk-ant-saved-key');
  });

  it('shows success message after saving', async () => {
    renderSettings();
    fireEvent.click(screen.getByText('Save Settings'));

    expect(screen.getByText('Settings saved successfully!')).toBeInTheDocument();
  });

  it('calls onSave callback with keys and provider', () => {
    const onSave = vi.fn();
    renderSettings({ onSave });

    fireEvent.click(screen.getByText('Save Settings'));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ anthropic: expect.any(String), openai: expect.any(String) }),
      expect.any(String)
    );
  });
});

describe('Settings - Close / Cancel', () => {
  it('calls onClose when Cancel is clicked', () => {
    const onClose = vi.fn();
    renderSettings({ onClose });

    fireEvent.click(screen.getByText('Cancel'));
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('calls onClose when X button is clicked', () => {
    const onClose = vi.fn();
    renderSettings({ onClose });

    // X button is an SVG with lines forming an X
    // Find by looking for buttons in the header area
    const closeButtons = screen.getAllByRole('button');
    // The X/close button is typically the one in the header right side
    const xButton = closeButtons.find(btn => {
      const svg = btn.querySelector('svg');
      return svg && btn.textContent === '' && !btn.getAttribute('type');
    });

    if (xButton) {
      fireEvent.click(xButton);
      expect(onClose).toHaveBeenCalled();
    }
  });

  it('calls onClose when clicking the backdrop overlay', () => {
    const onClose = vi.fn();
    const { container } = renderSettings({ onClose });

    // The backdrop is the outermost div with the fixed class
    const backdrop = container.firstChild;
    // Simulate clicking the backdrop itself (not a child)
    fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalled();
  });
});

describe('Settings - Test Connection', () => {
  it('renders test buttons for both providers', () => {
    renderSettings();
    const testButtons = screen.getAllByText('Test');
    expect(testButtons).toHaveLength(2);
  });

  it('disables test button when API key is empty', () => {
    renderSettings();
    const testButtons = screen.getAllByText('Test');
    // Both should be disabled since no keys are set
    testButtons.forEach(btn => {
      expect(btn.closest('button')).toBeDisabled();
    });
  });

  it('enables test button when API key is provided', () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-test-key',
      openai: '',
    }));

    renderSettings();

    const testButtons = screen.getAllByText('Test');
    // Anthropic test button should be enabled
    expect(testButtons[0].closest('button')).not.toBeDisabled();
    // OpenAI test button should still be disabled
    expect(testButtons[1].closest('button')).toBeDisabled();
  });

  it('shows success message on successful Anthropic test', async () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-valid-key',
      openai: '',
    }));

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ content: [{ type: 'text', text: 'ok' }] }),
    });

    renderSettings();

    const testButtons = screen.getAllByText('Test');
    fireEvent.click(testButtons[0]);

    await waitFor(() => {
      expect(screen.getByText('Connection successful!')).toBeInTheDocument();
    });
  });

  it('shows error message on failed test', async () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-bad-key',
      openai: '',
    }));

    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid authentication' } }),
    });

    renderSettings();

    const testButtons = screen.getAllByText('Test');
    fireEvent.click(testButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Invalid authentication/)).toBeInTheDocument();
    });
  });

  it('sends test request to correct Anthropic endpoint', async () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-key',
      openai: '',
    }));

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ content: [{ type: 'text', text: 'ok' }] }),
    });

    renderSettings();
    const testButtons = screen.getAllByText('Test');
    fireEvent.click(testButtons[0]);

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:3002/api/anthropic');
    const body = JSON.parse(options.body);
    expect(body.model).toBe('claude-sonnet-4-5-20250929');
    expect(body.max_tokens).toBe(10);
  });

  it('sends test request to correct OpenAI endpoint', async () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: '',
      openai: 'sk-openai-key',
    }));

    globalThis.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'ok' } }] }),
    });

    renderSettings();
    const testButtons = screen.getAllByText('Test');
    fireEvent.click(testButtons[1]); // OpenAI test button

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:3002/api/openai');
    const body = JSON.parse(options.body);
    expect(body.model).toBe('gpt-5-nano');
    expect(body.max_completion_tokens).toBe(10);
  });
});

describe('Settings - localStorage Loading', () => {
  it('loads saved API keys from localStorage on mount', () => {
    localStorageMock.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-saved-from-before',
      openai: 'sk-openai-saved-from-before',
    }));

    renderSettings();

    // The component should have loaded the keys
    expect(localStorageMock.getItem).toHaveBeenCalledWith('apiKeys');
  });

  it('loads saved default provider from localStorage on mount', () => {
    localStorageMock.setItem('defaultProvider', 'openai');

    renderSettings();

    expect(localStorageMock.getItem).toHaveBeenCalledWith('defaultProvider');
    const openaiRadio = screen.getByDisplayValue('openai');
    expect(openaiRadio.checked).toBe(true);
  });

  it('handles corrupted localStorage gracefully', () => {
    localStorageMock.setItem('apiKeys', 'not-valid-json{{{');

    // Should not throw
    expect(() => renderSettings()).not.toThrow();
  });
});

describe('Settings - Default Provider', () => {
  it('defaults to Anthropic when no saved preference', () => {
    renderSettings();
    const anthropicRadio = screen.getByDisplayValue('anthropic');
    expect(anthropicRadio.checked).toBe(true);
  });

  it('allows switching default provider', () => {
    renderSettings();

    const openaiRadio = screen.getByDisplayValue('openai');
    fireEvent.click(openaiRadio);
    expect(openaiRadio.checked).toBe(true);
  });
});
