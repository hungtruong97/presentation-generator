import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import React from 'react';
import fs from 'fs';
import path from 'path';

// ─── Load the IIFE source into the test environment ─────
// Settings.js must load first (it exports window.SettingsPage)
// PresentationGenerator.js depends on window.SettingsPage

let PresentationGenerator;

function loadSourceFiles() {
  // Settings.js - exports window.SettingsPage
  const settingsCode = fs.readFileSync(
    path.resolve(__dirname, '../Settings.js'), 'utf-8'
  );
  // PresentationGenerator.js - mounts to #root, but we intercept that
  const pgCode = fs.readFileSync(
    path.resolve(__dirname, '../PresentationGenerator.js'), 'utf-8'
  );

  // Execute Settings.js first
  const settingsFunc = new Function(settingsCode);
  settingsFunc();

  // For PresentationGenerator.js, we intercept ReactDOM.createRoot
  // so we can capture the component instead of it auto-mounting
  let capturedComponent = null;
  const originalCreateRoot = globalThis.ReactDOM.createRoot;
  globalThis.ReactDOM.createRoot = () => ({
    render: (element) => {
      capturedComponent = element;
    },
  });

  // Need a #root element for the code to find
  const rootEl = document.createElement('div');
  rootEl.id = 'root';
  document.body.appendChild(rootEl);

  const pgFunc = new Function(pgCode);
  pgFunc();

  // Restore createRoot
  globalThis.ReactDOM.createRoot = originalCreateRoot;

  // Extract the component type from the captured element
  PresentationGenerator = capturedComponent?.type || capturedComponent;

  // Clean up
  document.body.removeChild(rootEl);
}

beforeEach(() => {
  // Reset CONFIG
  window.CONFIG = {
    ANTHROPIC_API_KEY: 'sk-ant-test-key-1234567890',
    OPENAI_API_KEY: 'sk-openai-test-key-1234567890',
    DEFAULT_PROVIDER: 'anthropic',
  };

  // Mock fetch globally
  globalThis.fetch = vi.fn();

  // Mock navigator.clipboard
  Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: vi.fn().mockResolvedValue(undefined) },
    writable: true,
    configurable: true,
  });

  // Mock URL.createObjectURL / revokeObjectURL
  globalThis.URL.createObjectURL = vi.fn(() => 'blob:mock-url');
  globalThis.URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// Load source files once
loadSourceFiles();

// ─── Helper: render the component ───────────────────────

function renderApp() {
  return render(React.createElement(PresentationGenerator));
}

// ─── Helper: mock a successful Anthropic API response ───

function mockAnthropicResponse(text) {
  globalThis.fetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      content: [{ type: 'text', text }],
    }),
  });
}

function mockOpenAIResponse(text) {
  globalThis.fetch.mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      choices: [{ message: { content: text } }],
    }),
  });
}

// ═════════════════════════════════════════════════════════
// TESTS
// ═════════════════════════════════════════════════════════

describe('PresentationGenerator - Initial Render', () => {
  it('renders the main heading', () => {
    renderApp();
    expect(screen.getByText('Presentation Generator')).toBeInTheDocument();
  });

  it('renders the subtitle', () => {
    renderApp();
    expect(screen.getByText(/Brief → Narrative → Content → Visuals → Code/)).toBeInTheDocument();
  });

  it('renders Step 1 form', () => {
    renderApp();
    expect(screen.getByText('Step 1: Enter Your Brief')).toBeInTheDocument();
  });

  it('renders all required form fields', () => {
    renderApp();
    expect(screen.getByPlaceholderText(/RSDB Project/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Senior leadership/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Get approval/)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Describe the situation/)).toBeInTheDocument();
  });

  it('renders the phase progress indicator with 5 phases', () => {
    renderApp();
    expect(screen.getByText('Brief')).toBeInTheDocument();
    expect(screen.getByText('Narrative')).toBeInTheDocument();
    expect(screen.getByText('Content')).toBeInTheDocument();
    expect(screen.getByText('Visuals')).toBeInTheDocument();
    expect(screen.getByText('Code')).toBeInTheDocument();
  });
});

describe('PresentationGenerator - Form Interaction', () => {
  it('updates brief fields when typing', () => {
    renderApp();
    const nameInput = screen.getByPlaceholderText(/RSDB Project/);
    fireEvent.change(nameInput, { target: { value: 'My Project' } });
    expect(nameInput.value).toBe('My Project');
  });

  it('disables the generate button when required fields are empty', () => {
    renderApp();
    const button = screen.getByText('Generate Narrative Flow');
    expect(button.closest('button')).toBeDisabled();
  });

  it('enables the generate button when all required fields are filled', () => {
    renderApp();

    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'Test' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'Team' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'Inform' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'Context here' } });

    const button = screen.getByText('Generate Narrative Flow');
    expect(button.closest('button')).not.toBeDisabled();
  });
});

describe('PresentationGenerator - Provider & Model Selection', () => {
  it('defaults to Anthropic provider', () => {
    renderApp();
    const providerSelect = screen.getByDisplayValue('Anthropic (Claude)');
    expect(providerSelect).toBeInTheDocument();
  });

  it('shows Anthropic models by default', () => {
    renderApp();
    expect(screen.getByDisplayValue('Claude Sonnet 4.5 (Default)')).toBeInTheDocument();
  });

  it('switches to OpenAI models when provider changes', () => {
    renderApp();
    const providerSelect = screen.getByDisplayValue('Anthropic (Claude)');
    fireEvent.change(providerSelect, { target: { value: 'openai' } });
    expect(screen.getByDisplayValue('GPT-4.1 (Default)')).toBeInTheDocument();
  });

  it('resets model to default when switching providers', () => {
    renderApp();
    const providerSelect = screen.getByDisplayValue('Anthropic (Claude)');

    // Switch to OpenAI
    fireEvent.change(providerSelect, { target: { value: 'openai' } });
    expect(screen.getByDisplayValue('GPT-4.1 (Default)')).toBeInTheDocument();

    // Switch back to Anthropic
    fireEvent.change(screen.getByDisplayValue('OpenAI (ChatGPT)'), { target: { value: 'anthropic' } });
    expect(screen.getByDisplayValue('Claude Sonnet 4.5 (Default)')).toBeInTheDocument();
  });
});

describe('PresentationGenerator - Phase 1 (Brief to Blueprint)', () => {
  function fillRequiredFields() {
    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'Test Project' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'Engineers' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'Inform about progress' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'We need to update the team' } });
  }

  it('calls the Anthropic API on generate', async () => {
    mockAnthropicResponse('Phase 1 output: slide structure...');
    renderApp();
    fillRequiredFields();

    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledOnce();
    });

    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:3002/api/anthropic');
    const body = JSON.parse(options.body);
    expect(body.apiKey).toBe('sk-ant-test-key-1234567890');
    expect(body.model).toBe('claude-sonnet-4-5-20250929');
    expect(body.messages[0].content).toContain('Test Project');
  });

  it('calls OpenAI API when provider is openai', async () => {
    mockOpenAIResponse('Phase 1 output from OpenAI...');
    renderApp();

    // Switch provider
    fireEvent.change(screen.getByDisplayValue('Anthropic (Claude)'), { target: { value: 'openai' } });
    fillRequiredFields();

    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => {
      expect(globalThis.fetch).toHaveBeenCalledOnce();
    });

    const [url, options] = globalThis.fetch.mock.calls[0];
    expect(url).toBe('http://localhost:3002/api/openai');
    const body = JSON.parse(options.body);
    expect(body.apiKey).toBe('sk-openai-test-key-1234567890');
  });

  it('displays phase 1 output and transitions to phase1 state', async () => {
    mockAnthropicResponse('SLIDE 1: Cover\nSLIDE 2: Overview');
    renderApp();
    fillRequiredFields();

    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => {
      expect(screen.getByText(/SLIDE 1: Cover/)).toBeInTheDocument();
    });

    // Now in phase1 - should show data input
    expect(screen.getByText('Step 2: Provide Your Data')).toBeInTheDocument();
  });

  it('displays error message when API call fails', async () => {
    globalThis.fetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid API key' } }),
    });

    renderApp();
    fillRequiredFields();
    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => {
      expect(screen.getByText(/Invalid API key/)).toBeInTheDocument();
    });
  });

  it('shows error when API key is missing', async () => {
    window.CONFIG.ANTHROPIC_API_KEY = '';
    renderApp();
    fillRequiredFields();
    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => {
      expect(screen.getByText(/configure your Anthropic API key/)).toBeInTheDocument();
    });
  });
});

describe('PresentationGenerator - Phase 2 (Data to Content)', () => {
  async function goToPhase1() {
    mockAnthropicResponse('Phase 1: Slide structure here');
    renderApp();

    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'Test' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'Team' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'Inform' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'Context' } });

    fireEvent.click(screen.getByText('Generate Narrative Flow'));
    await waitFor(() => screen.getByText('Step 2: Provide Your Data'));
  }

  it('disables generate button when data input is empty', async () => {
    await goToPhase1();
    const button = screen.getByText('Generate Slide Content');
    expect(button.closest('button')).toBeDisabled();
  });

  it('enables generate button when data is provided', async () => {
    await goToPhase1();
    fireEvent.change(screen.getByPlaceholderText(/Paste your data/), { target: { value: 'Revenue: $1M' } });
    const button = screen.getByText('Generate Slide Content');
    expect(button.closest('button')).not.toBeDisabled();
  });

  it('calls API with phase 1 output and user data', async () => {
    await goToPhase1();
    mockAnthropicResponse('Phase 2: SLIDE 1 content...');

    fireEvent.change(screen.getByPlaceholderText(/Paste your data/), { target: { value: 'Revenue: $1M' } });
    fireEvent.click(screen.getByText('Generate Slide Content'));

    await waitFor(() => {
      expect(screen.getByText('Phase 2: Slide Content')).toBeInTheDocument();
    });

    // The second API call (first was phase 1)
    const [, options] = globalThis.fetch.mock.calls[1];
    const body = JSON.parse(options.body);
    expect(body.messages[0].content).toContain('Phase 1: Slide structure here');
    expect(body.messages[0].content).toContain('Revenue: $1M');
  });
});

describe('PresentationGenerator - Phase 4 (Code Output)', () => {
  async function goToDone() {
    // Phase 1
    mockAnthropicResponse('Phase 1 output');
    renderApp();

    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'Test' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'Team' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'Inform' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'Ctx' } });
    fireEvent.click(screen.getByText('Generate Narrative Flow'));
    await waitFor(() => screen.getByText('Step 2: Provide Your Data'));

    // Phase 2
    mockAnthropicResponse('Phase 2 output');
    fireEvent.change(screen.getByPlaceholderText(/Paste your data/), { target: { value: 'Data' } });
    fireEvent.click(screen.getByText('Generate Slide Content'));
    await waitFor(() => screen.getByText('Phase 2: Slide Content'));

    // Phase 3
    mockAnthropicResponse('Phase 3 output');
    fireEvent.click(screen.getByText('Generate Visual Direction'));
    await waitFor(() => screen.getByText('Phase 3: Visual Direction'));

    // Phase 4
    mockAnthropicResponse('<html><body><div class="slide active">Slide 1</div></body></html>');
    fireEvent.click(screen.getByText('Generate Presentation Code'));
    await waitFor(() => screen.getByText('Phase 4: Generated HTML/CSS'));
  }

  it('renders code view by default', async () => {
    await goToDone();
    // Code view should be visible (pre element with the code)
    expect(screen.getByText(/class="slide active"/)).toBeInTheDocument();
  });

  it('toggles between code and preview', async () => {
    await goToDone();
    const toggleBtn = screen.getByText('Show Preview');
    fireEvent.click(toggleBtn);
    // After clicking, button should say "Show Code"
    expect(screen.getByText('Show Code')).toBeInTheDocument();
    // Should have an iframe
    expect(screen.getByTitle('Presentation Preview')).toBeInTheDocument();
  });

  it('strips markdown code fences from phase 4 output', async () => {
    // Phase 1-3
    mockAnthropicResponse('p1');
    renderApp();
    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'T' } });
    fireEvent.click(screen.getByText('Generate Narrative Flow'));
    await waitFor(() => screen.getByText('Step 2: Provide Your Data'));

    mockAnthropicResponse('p2');
    fireEvent.change(screen.getByPlaceholderText(/Paste your data/), { target: { value: 'D' } });
    fireEvent.click(screen.getByText('Generate Slide Content'));
    await waitFor(() => screen.getByText('Phase 2: Slide Content'));

    mockAnthropicResponse('p3');
    fireEvent.click(screen.getByText('Generate Visual Direction'));
    await waitFor(() => screen.getByText('Phase 3: Visual Direction'));

    // Phase 4 with markdown fences
    mockAnthropicResponse('```html\n<html><body>Clean</body></html>\n```');
    fireEvent.click(screen.getByText('Generate Presentation Code'));
    await waitFor(() => screen.getByText('Phase 4: Generated HTML/CSS'));

    // Toggle to preview to check the cleaned HTML
    fireEvent.click(screen.getByText('Show Preview'));
    const iframe = screen.getByTitle('Presentation Preview');
    // srcDoc should not contain the ``` fences
    expect(iframe.getAttribute('srcdoc')).not.toContain('```');
    expect(iframe.getAttribute('srcdoc')).toContain('<html>');
  });

  it('provides a download button', async () => {
    await goToDone();
    expect(screen.getByText('Download HTML')).toBeInTheDocument();
  });

  it('provides a Start New Presentation button that resets state', async () => {
    await goToDone();
    fireEvent.click(screen.getByText('Start New Presentation'));
    // Should be back to input phase
    expect(screen.getByText('Step 1: Enter Your Brief')).toBeInTheDocument();
  });
});

describe('PresentationGenerator - Settings Modal', () => {
  it('opens settings modal when gear icon is clicked', () => {
    renderApp();
    // The settings button has title "Settings"
    const settingsBtn = screen.getByTitle('Settings');
    fireEvent.click(settingsBtn);
    // Settings modal should appear
    expect(screen.getByText('Save Settings')).toBeInTheDocument();
  });
});

describe('PresentationGenerator - Model Mapping', () => {
  it('maps sonnet-4.5 to claude-sonnet-4-5-20250929', async () => {
    mockAnthropicResponse('response');
    renderApp();

    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'T' } });

    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(body.model).toBe('claude-sonnet-4-5-20250929');
  });

  it('maps gpt-4.1 to gpt-4.1 for OpenAI', async () => {
    mockOpenAIResponse('response');
    renderApp();

    fireEvent.change(screen.getByDisplayValue('Anthropic (Claude)'), { target: { value: 'openai' } });
    fireEvent.change(screen.getByPlaceholderText(/RSDB Project/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Senior leadership/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Get approval/), { target: { value: 'T' } });
    fireEvent.change(screen.getByPlaceholderText(/Describe the situation/), { target: { value: 'T' } });

    fireEvent.click(screen.getByText('Generate Narrative Flow'));

    await waitFor(() => expect(globalThis.fetch).toHaveBeenCalled());

    const body = JSON.parse(globalThis.fetch.mock.calls[0][1].body);
    expect(body.model).toBe('gpt-4.1');
  });
});
