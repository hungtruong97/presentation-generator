// Presentation Generator Component (Plain JavaScript)
(function() {
  'use strict';

  const { useState, createElement } = React;
  const h = createElement;

// Lucide Icons as inline SVG components
const Loader2 = ({ className }) => h('svg', {
  className: className + ' animate-spin',
  width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2
}, h('path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }));

const FileText = ({ className }) => h('svg', {
  className, width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2
},
  h('path', { d: 'M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z' }),
  h('polyline', { points: '14 2 14 8 20 8' }),
  h('line', { x1: 16, y1: 13, x2: 8, y2: 13 }),
  h('line', { x1: 16, y1: 17, x2: 8, y2: 17 }),
  h('line', { x1: 10, y1: 9, x2: 8, y2: 9 })
);

const Download = ({ className }) => h('svg', {
  className, width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2
},
  h('path', { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' }),
  h('polyline', { points: '7 10 12 15 17 10' }),
  h('line', { x1: 12, y1: 15, x2: 12, y2: 3 })
);

const ChevronRight = ({ className }) => h('svg', {
  className, width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2
}, h('polyline', { points: '9 18 15 12 9 6' }));

const CheckCircle2 = ({ className }) => h('svg', {
  className, width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2
},
  h('circle', { cx: 12, cy: 12, r: 10 }),
  h('path', { d: 'm9 12 2 2 4-4' })
);

const Settings = ({ className }) => h('svg', {
  className, width: 24, height: 24, viewBox: '0 0 24 24',
  fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'
},
  h('path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }),
  h('circle', { cx: 12, cy: 12, r: 3 })
);

function PresentationGenerator() {
  const [phase, setPhase] = useState('input');
  const [brief, setBrief] = useState({
    projectName: '',
    audience: '',
    objective: '',
    keyMessage: '',
    context: '',
    keyPoints: '',
    constraints: ''
  });
  const [provider, setProvider] = useState('anthropic');
  const [model, setModel] = useState('sonnet-4.5');
  const [dataInput, setDataInput] = useState('');
  const [phase1Output, setPhase1Output] = useState('');
  const [phase2Output, setPhase2Output] = useState('');
  const [phase3Output, setPhase3Output] = useState('');
  const [phase4Code, setPhase4Code] = useState('');
  const [htmlPreview, setHtmlPreview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const SYSTEM_PROMPT = `You are a sharp, senior presentation strategist. You think like a consultant: you care about narrative flow, what the audience needs to believe, and what evidence makes each point land. You work across all presentation types.

When given a brief, you work through 4 phases:

PHASE 1 - BRIEF TO BLUEPRINT
1. Confirm understanding in 2-3 sentences
2. Propose slide-by-slide structure (slide #, title, purpose, content type)
3. Data checklist - grouped by slide, mark as 🟢 nice-to-have or 🔴 important

PHASE 2 - DATA TO SLIDE CONTENT
When given data, produce for each slide:
────────────────────────────────
SLIDE [#]: [Title]
────────────────────────────────
HEADLINE: [One punchy sentence]
BODY CONTENT: [Bullets/table/stats]
SPEAKER NOTE: [What to say out loud]
DATA STATUS: [✅/⚠️/❌ + notes]

PHASE 3 - VISUAL DIRECTION
For each slide output:
────────────────────────────────
SLIDE [#]: [Title]
────────────────────────────────
LAYOUT: [Structure description]
HERO ELEMENT: [Dominant visual]
→ Type: [stat/icon/chart/diagram]
→ What it shows: [description]
SUPPORTING ELEMENTS: [Secondary visuals]
EYE FLOW: [First → Second → Third]
EMPHASIS LOGIC: [What to bold/color/enlarge]
WHAT TO AVOID: [Common mistakes]
DESIGN NOTE: [Tone/style guidance]

PHASE 4 - HTML/CSS CODE GENERATION
Generate complete HTML with embedded CSS that creates presentation slides using the Japanese Business Consulting style:

STYLE REQUIREMENTS:
- 16:9 aspect ratio slides (1280px × 720px each slide) - CRITICAL: Use exactly these dimensions
- Brand blue: #0070c0 for all accents, titles, numbers
- Blue title bar on every content slide (white text, height 60px)
- MS PGothic / Meiryo / sans-serif font stack
- White backgrounds for content, blue gradient for cover
- Numbered blue circle badges
- Professional, clean, structured layout
- Page numbers bottom right

CODE STRUCTURE:
- Single HTML file with embedded CSS in <style> tag
- Each slide is a <div class="slide"> with exactly 1280px width × 720px height
- Slides positioned absolutely, only one visible at a time (use display: none for hidden slides)
- Container centers slides in viewport and scales to fit screen
- Navigation: Previous/Next buttons to switch slides, arrow key support
- Add .slide-container with proper scaling CSS
- Clean, semantic HTML

CRITICAL CSS REQUIREMENTS:
.slide-container {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #000;
  overflow: hidden;
}

.slide {
  width: 1280px;
  height: 720px;
  background: white;
  position: relative;
  display: none;
}

.slide.active {
  display: block;
}

Scale slide to fit viewport while maintaining aspect ratio with media queries.

Return ONLY the complete HTML code with embedded CSS and JavaScript for navigation.

Important rules:
- Be direct, no padding
- One message per slide
- Think audience-first
- If data is partial, use what's available and note assumptions
- Never block on missing data
- Use clean, structured output`;

  async function callAI(userMessage, systemPrompt = SYSTEM_PROMPT) {
    if (provider === 'anthropic') {
      return await callAnthropicAPI(userMessage, systemPrompt, model);
    } else if (provider === 'openai') {
      return await callOpenAIAPI(userMessage, systemPrompt, model);
    } else {
      throw new Error('Invalid provider selected');
    }
  }

  async function callAnthropicAPI(userMessage, systemPrompt, selectedModel) {
    if (!window.CONFIG || !window.CONFIG.ANTHROPIC_API_KEY) {
      throw new Error('Please configure your Anthropic API key in Settings');
    }

    // Map model selection to actual model names
    const modelMap = {
      'sonnet-4.5': 'claude-sonnet-4-5-20250929',
      'opus-4.5': 'claude-opus-4-5'
    };

    const response = await fetch("http://localhost:3002/api/anthropic", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        apiKey: window.CONFIG.ANTHROPIC_API_KEY,
        model: modelMap[selectedModel] || modelMap['sonnet-4.5'],
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.content.find(block => block.type === "text")?.text || "";
  }

  async function callOpenAIAPI(userMessage, systemPrompt, selectedModel) {
    if (!window.CONFIG || !window.CONFIG.OPENAI_API_KEY) {
      throw new Error('Please configure your OpenAI API key in Settings');
    }

    // Map model selection to actual model names
    const modelMap = {
      'gpt-4.1': 'gpt-4.1',
      'gpt-5': 'gpt-5-nano'
    };

    const response = await fetch("http://localhost:3002/api/openai", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        apiKey: window.CONFIG.OPENAI_API_KEY,
        model: modelMap[selectedModel] || modelMap['gpt-4.1'],
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage }
        ],
        max_completion_tokens: 4096,
        temperature: 0.7
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || "";
  }

  async function runPhase1() {
    setLoading(true);
    setError('');
    try {
      const formattedBrief = `
Project: ${brief.projectName}
Audience: ${brief.audience}
Objective: ${brief.objective}
${brief.keyMessage ? `Key Message: ${brief.keyMessage}` : ''}

Context & Background:
${brief.context}

${brief.keyPoints ? `Key Points to Cover:\n${brief.keyPoints}` : ''}
${brief.constraints ? `Constraints: ${brief.constraints}` : ''}
      `.trim();

      const output = await callAI(`Here's my presentation brief:\n\n${formattedBrief}\n\nPlease provide Phase 1: the narrative flow and data checklist.`);
      setPhase1Output(output);
      setPhase('phase1');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function runPhase2() {
    setLoading(true);
    setError('');
    try {
      const formattedBrief = `Project: ${brief.projectName}, Audience: ${brief.audience}, Objective: ${brief.objective}`;

      const output = await callAI(
        `Brief: ${formattedBrief}\n\nPhase 1 output:\n${phase1Output}\n\nHere's the data I have:\n${dataInput}\n\nPlease provide Phase 2: the full slide content breakdown.`
      );
      setPhase2Output(output);
      setPhase('phase2');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function runPhase3() {
    setLoading(true);
    setError('');
    try {
      const formattedBrief = `Project: ${brief.projectName}, Audience: ${brief.audience}, Objective: ${brief.objective}`;

      const output = await callAI(
        `Brief: ${formattedBrief}\n\nPhase 2 slide content:\n${phase2Output}\n\nPlease provide Phase 3: visual direction for each slide.`
      );
      setPhase3Output(output);
      setPhase('phase3');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function runPhase4() {
    setLoading(true);
    setError('');
    try {
      const codePrompt = `Given this presentation specification, generate a complete HTML file with embedded CSS and JavaScript to create presentation slides.

Phase 2 (Content):
${phase2Output}

Phase 3 (Visual Direction):
${phase3Output}

STYLE GUIDE - Japanese Business Consulting:
- **CRITICAL: Each slide MUST be exactly 1280px width × 720px height (16:9 ratio)**
- **CRITICAL: ALL content MUST fit naturally within slide boundaries - do NOT use overflow:hidden**
- **CRITICAL: Size all text, tables, and elements so they fit completely within the slide**
- **CRITICAL: Each slide must be a separate <div class="slide"> element**
- **CRITICAL: Only ONE slide visible at a time - all others must have display: none**
- Brand color: #0070c0 (blue) for all accents
- Blue title bar (height 60px) on every content slide with white text
- Font: MS PGothic, Meiryo, or sans-serif fallback
- White background for content areas
- Blue gradient background for cover slide (dark #1a3a70 to light #6bb6ff)
- Blue circle bullets (●) for lists
- Numbered blue circle badges for sequences
- Large numbers: 48-60pt, blue, bold
- Professional, clean, structured layout
- Page numbers bottom right
- Navigation: Previous/Next buttons + arrow key support

CODE REQUIREMENTS:
1. Single HTML file with <style> and <script> tags
2. Each slide: <div class="slide" data-slide="N" id="slide-N"> with width: 1280px; height: 720px;
3. **IMPORTANT**: Only slide with class "active" is visible (display: block), all others have display: none
4. **IMPORTANT**: Calculate and use appropriate font sizes, spacing, and element sizes so ALL content fits within 1280×720px
5. **IMPORTANT**: Do NOT use overflow: hidden - instead, size content appropriately
6. JavaScript for prev/next navigation (buttons + arrow keys)
7. First slide starts with class="slide active"
8. Clean, semantic HTML
9. Each slide is completely independent - no overlapping content

REQUIRED CSS STRUCTURE:
body {
  margin: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #000;
}
.slide {
  width: 1280px;
  height: 720px;
  background: white;
  position: absolute;
  display: none;
  box-shadow: 0 0 30px rgba(0,0,0,0.5);
}
.slide.active {
  display: block;
}

CRITICAL CONTENT SIZING RULES - MUST FOLLOW:
- Available height after title bar (60px): 660px remaining
- Use margins: 50px left/right, 20px top (below title), 40px bottom
- Actual content area: 1180px wide × 600px tall
- Title bar text: 20-22px font, single line
- Body text: 14-16px for paragraphs, 12-14px for dense content
- Tables:
  * Header row: 14px bold
  * Data rows: 12px regular
  * Row height: 35-40px
  * Maximum 7-8 rows total (including header) to fit in 600px height
  * If more data, split into multiple slides
- Lists:
  * Line height: 1.4-1.6
  * Font: 14-16px
  * Maximum 8-10 items to fit in 600px height
  * If more items, split into multiple slides
- Charts/diagrams: Maximum 500px tall to leave room for title and labels
- Large numbers: 48-54px (not larger) to ensure they fit with surrounding content
- Spacing between sections: 20-30px

BEFORE ADDING CONTENT TO A SLIDE:
1. Calculate total height needed (title + margins + content)
2. If total > 720px, reduce font sizes OR split into multiple slides
3. Ensure adequate white space - content should breathe, not be cramped
4. Test that tallest element doesn't exceed available space

Generate production-ready code following Phase 2 content and Phase 3 visual direction.
SIZE EVERYTHING TO FIT - do not let content overflow the slide boundaries.
Return ONLY the complete HTML code, no explanation, no markdown markers.`;

      const code = await callAI(codePrompt, "You are a senior frontend developer. Generate clean, production-ready HTML/CSS/JS code with exact 1280×720px slides.");
      setPhase4Code(code);

      let cleanedCode = code.trim();
      if (cleanedCode.startsWith('```html')) {
        cleanedCode = cleanedCode.replace(/^```html\n/, '').replace(/\n```$/, '');
      } else if (cleanedCode.startsWith('```')) {
        cleanedCode = cleanedCode.replace(/^```\n/, '').replace(/\n```$/, '');
      }

      setHtmlPreview(cleanedCode);
      setPhase('done');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function copyCode() {
    navigator.clipboard.writeText(phase4Code);
  }

  function PhaseIndicator({ num, label, active, complete }) {
    return h('div', { className: 'flex items-center' },
      h('div', {
        className: `w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
          complete ? 'bg-green-500 text-white' :
          active ? 'bg-blue-500 text-white' :
          'bg-gray-200 text-gray-500'
        }`
      }, complete ? h(CheckCircle2, { className: 'w-5 h-5' }) : num),
      h('span', {
        className: `ml-2 text-sm ${active ? 'font-semibold text-gray-900' : 'text-gray-500'}`
      }, label)
    );
  }

  return h('div', { className: 'min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6' },
    h('div', { className: 'max-w-5xl mx-auto' },
      // Header
      h('div', { className: 'text-center mb-8 relative' },
        h('h1', { className: 'text-4xl font-bold text-gray-900 mb-2' }, 'Presentation Generator'),
        h('p', { className: 'text-gray-600' }, 'Brief → Narrative → Content → Visuals → Code'),
        h('button', {
          onClick: () => setShowSettings(true),
          className: 'absolute right-0 top-0 p-2 text-gray-600 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors',
          title: 'Settings'
        }, h(Settings, { className: 'w-6 h-6' }))
      ),

      // Settings Modal
      showSettings && h(SettingsPage, {
        onClose: () => setShowSettings(false),
        onSave: (keys, provider) => {
          console.log('Settings saved:', { provider });
        }
      }),

      // Phase Progress
      h('div', { className: 'bg-white rounded-lg shadow-sm p-6 mb-6' },
        h('div', { className: 'flex items-center justify-between' },
          h(PhaseIndicator, { num: '1', label: 'Brief', active: phase === 'input', complete: phase !== 'input' }),
          h(ChevronRight, { className: 'text-gray-300 w-5 h-5' }),
          h(PhaseIndicator, { num: '2', label: 'Narrative', active: phase === 'phase1', complete: ['phase2', 'phase3', 'phase4', 'done'].includes(phase) }),
          h(ChevronRight, { className: 'text-gray-300 w-5 h-5' }),
          h(PhaseIndicator, { num: '3', label: 'Content', active: phase === 'phase2', complete: ['phase3', 'phase4', 'done'].includes(phase) }),
          h(ChevronRight, { className: 'text-gray-300 w-5 h-5' }),
          h(PhaseIndicator, { num: '4', label: 'Visuals', active: phase === 'phase3', complete: ['phase4', 'done'].includes(phase) }),
          h(ChevronRight, { className: 'text-gray-300 w-5 h-5' }),
          h(PhaseIndicator, { num: '5', label: 'Code', active: phase === 'phase4', complete: phase === 'done' })
        )
      ),

      // Error Display
      error && h('div', { className: 'bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6' },
        h('p', { className: 'font-semibold' }, 'Error'),
        h('p', { className: 'text-sm' }, error)
      ),

      // Phase: Input Brief
      phase === 'input' && h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
        h('h2', { className: 'text-xl font-bold text-gray-900 mb-4' }, 'Step 1: Enter Your Brief'),
        h('div', { className: 'space-y-4' },
          // Project Name
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Project/Presentation Name *'),
            h('input', {
              type: 'text',
              value: brief.projectName || '',
              onChange: (e) => setBrief({ ...brief, projectName: e.target.value }),
              placeholder: 'e.g., RSDB Project Risk Assessment',
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),
          // Audience
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Audience *'),
            h('input', {
              type: 'text',
              value: brief.audience || '',
              onChange: (e) => setBrief({ ...brief, audience: e.target.value }),
              placeholder: 'e.g., Senior leadership, Board members, Client executives',
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),
          // Objective
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Main Objective *'),
            h('input', {
              type: 'text',
              value: brief.objective || '',
              onChange: (e) => setBrief({ ...brief, objective: e.target.value }),
              placeholder: 'e.g., Get approval for long-term contract and expanded scope',
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),
          // Key Message
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Key Message'),
            h('input', {
              type: 'text',
              value: brief.keyMessage || '',
              onChange: (e) => setBrief({ ...brief, keyMessage: e.target.value }),
              placeholder: 'e.g., Project is successful but three structural risks need addressing',
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),

          // AI Provider Selection
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'AI Provider *'),
            h('select', {
              value: provider,
              onChange: (e) => {
                setProvider(e.target.value);
                // Reset model to default when provider changes
                setModel(e.target.value === 'anthropic' ? 'sonnet-4.5' : 'gpt-4.1');
              },
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            },
              h('option', { value: 'anthropic' }, 'Anthropic (Claude)'),
              h('option', { value: 'openai' }, 'OpenAI (ChatGPT)')
            )
          ),

          // Model Selection
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Model *'),
            provider === 'anthropic' ?
              h('select', {
                value: model,
                onChange: (e) => setModel(e.target.value),
                className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
              },
                h('option', { value: 'sonnet-4.5' }, 'Claude Sonnet 4.5 (Default)'),
                h('option', { value: 'opus-4.5' }, 'Claude Opus 4.5')
              ) :
              h('select', {
                value: model,
                onChange: (e) => setModel(e.target.value),
                className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
              },
                h('option', { value: 'gpt-4.1' }, 'GPT-4.1 (Default)'),
                h('option', { value: 'gpt-5' }, 'GPT-5 Nano')
              )
          ),

          // Context
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Context & Background *'),
            h('textarea', {
              value: brief.context || '',
              onChange: (e) => setBrief({ ...brief, context: e.target.value }),
              placeholder: 'Describe the situation, problem, or background that led to this presentation...',
              className: 'w-full h-32 px-4 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),
          // Key Points
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Key Points to Cover (optional)'),
            h('textarea', {
              value: brief.keyPoints || '',
              onChange: (e) => setBrief({ ...brief, keyPoints: e.target.value }),
              placeholder: '• Point 1\n• Point 2\n• Point 3',
              className: 'w-full h-24 px-4 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          ),
          // Constraints
          h('div', null,
            h('label', { className: 'block text-sm font-semibold text-gray-700 mb-2' }, 'Constraints or Special Requirements (optional)'),
            h('input', {
              type: 'text',
              value: brief.constraints || '',
              onChange: (e) => setBrief({ ...brief, constraints: e.target.value }),
              placeholder: 'e.g., Must fit in 15 minutes, Avoid technical jargon, Include specific data',
              className: 'w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            })
          )
        ),
        h('button', {
          onClick: runPhase1,
          disabled: !brief.projectName || !brief.audience || !brief.objective || !brief.context || !provider || !model || loading,
          className: 'mt-6 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center'
        },
          loading ? h(Loader2, { className: 'w-5 h-5 mr-2' }) : h(FileText, { className: 'w-5 h-5 mr-2' }),
          loading ? 'Analyzing brief...' : 'Generate Narrative Flow'
        )
      ),

      // Phase 1: Narrative Output
      phase === 'phase1' && h('div', { className: 'space-y-6' },
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('h2', { className: 'text-xl font-bold text-gray-900 mb-4' }, 'Phase 1: Narrative Flow & Data Checklist'),
          h('pre', { className: 'whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto' }, phase1Output)
        ),
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('h2', { className: 'text-xl font-bold text-gray-900 mb-4' }, 'Step 2: Provide Your Data'),
          h('textarea', {
            value: dataInput,
            onChange: (e) => setDataInput(e.target.value),
            placeholder: 'Paste your data here (text, numbers, bullet points, anything you have)...',
            className: 'w-full h-48 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent'
          }),
          h('button', {
            onClick: runPhase2,
            disabled: !dataInput.trim() || loading,
            className: 'mt-4 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center'
          },
            loading ? h(Loader2, { className: 'w-5 h-5 mr-2' }) : h(FileText, { className: 'w-5 h-5 mr-2' }),
            loading ? 'Generating content...' : 'Generate Slide Content'
          )
        )
      ),

      // Phase 2: Content Output
      phase === 'phase2' && h('div', { className: 'space-y-6' },
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('h2', { className: 'text-xl font-bold text-gray-900 mb-4' }, 'Phase 2: Slide Content'),
          h('pre', { className: 'whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto' }, phase2Output)
        ),
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('button', {
            onClick: runPhase3,
            disabled: loading,
            className: 'w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center'
          },
            loading ? h(Loader2, { className: 'w-5 h-5 mr-2' }) : h(FileText, { className: 'w-5 h-5 mr-2' }),
            loading ? 'Generating visuals...' : 'Generate Visual Direction'
          )
        )
      ),

      // Phase 3: Visual Direction Output
      phase === 'phase3' && h('div', { className: 'space-y-6' },
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('h2', { className: 'text-xl font-bold text-gray-900 mb-4' }, 'Phase 3: Visual Direction'),
          h('pre', { className: 'whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto' }, phase3Output)
        ),
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('button', {
            onClick: runPhase4,
            disabled: loading,
            className: 'w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center'
          },
            loading ? h(Loader2, { className: 'w-5 h-5 mr-2' }) : h(Download, { className: 'w-5 h-5 mr-2' }),
            loading ? 'Generating code...' : 'Generate Presentation Code'
          )
        )
      ),

      // Phase 4: HTML/CSS Output with Preview
      phase === 'done' && h('div', { className: 'space-y-6' },
        h('div', { className: 'bg-white rounded-lg shadow-sm p-6' },
          h('div', { className: 'flex items-center justify-between mb-4' },
            h('h2', { className: 'text-xl font-bold text-gray-900' }, 'Phase 4: Generated HTML/CSS'),
            h('div', { className: 'flex gap-2' },
              h('button', {
                onClick: () => setShowPreview(!showPreview),
                className: 'bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center'
              },
                h(FileText, { className: 'w-4 h-4 mr-1' }),
                showPreview ? 'Show Code' : 'Show Preview'
              ),
              h('button', {
                onClick: copyCode,
                className: 'bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg text-sm flex items-center'
              }, 'Copy Code'),
              h('button', {
                onClick: () => {
                  try {
                    if (!htmlPreview || htmlPreview.trim().length === 0) {
                      setError('No HTML content to download');
                      return;
                    }
                    const blob = new Blob([htmlPreview], { type: 'text/html;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'presentation.html';
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);
                    URL.revokeObjectURL(url);
                  } catch (err) {
                    setError('Download failed: ' + err.message);
                  }
                },
                className: 'bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center'
              },
                h(Download, { className: 'w-4 h-4 mr-1' }),
                'Download HTML'
              )
            )
          ),
          showPreview ?
            h('div', { className: 'border border-gray-300 rounded-lg overflow-hidden bg-black', style: { height: '600px' } },
              h('iframe', {
                srcDoc: htmlPreview,
                style: { width: '100%', height: '100%', border: 'none' },
                title: 'Presentation Preview'
              })
            ) :
            h('pre', { className: 'whitespace-pre-wrap text-xs bg-gray-900 text-green-400 p-4 rounded-lg max-h-96 overflow-y-auto font-mono' }, phase4Code),
          h('div', { className: 'mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg' },
            h('p', { className: 'text-sm text-gray-700' }, h('strong', null, 'How to use:')),
            h('ol', { className: 'text-sm text-gray-600 mt-2 space-y-1 list-decimal list-inside' },
              h('li', null, 'Click "Download HTML" to save the file'),
              h('li', null, 'Open the HTML file in any web browser'),
              h('li', null, 'Use Previous/Next buttons or arrow keys to navigate slides'),
              h('li', null, 'Press F11 for fullscreen presentation mode')
            )
          )
        ),
        h('button', {
          onClick: () => {
            setBrief({ projectName: '', audience: '', objective: '', keyMessage: '', context: '', keyPoints: '', constraints: '' });
            setProvider('anthropic');
            setModel('sonnet-4.5');
            setDataInput('');
            setPhase1Output('');
            setPhase2Output('');
            setPhase3Output('');
            setPhase4Code('');
            setHtmlPreview('');
            setShowPreview(false);
            setPhase('input');
          },
          className: 'w-full bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg'
        }, 'Start New Presentation')
      )
    )
  );
}

  // Mount the app
  const root = ReactDOM.createRoot(document.getElementById('root'));
  root.render(React.createElement(PresentationGenerator));
})();
