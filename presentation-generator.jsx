import React, { useState } from 'react';
import { Loader2, FileText, Download, ChevronRight, CheckCircle2 } from 'lucide-react';

export default function PresentationGenerator() {
  const [phase, setPhase] = useState('input'); // input, phase1, phase2, phase3, phase4, done
  const [brief, setBrief] = useState({
    projectName: '',
    audience: '',
    objective: '',
    keyMessage: '',
    context: '',
    keyPoints: '',
    constraints: ''
  });
  const [dataInput, setDataInput] = useState('');
  const [phase1Output, setPhase1Output] = useState('');
  const [phase2Output, setPhase2Output] = useState('');
  const [phase3Output, setPhase3Output] = useState('');
  const [phase4Code, setPhase4Code] = useState('');
  const [htmlPreview, setHtmlPreview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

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

  async function callClaude(userMessage, systemPrompt = SYSTEM_PROMPT) {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 8000,
        system: systemPrompt,
        messages: [{ role: "user", content: userMessage }],
      })
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const data = await response.json();
    return data.content.find(block => block.type === "text")?.text || "";
  }

  async function runPhase1() {
    setLoading(true);
    setError('');
    try {
      // Format the structured brief into a clear prompt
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

      const output = await callClaude(`Here's my presentation brief:\n\n${formattedBrief}\n\nPlease provide Phase 1: the narrative flow and data checklist.`);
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
      
      const output = await callClaude(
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
      
      const output = await callClaude(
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

      const code = await callClaude(codePrompt, "You are a senior frontend developer. Generate clean, production-ready HTML/CSS/JS code with exact 1280×720px slides.");
      setPhase4Code(code);
      
      // Clean up code markers if present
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

  const PhaseIndicator = ({ num, label, active, complete }) => (
    <div className="flex items-center">
      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
        complete ? 'bg-green-500 text-white' :
        active ? 'bg-blue-500 text-white' :
        'bg-gray-200 text-gray-500'
      }`}>
        {complete ? <CheckCircle2 className="w-5 h-5" /> : num}
      </div>
      <span className={`ml-2 text-sm ${active ? 'font-semibold text-gray-900' : 'text-gray-500'}`}>
        {label}
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50 p-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Presentation Generator</h1>
          <p className="text-gray-600">Brief → Narrative → Content → Visuals → Code</p>
        </div>

        {/* Phase Progress */}
        <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between">
            <PhaseIndicator num="1" label="Brief" active={phase === 'input'} complete={phase !== 'input'} />
            <ChevronRight className="text-gray-300 w-5 h-5" />
            <PhaseIndicator num="2" label="Narrative" active={phase === 'phase1'} complete={['phase2', 'phase3', 'phase4', 'done'].includes(phase)} />
            <ChevronRight className="text-gray-300 w-5 h-5" />
            <PhaseIndicator num="3" label="Content" active={phase === 'phase2'} complete={['phase3', 'phase4', 'done'].includes(phase)} />
            <ChevronRight className="text-gray-300 w-5 h-5" />
            <PhaseIndicator num="4" label="Visuals" active={phase === 'phase3'} complete={['phase4', 'done'].includes(phase)} />
            <ChevronRight className="text-gray-300 w-5 h-5" />
            <PhaseIndicator num="5" label="Code" active={phase === 'phase4'} complete={phase === 'done'} />
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            <p className="font-semibold">Error</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Phase: Input Brief */}
        {phase === 'input' && (
          <div className="bg-white rounded-lg shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Step 1: Enter Your Brief</h2>
            
            <div className="space-y-4">
              {/* Project Name */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Project/Presentation Name *
                </label>
                <input
                  type="text"
                  value={brief.projectName || ''}
                  onChange={(e) => setBrief({ ...brief, projectName: e.target.value })}
                  placeholder="e.g., RSDB Project Risk Assessment"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Audience */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Audience *
                </label>
                <input
                  type="text"
                  value={brief.audience || ''}
                  onChange={(e) => setBrief({ ...brief, audience: e.target.value })}
                  placeholder="e.g., Senior leadership, Board members, Client executives"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Objective */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Main Objective *
                </label>
                <input
                  type="text"
                  value={brief.objective || ''}
                  onChange={(e) => setBrief({ ...brief, objective: e.target.value })}
                  placeholder="e.g., Get approval for long-term contract and expanded scope"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Key Message */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Key Message
                </label>
                <input
                  type="text"
                  value={brief.keyMessage || ''}
                  onChange={(e) => setBrief({ ...brief, keyMessage: e.target.value })}
                  placeholder="e.g., Project is successful but three structural risks need addressing"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Context/Background */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Context & Background *
                </label>
                <textarea
                  value={brief.context || ''}
                  onChange={(e) => setBrief({ ...brief, context: e.target.value })}
                  placeholder="Describe the situation, problem, or background that led to this presentation..."
                  className="w-full h-32 px-4 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Key Points (optional) */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Key Points to Cover (optional)
                </label>
                <textarea
                  value={brief.keyPoints || ''}
                  onChange={(e) => setBrief({ ...brief, keyPoints: e.target.value })}
                  placeholder="• Point 1&#10;• Point 2&#10;• Point 3"
                  className="w-full h-24 px-4 py-2 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Constraints */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Constraints or Special Requirements (optional)
                </label>
                <input
                  type="text"
                  value={brief.constraints || ''}
                  onChange={(e) => setBrief({ ...brief, constraints: e.target.value })}
                  placeholder="e.g., Must fit in 15 minutes, Avoid technical jargon, Include specific data"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <button
              onClick={runPhase1}
              disabled={!brief.projectName || !brief.audience || !brief.objective || !brief.context || loading}
              className="mt-6 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <FileText className="w-5 h-5 mr-2" />}
              {loading ? 'Analyzing brief...' : 'Generate Narrative Flow'}
            </button>
          </div>
        )}

        {/* Phase 1: Narrative Output */}
        {phase === 'phase1' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Phase 1: Narrative Flow & Data Checklist</h2>
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
                {phase1Output}
              </pre>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Step 2: Provide Your Data</h2>
              <textarea
                value={dataInput}
                onChange={(e) => setDataInput(e.target.value)}
                placeholder="Paste your data here (text, numbers, bullet points, anything you have)..."
                className="w-full h-48 p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <button
                onClick={runPhase2}
                disabled={!dataInput.trim() || loading}
                className="mt-4 w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <FileText className="w-5 h-5 mr-2" />}
                {loading ? 'Generating content...' : 'Generate Slide Content'}
              </button>
            </div>
          </div>
        )}

        {/* Phase 2: Content Output */}
        {phase === 'phase2' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Phase 2: Slide Content</h2>
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
                {phase2Output}
              </pre>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-6">
              <button
                onClick={runPhase3}
                disabled={loading}
                className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <FileText className="w-5 h-5 mr-2" />}
                {loading ? 'Generating visuals...' : 'Generate Visual Direction'}
              </button>
            </div>
          </div>
        )}

        {/* Phase 3: Visual Direction Output */}
        {phase === 'phase3' && (
          <div className="space-y-6">
            <div className="bg-white rounded-lg shadow-sm p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Phase 3: Visual Direction</h2>
              <pre className="whitespace-pre-wrap text-sm bg-gray-50 p-4 rounded-lg border border-gray-200 max-h-96 overflow-y-auto">
                {phase3Output}
              </pre>
            </div>
            <div className="bg-white rounded-lg shadow-sm p-6">
              <button
                onClick={runPhase4}
                disabled={loading}
                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-300 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center"
              >
                {loading ? <Loader2 className="w-5 h-5 animate-spin mr-2" /> : <Download className="w-5 h-5 mr-2" />}
                {loading ? 'Generating code...' : 'Generate Presentation Code'}
              </button>
            </div>
          </div>
        )}

        {/* Phase 4: HTML/CSS Output with Preview */}
        {phase === 'done' && (
          <div className="space-y-6">
            {/* Preview Toggle and Code */}
            <div className="bg-white rounded-lg shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Phase 4: Generated HTML/CSS</h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setShowPreview(!showPreview)}
                    className="bg-blue-500 hover:bg-blue-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center"
                  >
                    <FileText className="w-4 h-4 mr-1" />
                    {showPreview ? 'Show Code' : 'Show Preview'}
                  </button>
                  <button
                    onClick={copyCode}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg text-sm flex items-center"
                  >
                    Copy Code
                  </button>
                  <button
                    onClick={() => {
                      try {
                        // Ensure we have valid HTML content
                        if (!htmlPreview || htmlPreview.trim().length === 0) {
                          setError('No HTML content to download');
                          return;
                        }
                        
                        // Create blob with proper HTML content
                        const blob = new Blob([htmlPreview], { type: 'text/html;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        
                        // Create download link
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = 'presentation.html';
                        document.body.appendChild(a);
                        a.click();
                        
                        // Cleanup
                        document.body.removeChild(a);
                        URL.revokeObjectURL(url);
                      } catch (err) {
                        setError('Download failed: ' + err.message);
                      }
                    }}
                    className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-4 rounded-lg text-sm flex items-center"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Download HTML
                  </button>
                </div>
              </div>
              
              {showPreview ? (
                <div className="border border-gray-300 rounded-lg overflow-hidden bg-black" style={{ height: '600px' }}>
                  <iframe
                    srcDoc={htmlPreview}
                    style={{ width: '100%', height: '100%', border: 'none' }}
                    title="Presentation Preview"
                  />
                </div>
              ) : (
                <pre className="whitespace-pre-wrap text-xs bg-gray-900 text-green-400 p-4 rounded-lg max-h-96 overflow-y-auto font-mono">
                  {phase4Code}
                </pre>
              )}
              
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-gray-700">
                  <strong>How to use:</strong>
                </p>
                <ol className="text-sm text-gray-600 mt-2 space-y-1 list-decimal list-inside">
                  <li>Click "Download HTML" to save the file</li>
                  <li>Open the HTML file in any web browser</li>
                  <li>Use Previous/Next buttons or arrow keys to navigate slides</li>
                  <li>Press F11 for fullscreen presentation mode</li>
                </ol>
              </div>
            </div>

            <button
              onClick={() => {
                setBrief({
                  projectName: '',
                  audience: '',
                  objective: '',
                  keyMessage: '',
                  context: '',
                  keyPoints: '',
                  constraints: ''
                });
                setDataInput('');
                setPhase1Output('');
                setPhase2Output('');
                setPhase3Output('');
                setPhase4Code('');
                setHtmlPreview('');
                setShowPreview(false);
                setPhase('input');
              }}
              className="w-full bg-gray-500 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg"
            >
              Start New Presentation
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
