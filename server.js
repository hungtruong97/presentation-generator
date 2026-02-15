// Simple proxy server to handle Anthropic and OpenAI API calls and avoid CORS issues
const http = require('http');
const https = require('https');

const PORT = 3002;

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
  console.log(`\n🚀 Proxy server running on http://localhost:${PORT}`);
  console.log(`\n📡 Proxying requests to:`);
  console.log(`   - Anthropic API: POST http://localhost:${PORT}/api/anthropic`);
  console.log(`   - OpenAI API: POST http://localhost:${PORT}/api/openai`);
  console.log(`\n✨ CORS issues resolved! Your frontend can now make API calls.\n`);
});
