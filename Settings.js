// Settings Component
(function() {
  'use strict';

  const { useState, useEffect, createElement } = React;
  const h = createElement;

  // Icons
  const SettingsIcon = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'
  },
    h('path', { d: 'M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z' }),
    h('circle', { cx: 12, cy: 12, r: 3 })
  );

  const Key = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2
  },
    h('circle', { cx: 7.5, cy: 15.5, r: 5.5 }),
    h('path', { d: 'm21 2-9.6 9.6' }),
    h('path', { d: 'm15.5 7.5 3 3L22 7l-3-3' })
  );

  const Eye = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2
  },
    h('path', { d: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z' }),
    h('circle', { cx: 12, cy: 12, r: 3 })
  );

  const EyeOff = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2
  },
    h('path', { d: 'M9.88 9.88a3 3 0 1 0 4.24 4.24' }),
    h('path', { d: 'M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68' }),
    h('path', { d: 'M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61' }),
    h('line', { x1: 2, y1: 2, x2: 22, y2: 22 })
  );

  const Check = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2
  }, h('polyline', { points: '20 6 9 17 4 12' }));

  const X = ({ className }) => h('svg', {
    className, width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2
  },
    h('line', { x1: 18, y1: 6, x2: 6, y2: 18 }),
    h('line', { x1: 6, y1: 6, x2: 18, y2: 18 })
  );

  const Loader2 = ({ className }) => h('svg', {
    className: className + ' animate-spin',
    width: 24, height: 24, viewBox: '0 0 24 24',
    fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round'
  }, h('path', { d: 'M21 12a9 9 0 1 1-6.219-8.56' }));

  function SettingsPage({ onClose, onSave }) {
    const [apiKeys, setApiKeys] = useState({
      anthropic: '',
      openai: ''
    });
    const [showKeys, setShowKeys] = useState({
      anthropic: false,
      openai: false
    });
    const [saved, setSaved] = useState(false);
    const [defaultProvider, setDefaultProvider] = useState('anthropic');
    const [testing, setTesting] = useState({
      anthropic: false,
      openai: false
    });
    const [testResult, setTestResult] = useState({
      anthropic: null,
      openai: null
    });

    useEffect(() => {
      // Load saved API keys from localStorage
      const savedKeys = localStorage.getItem('apiKeys');
      const savedProvider = localStorage.getItem('defaultProvider');
      if (savedKeys) {
        try {
          const parsedKeys = JSON.parse(savedKeys);
          setApiKeys(parsedKeys);

          // Also update window.CONFIG when loading from localStorage
          window.CONFIG = {
            ANTHROPIC_API_KEY: parsedKeys.anthropic,
            OPENAI_API_KEY: parsedKeys.openai,
            DEFAULT_PROVIDER: savedProvider || 'anthropic'
          };
        } catch (e) {
          console.error('Failed to load API keys:', e);
        }
      }
      if (savedProvider) {
        setDefaultProvider(savedProvider);
      }
    }, []);

    const handleSave = () => {
      // Save to localStorage
      localStorage.setItem('apiKeys', JSON.stringify(apiKeys));
      localStorage.setItem('defaultProvider', defaultProvider);

      // Update the global CONFIG
      window.CONFIG = {
        ANTHROPIC_API_KEY: apiKeys.anthropic,
        OPENAI_API_KEY: apiKeys.openai,
        DEFAULT_PROVIDER: defaultProvider
      };

      setSaved(true);
      setTimeout(() => setSaved(false), 3000);

      if (onSave) {
        onSave(apiKeys, defaultProvider);
      }
    };

    const toggleShowKey = (provider) => {
      setShowKeys({ ...showKeys, [provider]: !showKeys[provider] });
    };

    const maskKey = (key) => {
      if (!key || key.length < 8) return key;
      return key.substring(0, 4) + '••••••••' + key.substring(key.length - 4);
    };

    const testConnection = async (provider) => {
      setTesting({ ...testing, [provider]: true });
      setTestResult({ ...testResult, [provider]: null });

      try {
        if (provider === 'anthropic') {
          const response = await fetch("http://localhost:3002/api/anthropic", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              apiKey: apiKeys.anthropic,
              model: "claude-sonnet-4-5-20250929",
              max_tokens: 10,
              messages: [{ role: "user", content: "Test" }]
            })
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API test failed: ${response.status}`);
          }

          setTestResult({ ...testResult, anthropic: { success: true, message: 'Connection successful!' } });
        } else if (provider === 'openai') {
          const response = await fetch("http://localhost:3002/api/openai", {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              apiKey: apiKeys.openai,
              model: "gpt-5-nano",
              messages: [{ role: "user", content: "Test" }],
              max_completion_tokens: 10
            })
          });

          if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API test failed: ${response.status}`);
          }

          setTestResult({ ...testResult, openai: { success: true, message: 'Connection successful!' } });
        }
      } catch (err) {
        setTestResult({ ...testResult, [provider]: { success: false, message: err.message } });
      } finally {
        setTesting({ ...testing, [provider]: false });
      }
    };

    return h('div', {
      className: 'fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4',
      onClick: (e) => {
        if (e.target === e.currentTarget) onClose();
      }
    },
      h('div', { className: 'bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto' },
        // Header
        h('div', { className: 'flex items-center justify-between p-6 border-b border-gray-200' },
          h('div', { className: 'flex items-center gap-3' },
            h(SettingsIcon, { className: 'w-6 h-6 text-blue-500' }),
            h('h2', { className: 'text-2xl font-bold text-gray-900' }, 'Settings')
          ),
          h('button', {
            onClick: onClose,
            className: 'text-gray-400 hover:text-gray-600 transition-colors'
          }, h(X, { className: 'w-6 h-6' }))
        ),

        // Content
        h('div', { className: 'p-6 space-y-6' },
          // Success message
          saved && h('div', { className: 'bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg flex items-center gap-2' },
            h(Check, { className: 'w-5 h-5' }),
            h('span', { className: 'font-semibold' }, 'Settings saved successfully!')
          ),

          // Default Provider Selection
          h('div', { className: 'space-y-3' },
            h('label', { className: 'block text-sm font-semibold text-gray-700' }, 'Default AI Provider'),
            h('div', { className: 'flex gap-4' },
              h('label', { className: 'flex items-center gap-2 cursor-pointer' },
                h('input', {
                  type: 'radio',
                  name: 'provider',
                  value: 'anthropic',
                  checked: defaultProvider === 'anthropic',
                  onChange: (e) => setDefaultProvider(e.target.value),
                  className: 'w-4 h-4 text-blue-500'
                }),
                h('span', { className: 'text-sm text-gray-700' }, 'Anthropic (Claude)')
              ),
              h('label', { className: 'flex items-center gap-2 cursor-pointer' },
                h('input', {
                  type: 'radio',
                  name: 'provider',
                  value: 'openai',
                  checked: defaultProvider === 'openai',
                  onChange: (e) => setDefaultProvider(e.target.value),
                  className: 'w-4 h-4 text-blue-500'
                }),
                h('span', { className: 'text-sm text-gray-700' }, 'OpenAI (ChatGPT)')
              )
            ),
            h('p', { className: 'text-xs text-gray-500 mt-1' }, 'Choose which AI provider to use for generating presentations')
          ),

          // Anthropic API Key
          h('div', { className: 'space-y-3' },
            h('div', { className: 'flex items-center gap-2' },
              h(Key, { className: 'w-5 h-5 text-blue-500' }),
              h('label', { className: 'block text-sm font-semibold text-gray-700' }, 'Anthropic API Key')
            ),
            h('div', { className: 'relative' },
              h('input', {
                type: showKeys.anthropic ? 'text' : 'password',
                value: showKeys.anthropic ? apiKeys.anthropic : maskKey(apiKeys.anthropic),
                onChange: (e) => setApiKeys({ ...apiKeys, anthropic: e.target.value }),
                onFocus: () => setShowKeys({ ...showKeys, anthropic: true }),
                placeholder: 'sk-ant-...',
                className: 'w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm'
              }),
              h('button', {
                onClick: () => toggleShowKey('anthropic'),
                className: 'absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors',
                type: 'button'
              }, showKeys.anthropic ? h(EyeOff, { className: 'w-5 h-5' }) : h(Eye, { className: 'w-5 h-5' }))
            ),
            h('div', { className: 'flex items-center justify-between' },
              h('p', { className: 'text-xs text-gray-500' },
                'Get your API key from ',
                h('a', {
                  href: 'https://console.anthropic.com/',
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  className: 'text-blue-500 hover:underline'
                }, 'console.anthropic.com')
              ),
              h('button', {
                onClick: () => testConnection('anthropic'),
                disabled: !apiKeys.anthropic || testing.anthropic,
                className: 'px-3 py-1 text-xs border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 rounded font-semibold transition-colors flex items-center gap-1'
              },
                testing.anthropic && h(Loader2, { className: 'w-3 h-3' }),
                testing.anthropic ? 'Testing...' : 'Test'
              )
            ),
            testResult.anthropic && h('div', {
              className: `${testResult.anthropic.success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'} border px-3 py-2 rounded text-xs flex items-center gap-2`
            },
              testResult.anthropic.success ? h(Check, { className: 'w-4 h-4' }) : h(X, { className: 'w-4 h-4' }),
              h('span', null, testResult.anthropic.message)
            )
          ),

          // OpenAI API Key
          h('div', { className: 'space-y-3' },
            h('div', { className: 'flex items-center gap-2' },
              h(Key, { className: 'w-5 h-5 text-green-500' }),
              h('label', { className: 'block text-sm font-semibold text-gray-700' }, 'OpenAI API Key')
            ),
            h('div', { className: 'relative' },
              h('input', {
                type: showKeys.openai ? 'text' : 'password',
                value: showKeys.openai ? apiKeys.openai : maskKey(apiKeys.openai),
                onChange: (e) => setApiKeys({ ...apiKeys, openai: e.target.value }),
                onFocus: () => setShowKeys({ ...showKeys, openai: true }),
                placeholder: 'sk-...',
                className: 'w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm'
              }),
              h('button', {
                onClick: () => toggleShowKey('openai'),
                className: 'absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors',
                type: 'button'
              }, showKeys.openai ? h(EyeOff, { className: 'w-5 h-5' }) : h(Eye, { className: 'w-5 h-5' }))
            ),
            h('div', { className: 'flex items-center justify-between' },
              h('p', { className: 'text-xs text-gray-500' },
                'Get your API key from ',
                h('a', {
                  href: 'https://platform.openai.com/api-keys',
                  target: '_blank',
                  rel: 'noopener noreferrer',
                  className: 'text-blue-500 hover:underline'
                }, 'platform.openai.com')
              ),
              h('button', {
                onClick: () => testConnection('openai'),
                disabled: !apiKeys.openai || testing.openai,
                className: 'px-3 py-1 text-xs border border-gray-300 text-gray-700 hover:bg-gray-100 disabled:bg-gray-100 disabled:text-gray-400 rounded font-semibold transition-colors flex items-center gap-1'
              },
                testing.openai && h(Loader2, { className: 'w-3 h-3' }),
                testing.openai ? 'Testing...' : 'Test'
              )
            ),
            testResult.openai && h('div', {
              className: `${testResult.openai.success ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'} border px-3 py-2 rounded text-xs flex items-center gap-2`
            },
              testResult.openai.success ? h(Check, { className: 'w-4 h-4' }) : h(X, { className: 'w-4 h-4' }),
              h('span', null, testResult.openai.message)
            )
          ),

          // Security Notice
          h('div', { className: 'bg-amber-50 border border-amber-200 rounded-lg p-4' },
            h('p', { className: 'text-sm text-amber-800' },
              h('strong', null, 'Security Notice: '),
              'API keys are stored locally in your browser. Never share your API keys with others.'
            )
          )
        ),

        // Footer
        h('div', { className: 'flex items-center justify-end gap-3 p-6 border-t border-gray-200 bg-gray-50' },
          h('button', {
            onClick: onClose,
            className: 'px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg font-semibold transition-colors'
          }, 'Cancel'),
          h('button', {
            onClick: handleSave,
            className: 'px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg font-semibold flex items-center gap-2 transition-colors'
          },
            h(Check, { className: 'w-4 h-4' }),
            'Save Settings'
          )
        )
      )
    );
  }

  // Initialize CONFIG from localStorage on page load
  const savedKeys = localStorage.getItem('apiKeys');
  const savedProvider = localStorage.getItem('defaultProvider');

  let keys = { anthropic: '', openai: '' };
  if (savedKeys) {
    try {
      keys = JSON.parse(savedKeys);
    } catch (e) {
      console.error('Failed to load API keys:', e);
    }
  }

  window.CONFIG = {
    ANTHROPIC_API_KEY: keys.anthropic || '',
    OPENAI_API_KEY: keys.openai || '',
    DEFAULT_PROVIDER: savedProvider || 'anthropic'
  };

  // Export to global scope
  window.SettingsPage = SettingsPage;
})();
