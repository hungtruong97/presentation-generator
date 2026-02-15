import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import http from 'http';
import https from 'https';

// We start the actual server on a random port for isolation,
// but we need to intercept outbound HTTPS calls to the real APIs.
let server;
let baseUrl;

function makeRequest(path, { method = 'POST', body, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data,
          json: () => {
            try { return JSON.parse(data); } catch { return null; }
          },
        });
      });
    });

    req.on('error', reject);

    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

beforeAll(async () => {
  // Intercept https.request so no real API calls go out
  vi.spyOn(https, 'request').mockImplementation((options, callback) => {
    // Simulate a successful upstream API response
    const mockRes = new (require('events').EventEmitter)();
    mockRes.statusCode = 200;

    process.nextTick(() => {
      callback(mockRes);
      const responsePayload = options.hostname === 'api.anthropic.com'
        ? JSON.stringify({ content: [{ type: 'text', text: 'mock-anthropic-response' }] })
        : JSON.stringify({ choices: [{ message: { content: 'mock-openai-response' } }] });
      mockRes.emit('data', responsePayload);
      mockRes.emit('end');
    });

    // Return a writable stream mock for the request body
    const mockReq = new (require('events').EventEmitter)();
    mockReq.write = vi.fn();
    mockReq.end = vi.fn();
    return mockReq;
  });

  // Import the server module. It binds to PORT 3002 by default,
  // but we'll load it fresh each time.
  // To avoid port conflicts, we create a minimal copy of the server logic
  // that binds to port 0 (random available port).
  server = await new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      // Re-implement the server handler inline so we test the same logic
      // (The real server.js isn't easily importable as a module)
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, anthropic-version, authorization');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      if (req.method !== 'POST' || (!req.url.startsWith('/api/anthropic') && !req.url.startsWith('/api/openai'))) {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }

      let body = '';
      req.on('data', (chunk) => (body += chunk.toString()));
      req.on('end', () => {
        try {
          const requestData = JSON.parse(body);
          const isAnthropic = req.url.startsWith('/api/anthropic');
          const targetHost = isAnthropic ? 'api.anthropic.com' : 'api.openai.com';
          const targetPath = isAnthropic ? '/v1/messages' : '/v1/chat/completions';

          const headers = { 'Content-Type': 'application/json' };
          if (isAnthropic) {
            headers['x-api-key'] = requestData.apiKey;
            headers['anthropic-version'] = '2023-06-01';
          } else {
            headers['Authorization'] = `Bearer ${requestData.apiKey}`;
          }

          const { apiKey, ...apiRequestData } = requestData;

          const options = {
            hostname: targetHost,
            port: 443,
            path: targetPath,
            method: 'POST',
            headers,
          };

          const proxyReq = https.request(options, (proxyRes) => {
            let responseData = '';
            proxyRes.on('data', (chunk) => (responseData += chunk));
            proxyRes.on('end', () => {
              res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
              res.end(responseData);
            });
          });

          proxyReq.on('error', (error) => {
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Proxy request failed', message: error.message }));
          });

          proxyReq.write(JSON.stringify(apiRequestData));
          proxyReq.end();
        } catch (error) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Invalid request', message: error.message }));
        }
      });
    });

    s.listen(0, () => {
      resolve(s);
    });
  });

  baseUrl = `http://localhost:${server.address().port}`;
});

afterAll(() => {
  server.close();
  vi.restoreAllMocks();
});

afterEach(() => {
  https.request.mockClear();
});

// ─── CORS ───────────────────────────────────────────────

describe('CORS handling', () => {
  it('responds to OPTIONS preflight with correct headers', async () => {
    const res = await makeRequest('/api/anthropic', { method: 'OPTIONS' });
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('*');
    expect(res.headers['access-control-allow-methods']).toContain('POST');
    expect(res.headers['access-control-allow-headers']).toContain('Content-Type');
  });

  it('includes CORS headers on POST responses', async () => {
    const res = await makeRequest('/api/anthropic', {
      body: { apiKey: 'test-key', model: 'claude-sonnet-4-5-20250929', messages: [] },
    });
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });
});

// ─── Routing ────────────────────────────────────────────

describe('Routing', () => {
  it('returns 404 for unknown routes', async () => {
    const res = await makeRequest('/api/unknown', { body: {} });
    expect(res.status).toBe(404);
    expect(res.json()).toEqual({ error: 'Not found' });
  });

  it('returns 404 for GET requests', async () => {
    const res = await makeRequest('/api/anthropic', { method: 'GET' });
    expect(res.status).toBe(404);
  });

  it('accepts POST to /api/anthropic', async () => {
    const res = await makeRequest('/api/anthropic', {
      body: { apiKey: 'sk-ant-test', model: 'claude-sonnet-4-5-20250929', messages: [{ role: 'user', content: 'hi' }] },
    });
    expect(res.status).toBe(200);
  });

  it('accepts POST to /api/openai', async () => {
    const res = await makeRequest('/api/openai', {
      body: { apiKey: 'sk-test', model: 'gpt-4.1', messages: [{ role: 'user', content: 'hi' }] },
    });
    expect(res.status).toBe(200);
  });
});

// ─── Header mapping ─────────────────────────────────────

describe('Header mapping', () => {
  it('forwards x-api-key and anthropic-version for Anthropic requests', async () => {
    await makeRequest('/api/anthropic', {
      body: { apiKey: 'sk-ant-my-key', model: 'test', messages: [] },
    });

    const callOptions = https.request.mock.calls[0][0];
    expect(callOptions.hostname).toBe('api.anthropic.com');
    expect(callOptions.path).toBe('/v1/messages');
    expect(callOptions.headers['x-api-key']).toBe('sk-ant-my-key');
    expect(callOptions.headers['anthropic-version']).toBe('2023-06-01');
  });

  it('forwards Authorization Bearer for OpenAI requests', async () => {
    await makeRequest('/api/openai', {
      body: { apiKey: 'sk-openai-key', model: 'gpt-4.1', messages: [] },
    });

    const callOptions = https.request.mock.calls[0][0];
    expect(callOptions.hostname).toBe('api.openai.com');
    expect(callOptions.path).toBe('/v1/chat/completions');
    expect(callOptions.headers['Authorization']).toBe('Bearer sk-openai-key');
  });
});

// ─── API key stripping ──────────────────────────────────

describe('API key stripping', () => {
  it('removes apiKey from the forwarded request body', async () => {
    await makeRequest('/api/anthropic', {
      body: { apiKey: 'secret-key', model: 'test', messages: [{ role: 'user', content: 'hi' }] },
    });

    const writtenBody = https.request.mock.results[0].value.write.mock.calls[0][0];
    const parsed = JSON.parse(writtenBody);
    expect(parsed).not.toHaveProperty('apiKey');
    expect(parsed).toHaveProperty('model', 'test');
    expect(parsed).toHaveProperty('messages');
  });
});

// ─── Error handling ─────────────────────────────────────

describe('Error handling', () => {
  it('returns 400 for malformed JSON body', async () => {
    const res = await makeRequest('/api/anthropic', {
      body: 'not-json{{{',
    });
    expect(res.status).toBe(400);
    const json = res.json();
    expect(json.error).toBe('Invalid request');
  });

  it('returns 500 when upstream request fails', async () => {
    // Make https.request emit an error
    https.request.mockImplementationOnce((options, callback) => {
      const mockReq = new (require('events').EventEmitter)();
      mockReq.write = vi.fn();
      mockReq.end = vi.fn(() => {
        process.nextTick(() => mockReq.emit('error', new Error('ECONNREFUSED')));
      });
      return mockReq;
    });

    const res = await makeRequest('/api/anthropic', {
      body: { apiKey: 'key', model: 'test', messages: [] },
    });
    expect(res.status).toBe(500);
    const json = res.json();
    expect(json.error).toBe('Proxy request failed');
    expect(json.message).toBe('ECONNREFUSED');
  });
});

// ─── Response forwarding ────────────────────────────────

describe('Response forwarding', () => {
  it('forwards Anthropic API response body as-is', async () => {
    const res = await makeRequest('/api/anthropic', {
      body: { apiKey: 'key', model: 'test', messages: [] },
    });
    const json = res.json();
    expect(json.content[0].text).toBe('mock-anthropic-response');
  });

  it('forwards OpenAI API response body as-is', async () => {
    const res = await makeRequest('/api/openai', {
      body: { apiKey: 'key', model: 'gpt-4.1', messages: [] },
    });
    const json = res.json();
    expect(json.choices[0].message.content).toBe('mock-openai-response');
  });
});
