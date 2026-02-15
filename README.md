# Presentation Generator

AI-powered presentation generator that creates business presentations through a 4-phase process.

## Features

- **Dual AI Provider Support**: Works with both Anthropic (Claude) and OpenAI (ChatGPT)
- **4-Phase Generation**: Brief → Narrative → Content → Visuals → Code
- **Model Selection**: Choose between different AI models
- **Test Connection**: Verify API keys before generating presentations
- **Local Storage**: API keys stored securely in browser localStorage

## Setup Instructions

### Prerequisites

- **Docker Desktop** (for the proxy server)
- **Python 3** (for the frontend server)
- **API keys** from Anthropic and/or OpenAI

### Step 1: Start the Proxy Server with Docker

The proxy server handles CORS issues and securely forwards API requests.

```bash
cd C:\Users\hungt\Downloads\presentation-generator
docker-compose up -d
```

This will:
- Build the Docker image with Node.js
- Start the proxy server in a container
- Run in the background (detached mode)

**Verify it's running:**

```bash
# Check container status
docker-compose ps

# View logs
docker-compose logs -f proxy
```

You should see in the logs:
```
🚀 Proxy server running on http://localhost:3001
📡 Proxying requests to:
   - Anthropic API: POST http://localhost:3001/api/anthropic
   - OpenAI API: POST http://localhost:3001/api/openai
✨ CORS issues resolved!
```

**To stop the proxy server:**
```bash
docker-compose down
```

### Step 2: Start the Frontend Server

In a **new terminal window**:

```bash
cd C:\Users\hungt\Downloads\presentation-generator
python -m http.server 8000
```

### Step 3: Open the Application

Open your browser and navigate to:
```
http://localhost:8000
```

### Step 4: Configure API Keys

1. Click the **Settings** gear icon (top right)
2. Enter your Anthropic and/or OpenAI API keys
3. Click **Test** to verify each API key works
4. Click **Save Settings**

## Usage

1. **Fill in the brief** with your presentation requirements
2. **Select AI Provider and Model**
3. **Generate Narrative Flow** (Phase 1)
4. **Review and provide data** (Phase 2)
5. **Generate slide content** (Phase 2)
6. **Review visual direction** (Phase 3)
7. **Generate final presentation code** (Phase 4)
8. **Download** your presentation as HTML

## Architecture

### Frontend
- React 18 (plain JavaScript, no JSX)
- Tailwind CSS
- localStorage for API key persistence

### Backend Proxy
- Node.js HTTP server
- Proxies requests to Anthropic and OpenAI APIs
- Handles CORS headers
- Runs on port 3001

### Files
- `index.html` - Entry point
- `Settings.js` - Settings modal component
- `PresentationGenerator.js` - Main application component
- `server.js` - Proxy server
- `styles.css` - Custom styles
- `config.js` - (Deprecated, now uses localStorage)

## API Models

### Anthropic (Claude)
- Claude Sonnet 4.5 (Default) - `claude-sonnet-4-5-20250929`
- Claude Opus 4.5 - `claude-opus-4-5`

### OpenAI (ChatGPT)
- GPT-4.1 (Default) - `gpt-4.1`
- GPT-5 Nano - `gpt-5-nano`

## Troubleshooting

### CORS Errors
- Make sure the proxy server (`node server.js`) is running on port 3001
- Check that both the proxy and frontend servers are running

### API Connection Failed
- Verify your API keys in Settings
- Click **Test** to check the connection
- Check the proxy server terminal for error messages

### Port Already in Use
- Proxy: Change `PORT` in `server.js` and update fetch URLs in code
- Frontend: Use a different port: `python -m http.server 8001`

## Security Notice

⚠️ **For Development Only**

This setup is for local development. For production:
- Implement proper backend authentication
- Use environment variables for API keys
- Add rate limiting and usage monitoring
- Consider using OAuth or API key rotation

## TODO

See `TODO.md` for the full backlog of features and improvements.
