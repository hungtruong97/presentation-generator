// Simple proxy server to handle Anthropic and OpenAI API calls and avoid CORS issues
// Also serves static files so the app can be accessed at http://localhost:3002/
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3002;

const MIME_TYPES = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  // Enable CORS for all origins
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key, anthropic-version, authorization');

  // Handle preflight OPTIONS request
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  // Serve static files for GET requests
  if (req.method === 'GET') {
    let filePath = req.url === '/' ? '/index.html' : req.url;
    // Remove query string
    filePath = filePath.split('?')[0];
    const fullPath = path.join(__dirname, filePath);

    // Prevent directory traversal
    if (!fullPath.startsWith(__dirname)) {
      res.writeHead(403);
      res.end('Forbidden');
      return;
    }

    const ext = path.extname(fullPath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(fullPath, (err, data) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': contentType });
      res.end(data);
    });
    return;
  }

  // Only allow POST requests to /api/anthropic or /api/openai
  if (req.method !== 'POST' || (!req.url.startsWith('/api/anthropic') && !req.url.startsWith('/api/openai'))) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  let body = '';
  req.on('data', chunk => {
    body += chunk.toString();
  });

  req.on('end', () => {
    try {
      const requestData = JSON.parse(body);

      // Determine which API to call
      const isAnthropic = req.url.startsWith('/api/anthropic');
      const targetHost = isAnthropic ? 'api.anthropic.com' : 'api.openai.com';
      const targetPath = isAnthropic ? '/v1/messages' : '/v1/chat/completions';

      // Prepare headers for the API request
      const headers = {
        'Content-Type': 'application/json',
      };

      if (isAnthropic) {
        headers['x-api-key'] = requestData.apiKey;
        headers['anthropic-version'] = '2023-06-01';
      } else {
        headers['Authorization'] = `Bearer ${requestData.apiKey}`;
      }

      // Remove apiKey from request data before forwarding
      const { apiKey, ...apiRequestData } = requestData;

      const options = {
        hostname: targetHost,
        port: 443,
        path: targetPath,
        method: 'POST',
        headers: headers
      };

      const proxyReq = https.request(options, (proxyRes) => {
        let responseData = '';

        proxyRes.on('data', (chunk) => {
          responseData += chunk;
        });

        proxyRes.on('end', () => {
          res.writeHead(proxyRes.statusCode, { 'Content-Type': 'application/json' });
          res.end(responseData);
        });
      });

      proxyReq.on('error', (error) => {
        console.error('Proxy request error:', error);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Proxy request failed', message: error.message }));
      });

      proxyReq.write(JSON.stringify(apiRequestData));
      proxyReq.end();

    } catch (error) {
      console.error('Request processing error:', error);
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Invalid request', message: error.message }));
    }
  });
});

server.listen(PORT, () => {
  console.log(`\n🚀 Server running on http://localhost:${PORT}`);
  console.log(`\n📂 Open the app: http://localhost:${PORT}/`);
  console.log(`\n📡 Proxying requests to:`);
  console.log(`   - Anthropic API: POST http://localhost:${PORT}/api/anthropic`);
  console.log(`   - OpenAI API: POST http://localhost:${PORT}/api/openai`);
  console.log(`\n📝 Prompts can be edited in the prompts/ folder\n`);
});
