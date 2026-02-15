// Visual regression tests using Playwright
// These tests capture screenshots of key UI states and compare against baselines.
// Run `npm run test:e2e` to test, `npm run test:e2e:update` to update baselines.

import { test, expect } from '@playwright/test';

// ─── Helper: serve the app ─────────────────────────────
// We serve index.html via a simple file:// URL or use Playwright's built-in
// static server. Since the app calls localhost:3002 for API calls, and the
// playwright config starts the proxy server, we mock fetch at the page level
// for the visual tests (we don't need real AI responses for layout screenshots).

const APP_URL = 'http://localhost:3002';

test.beforeEach(async ({ page }) => {
  // Intercept all API calls so we don't need real API keys
  await page.route('**/api/anthropic', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        content: [{ type: 'text', text: 'Mocked Phase Output:\n\nSLIDE 1: Cover Slide\nSLIDE 2: Executive Summary\nSLIDE 3: Key Findings\n\nData Checklist:\n🔴 Revenue figures\n🟢 Team headcount' }],
      }),
    });
  });

  await page.route('**/api/openai', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        choices: [{ message: { content: 'Mocked OpenAI response' } }],
      }),
    });
  });
});

// Helper: serve index.html from the proxy server
// Since server.js only handles /api/* routes with POST and returns 404 for
// everything else, we need to serve the frontend separately. We'll use a
// simple approach: add a static file route via Playwright's page.goto with
// file:// protocol.
function getAppUrl() {
  // Use file:// protocol to load index.html directly
  const path = require('path');
  const indexPath = path.resolve(__dirname, '../index.html');
  return `file:///${indexPath.replace(/\\/g, '/')}`;
}

// Helper: set up mock CONFIG so the app thinks API keys are configured
async function setupMockConfig(page) {
  await page.evaluate(() => {
    localStorage.setItem('apiKeys', JSON.stringify({
      anthropic: 'sk-ant-test-visual-regression-key-1234',
      openai: 'sk-test-visual-regression-key-5678',
    }));
    localStorage.setItem('defaultProvider', 'anthropic');
  });
}

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Input Phase
// ═════════════════════════════════════════════════════════

test.describe('Input Form Layout', () => {
  test('empty input form', async ({ page }) => {
    await page.goto(getAppUrl());
    // Wait for React to render
    await page.waitForSelector('text=Presentation Generator');
    // Wait for Tailwind to apply styles
    await page.waitForTimeout(1000);

    await expect(page).toHaveScreenshot('input-form-empty.png', {
      fullPage: true,
    });
  });

  test('input form with filled fields', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Fill in all form fields
    await page.fill('input[placeholder*="RSDB"]', 'Q4 Revenue Analysis');
    await page.fill('input[placeholder*="Senior leadership"]', 'Board of Directors');
    await page.fill('input[placeholder*="Get approval"]', 'Secure budget approval for 2026');
    await page.fill('input[placeholder*="Project is successful"]', 'Revenue exceeded targets by 15%');
    await page.fill('textarea[placeholder*="Describe the situation"]', 'Our Q4 performance has been exceptional with 15% revenue growth. We need to present these results to the board and request budget allocation for expansion in 2026.');
    await page.fill('textarea[placeholder*="Point 1"]', '- Revenue growth of 15%\n- Market share increased to 23%\n- Customer satisfaction at 4.8/5');
    await page.fill('input[placeholder*="Must fit"]', 'Max 20 minutes, include financial data');

    await expect(page).toHaveScreenshot('input-form-filled.png', {
      fullPage: true,
    });
  });

  test('input form with Anthropic provider selected', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Verify default provider is Anthropic
    await expect(page.locator('select').first()).toHaveValue('anthropic');

    await expect(page.locator('.bg-white.rounded-lg.shadow-sm.p-6').last()).toHaveScreenshot('provider-anthropic.png');
  });

  test('input form with OpenAI provider selected', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Switch to OpenAI
    await page.selectOption('select >> nth=0', 'openai');

    await expect(page.locator('.bg-white.rounded-lg.shadow-sm.p-6').last()).toHaveScreenshot('provider-openai.png');
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Phase Progress Indicator
// ═════════════════════════════════════════════════════════

test.describe('Phase Progress Indicator', () => {
  test('shows phase 1 (Brief) as active', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Capture just the phase indicator bar
    const phaseBar = page.locator('.bg-white.rounded-lg.shadow-sm.p-6.mb-6');
    await expect(phaseBar).toHaveScreenshot('phase-indicator-step1.png');
  });

  test('shows phase 2 (Narrative) as active after phase 1 completes', async ({ page }) => {
    await page.goto(getAppUrl());
    await setupMockConfig(page);
    await page.reload();
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Fill required fields and submit
    await page.fill('input[placeholder*="RSDB"]', 'Test');
    await page.fill('input[placeholder*="Senior leadership"]', 'Team');
    await page.fill('input[placeholder*="Get approval"]', 'Inform');
    await page.fill('textarea[placeholder*="Describe the situation"]', 'Context for testing');

    await page.click('text=Generate Narrative Flow');
    await page.waitForSelector('text=Step 2: Provide Your Data', { timeout: 10000 });

    const phaseBar = page.locator('.bg-white.rounded-lg.shadow-sm.p-6.mb-6');
    await expect(phaseBar).toHaveScreenshot('phase-indicator-step2.png');
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Settings Modal
// ═════════════════════════════════════════════════════════

test.describe('Settings Modal Layout', () => {
  test('settings modal - empty state', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Open settings
    await page.click('button[title="Settings"]');
    await page.waitForSelector('text=Save Settings');
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('settings-modal-empty.png');
  });

  test('settings modal - with API keys configured', async ({ page }) => {
    await page.goto(getAppUrl());
    await setupMockConfig(page);
    await page.reload();
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Open settings
    await page.click('button[title="Settings"]');
    await page.waitForSelector('text=Save Settings');
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('settings-modal-with-keys.png');
  });

  test('settings modal - success message after save', async ({ page }) => {
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    await page.click('button[title="Settings"]');
    await page.waitForSelector('text=Save Settings');

    // Click save
    await page.click('text=Save Settings');
    await page.waitForSelector('text=Settings saved successfully!');

    await expect(page).toHaveScreenshot('settings-modal-saved.png');
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Phase Outputs
// ═════════════════════════════════════════════════════════

test.describe('Phase Output Layout', () => {
  async function fillAndSubmitBrief(page) {
    await setupMockConfig(page);
    await page.reload();
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    await page.fill('input[placeholder*="RSDB"]', 'Q4 Analysis');
    await page.fill('input[placeholder*="Senior leadership"]', 'Board');
    await page.fill('input[placeholder*="Get approval"]', 'Budget approval');
    await page.fill('textarea[placeholder*="Describe the situation"]', 'Q4 was excellent with 15% growth');

    await page.click('text=Generate Narrative Flow');
    await page.waitForSelector('text=Step 2: Provide Your Data', { timeout: 10000 });
  }

  test('phase 1 output - narrative flow and data input', async ({ page }) => {
    await page.goto(getAppUrl());
    await fillAndSubmitBrief(page);

    await expect(page).toHaveScreenshot('phase1-output.png', {
      fullPage: true,
    });
  });

  test('phase 2 output - slide content', async ({ page }) => {
    await page.goto(getAppUrl());
    await fillAndSubmitBrief(page);

    // Fill data and go to phase 2
    await page.fill('textarea[placeholder*="Paste your data"]', 'Revenue: $10M\nGrowth: 15%\nCustomers: 500');
    await page.click('text=Generate Slide Content');
    await page.waitForSelector('text=Phase 2: Slide Content', { timeout: 10000 });

    await expect(page).toHaveScreenshot('phase2-output.png', {
      fullPage: true,
    });
  });

  test('phase 3 output - visual direction', async ({ page }) => {
    await page.goto(getAppUrl());
    await fillAndSubmitBrief(page);

    await page.fill('textarea[placeholder*="Paste your data"]', 'Revenue: $10M');
    await page.click('text=Generate Slide Content');
    await page.waitForSelector('text=Phase 2: Slide Content', { timeout: 10000 });

    await page.click('text=Generate Visual Direction');
    await page.waitForSelector('text=Phase 3: Visual Direction', { timeout: 10000 });

    await expect(page).toHaveScreenshot('phase3-output.png', {
      fullPage: true,
    });
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Final Output (Code & Preview)
// ═════════════════════════════════════════════════════════

test.describe('Final Output Layout', () => {
  async function goToFinalPhase(page) {
    // Override mock to return HTML for phase 4
    await page.route('**/api/anthropic', async (route) => {
      const postData = route.request().postData();
      if (postData && postData.includes('HTML file')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [{ type: 'text', text: '<html><head><style>.slide{width:1280px;height:720px;background:white;position:absolute;display:none}.slide.active{display:block}</style></head><body><div class="slide active" style="background:linear-gradient(135deg,#1a3a70,#6bb6ff);display:flex;align-items:center;justify-content:center"><h1 style="color:white;font-size:48px">Test Presentation</h1></div><div class="slide"><div style="background:#0070c0;height:60px;display:flex;align-items:center;padding:0 40px"><h2 style="color:white;margin:0">Overview</h2></div></div></body></html>' }],
          }),
        });
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            content: [{ type: 'text', text: 'Mocked phase output content' }],
          }),
        });
      }
    });

    await setupMockConfig(page);
    await page.reload();
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    // Phase 1
    await page.fill('input[placeholder*="RSDB"]', 'Test');
    await page.fill('input[placeholder*="Senior leadership"]', 'Team');
    await page.fill('input[placeholder*="Get approval"]', 'Inform');
    await page.fill('textarea[placeholder*="Describe the situation"]', 'Context');
    await page.click('text=Generate Narrative Flow');
    await page.waitForSelector('text=Step 2: Provide Your Data', { timeout: 10000 });

    // Phase 2
    await page.fill('textarea[placeholder*="Paste your data"]', 'Data');
    await page.click('text=Generate Slide Content');
    await page.waitForSelector('text=Phase 2: Slide Content', { timeout: 10000 });

    // Phase 3
    await page.click('text=Generate Visual Direction');
    await page.waitForSelector('text=Phase 3: Visual Direction', { timeout: 10000 });

    // Phase 4
    await page.click('text=Generate Presentation Code');
    await page.waitForSelector('text=Phase 4: Generated HTML/CSS', { timeout: 10000 });
  }

  test('code view layout', async ({ page }) => {
    await page.goto(getAppUrl());
    await goToFinalPhase(page);

    await expect(page).toHaveScreenshot('phase4-code-view.png', {
      fullPage: true,
    });
  });

  test('preview view layout', async ({ page }) => {
    await page.goto(getAppUrl());
    await goToFinalPhase(page);

    // Switch to preview
    await page.click('text=Show Preview');
    await page.waitForSelector('text=Show Code');
    await page.waitForTimeout(500);

    await expect(page).toHaveScreenshot('phase4-preview-view.png', {
      fullPage: true,
    });
  });

  test('action buttons layout (Copy, Download, Preview toggle)', async ({ page }) => {
    await page.goto(getAppUrl());
    await goToFinalPhase(page);

    // Capture just the button row
    const buttonRow = page.locator('.flex.gap-2').first();
    await expect(buttonRow).toHaveScreenshot('phase4-action-buttons.png');
  });

  test('how-to-use instructions layout', async ({ page }) => {
    await page.goto(getAppUrl());
    await goToFinalPhase(page);

    const instructions = page.locator('.bg-blue-50.border-blue-200');
    await expect(instructions).toHaveScreenshot('how-to-use-instructions.png');
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Error States
// ═════════════════════════════════════════════════════════

test.describe('Error State Layout', () => {
  test('API error message display', async ({ page }) => {
    // Override to return an error
    await page.route('**/api/anthropic', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: { message: 'Invalid API key provided' } }),
      });
    });

    await page.goto(getAppUrl());
    await setupMockConfig(page);
    await page.reload();
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    await page.fill('input[placeholder*="RSDB"]', 'Test');
    await page.fill('input[placeholder*="Senior leadership"]', 'Team');
    await page.fill('input[placeholder*="Get approval"]', 'Inform');
    await page.fill('textarea[placeholder*="Describe the situation"]', 'Context');

    await page.click('text=Generate Narrative Flow');
    await page.waitForSelector('text=Error', { timeout: 10000 });

    // Capture the error banner
    const errorBanner = page.locator('.bg-red-50');
    await expect(errorBanner).toHaveScreenshot('error-banner.png');
  });
});

// ═════════════════════════════════════════════════════════
// LAYOUT TESTS - Responsive / Viewport
// ═════════════════════════════════════════════════════════

test.describe('Viewport Variations', () => {
  test('narrow viewport (1024px)', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    await expect(page).toHaveScreenshot('viewport-1024.png', {
      fullPage: true,
    });
  });

  test('wide viewport (1920px)', async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(getAppUrl());
    await page.waitForSelector('text=Presentation Generator');
    await page.waitForTimeout(1000);

    await expect(page).toHaveScreenshot('viewport-1920.png', {
      fullPage: true,
    });
  });
});
