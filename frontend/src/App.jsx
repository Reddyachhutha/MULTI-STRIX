import React, { useState, useEffect, useCallback } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function MarkdownView({ content }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let listItems = [];

  const flushList = (keyPrefix) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`ul-${keyPrefix}`} style={{ paddingLeft: '1.25rem', marginBottom: '1rem', color: '#cbd5e1' }}>
          {listItems.map((item, idx) => (
            <li key={idx} style={{ marginBottom: '0.4rem', lineHeight: '1.6' }}>{formatInline(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const formatInline = (text) => {
    const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return <strong key={i} style={{ color: '#f8fafc' }}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={i}>{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  lines.forEach((line, index) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('# ')) {
      flushList(index);
      elements.push(<h1 key={index} style={{ color: '#fff', marginTop: '1.25rem', marginBottom: '0.75rem', fontSize: '1.75rem' }}>{formatInline(trimmed.slice(2))}</h1>);
    } else if (trimmed.startsWith('## ')) {
      flushList(index);
      elements.push(<h2 key={index} style={{ color: '#fff', marginTop: '1.25rem', marginBottom: '0.75rem', fontSize: '1.4rem' }}>{formatInline(trimmed.slice(3))}</h2>);
    } else if (trimmed.startsWith('### ')) {
      flushList(index);
      elements.push(<h3 key={index} style={{ color: '#fff', marginTop: '1.25rem', marginBottom: '0.75rem', fontSize: '1.15rem' }}>{formatInline(trimmed.slice(4))}</h3>);
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.slice(2));
    } else if (trimmed === '') {
      flushList(index);
    } else {
      flushList(index);
      elements.push(<p key={index} style={{ marginBottom: '0.75rem', lineHeight: '1.7', color: '#cbd5e1' }}>{formatInline(trimmed)}</p>);
    }
  });

  flushList('end');
  return <div className="rendered-markdown">{elements}</div>;
}

export default function App() {
  const [prompt, setPrompt] = useState('');
  const [tone, setTone] = useState('Professional');
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [taskState, setTaskState] = useState('idle'); // idle, pending, active, completed, failed
  const [taskProgress, setTaskProgress] = useState(0);
  const [taskStatusText, setTaskStatusText] = useState('');
  const [activeTab, setActiveTab] = useState('blog');
  const [campaignResult, setCampaignResult] = useState(null);
  const [campaignHistory, setCampaignHistory] = useState([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [copiedTextId, setCopiedTextId] = useState('');

  // Load history from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('campaign_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        setCampaignHistory(parsed);
        if (parsed.length > 0) {
          // Default load the latest campaign in history
          setCampaignResult(parsed[0]);
        }
      }
    } catch (e) {
      console.error('Failed to load history from localStorage', e);
    }
  }, []);

  // Save history to localStorage using functional updater
  const saveToHistory = useCallback((newCampaign) => {
    setCampaignHistory((prev) => {
      const updated = [newCampaign, ...prev.filter((h) => h.id !== newCampaign.id)].slice(0, 10);
      localStorage.setItem('campaign_history', JSON.stringify(updated));
      return updated;
    });
  }, []);

  // Poll for campaign status
  useEffect(() => {
    if (!currentTaskId) return;

    let pollInterval = setInterval(async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/campaigns/${currentTaskId}`);
        
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const data = await response.json();
        
        // Update progress based on status/progress value
        setTaskProgress(data.progress);
        
        if (data.state === 'active') {
          setTaskState('active');
          if (data.progress < 50) {
            setTaskStatusText('Writing platform-optimized copy...');
          } else if (data.progress < 90) {
            setTaskStatusText('Generating promotional AI imagery...');
          } else {
            setTaskStatusText('Assembling your campaign pack...');
          }
        }

        if (data.state === 'completed') {
          clearInterval(pollInterval);
          setCurrentTaskId(null);
          setTaskState('completed');
          setTaskProgress(100);
          setTaskStatusText('Campaign generated successfully!');
          
          const finalResult = {
            id: data.id,
            prompt: data.result.prompt,
            tone: data.result.tone,
            blogPost: data.result.blogPost,
            tweets: data.result.tweets,
            seo: data.result.seo,
            images: data.result.images,
            completedAt: data.result.completedAt
          };

          setCampaignResult(finalResult);
          saveToHistory(finalResult);
        } else if (data.state === 'failed') {
          clearInterval(pollInterval);
          setCurrentTaskId(null);
          setTaskState('failed');
          setTaskStatusText('Generation failed.');
          setErrorMessage(data.error || 'The background worker encountered a generation failure.');
        }
      } catch (err) {
        console.error('Polling error:', err);
        clearInterval(pollInterval);
        setCurrentTaskId(null);
        setTaskState('failed');
        setTaskStatusText('Connection failed.');
        setErrorMessage('Unable to connect to the backend server. Please verify the server is running.');
      }
    }, 1500);

    return () => clearInterval(pollInterval);
  }, [currentTaskId, saveToHistory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!prompt.trim()) return;

    setErrorMessage('');
    setCampaignResult(null);
    setTaskState('pending');
    setTaskProgress(5);
    setTaskStatusText('Submitting request to task queue...');
    setActiveTab('blog'); // Default to blog tab

    try {
      const response = await fetch(`${API_BASE_URL}/api/campaigns`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, tone })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Server rejected request');
      }

      const data = await response.json();
      setCurrentTaskId(data.taskId);
      setTaskProgress(15);
      setTaskStatusText('Task enqueued. Waiting for worker...');
    } catch (err) {
      console.error('Submit error:', err);
      setTaskState('failed');
      setTaskStatusText('Request failed.');
      setErrorMessage(err.message || 'Could not reach the campaign generator API.');
    }
  };

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedTextId(id);
    setTimeout(() => setCopiedTextId(''), 2000);
  };

  const handleHistorySelect = (campaign) => {
    // Only allow selecting history if not currently running a campaign
    if (currentTaskId) return;
    setCampaignResult(campaign);
    setPrompt(campaign.prompt);
    setTone(campaign.tone);
    setErrorMessage('');
    setTaskState('completed');
  };

  const clearHistory = () => {
    setCampaignHistory([]);
    localStorage.removeItem('campaign_history');
    setCampaignResult(null);
    setPrompt('');
  };

  return (
    <div className="dashboard-container">
      {/* Sidebar Panel */}
      <aside className="sidebar">
        {/* App Title */}
        <div className="glass-card app-brand">
          <h1><span className="gradient-text">MULTI-STRIXai</span></h1>
          <p>Multi-Modal Content Engine</p>
        </div>

        {/* Campaign Request Form */}
        <div className="glass-card">
          <h2 style={{ marginBottom: '1.25rem', fontSize: '1.15rem' }}>Create Campaign</h2>
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="prompt-input">Campaign Brief</label>
              <textarea
                id="prompt-input"
                className="form-input"
                rows="4"
                placeholder="e.g., Launch campaign for eco-friendly running sneakers made of ocean plastics"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={taskState === 'pending' || taskState === 'active'}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="tone-select">Brand Tone</label>
              <select
                id="tone-select"
                className="form-select"
                value={tone}
                onChange={(e) => setTone(e.target.value)}
                disabled={taskState === 'pending' || taskState === 'active'}
              >
                <option value="Professional">Professional</option>
                <option value="Witty">Witty / Playful</option>
                <option value="Bold">Bold / Creative</option>
                <option value="Friendly">Friendly / Casual</option>
                <option value="Luxury">Premium / Luxury</option>
              </select>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%' }}
              disabled={!prompt.trim() || taskState === 'pending' || taskState === 'active'}
            >
              {taskState === 'pending' || taskState === 'active' ? (
                <>
                  <svg style={{ width: '20px', height: '20px', animation: 'spin 1s linear infinite' }} viewBox="0 0 24 24" fill="none">
                    <circle style={{ opacity: 0.25 }} cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path style={{ opacity: 0.75 }} fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Generating Assets...</span>
                </>
              ) : (
                <>
                  <svg style={{ width: '20px', height: '20px' }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Generate Campaign</span>
                </>
              )}
            </button>
          </form>

          {/* Progress Bar Display */}
          {(taskState === 'pending' || taskState === 'active') && (
            <div className="progress-container">
              <div className="progress-header">
                <span className="progress-status">{taskStatusText}</span>
                <span className="progress-percentage">{taskProgress}%</span>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${taskProgress}%` }} />
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="error-banner">
              <svg style={{ width: '20px', height: '20px', flexShrink: 0 }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{errorMessage}</span>
            </div>
          )}
        </div>

        {/* Campaign History Side List */}
        {campaignHistory.length > 0 && (
          <div className="glass-card" style={{ flexGrow: 1 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="history-title" style={{ marginTop: 0 }}>Campaign History</h3>
              <button 
                onClick={clearHistory} 
                className="btn-action-small" 
                style={{ background: 'transparent', color: 'var(--text-muted)', border: 'none', padding: 0 }}
                disabled={taskState === 'pending' || taskState === 'active'}
              >
                Clear All
              </button>
            </div>
            <div className="history-list" style={{ marginTop: '1rem' }}>
              {campaignHistory.map((item) => (
                <button
                  key={item.id}
                  className={`history-item ${campaignResult && campaignResult.id === item.id ? 'active' : ''}`}
                  onClick={() => handleHistorySelect(item)}
                  disabled={taskState === 'pending' || taskState === 'active'}
                >
                  <div className="history-info">
                    <div className="history-prompt">{item.prompt}</div>
                    <div className="history-meta">{item.tone} &bull; {new Date(item.completedAt).toLocaleTimeString()}</div>
                  </div>
                  <svg style={{ width: '16px', height: '16px', color: 'var(--text-muted)' }} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* Main Workspace Display */}
      <main className="main-workspace">
        {campaignResult ? (
          <div className="glass-card output-card" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {/* Tabs Selector */}
            <div className="tabs-header">
              <button
                className={`tab-btn ${activeTab === 'blog' ? 'active' : ''}`}
                onClick={() => setActiveTab('blog')}
              >
                Blog Post
              </button>
              <button
                className={`tab-btn ${activeTab === 'tweets' ? 'active' : ''}`}
                onClick={() => setActiveTab('tweets')}
              >
                Twitter (X)
              </button>
              <button
                className={`tab-btn ${activeTab === 'seo' ? 'active' : ''}`}
                onClick={() => setActiveTab('seo')}
              >
                SEO Metadata
              </button>
              <button
                className={`tab-btn ${activeTab === 'images' ? 'active' : ''}`}
                onClick={() => setActiveTab('images')}
              >
                Promotional Images
              </button>
            </div>

            {/* Tab Contents */}
            <div style={{ flexGrow: 1 }}>
              {activeTab === 'blog' && (
                <div>
                  <div className="section-title">
                    <span>Generated Blog Article</span>
                    <button
                      className="copy-btn"
                      onClick={() => copyToClipboard(campaignResult.blogPost, 'blog')}
                    >
                      {copiedTextId === 'blog' ? 'Copied!' : 'Copy Markdown'}
                    </button>
                  </div>
                  <div className="blog-content">
                    <MarkdownView content={campaignResult.blogPost} />
                  </div>
                </div>
              )}

              {activeTab === 'tweets' && (
                <div>
                  <div className="section-title">
                    <span>Twitter Campaign Copy</span>
                  </div>
                  <div className="tweets-grid">
                    {campaignResult.tweets.map((tweet, i) => (
                      <div key={i} className="tweet-card">
                        <div className="tweet-header">
                          <svg style={{ width: '16px', height: '16px' }} fill="currentColor" viewBox="0 0 24 24">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                          <span>Variant #{i + 1}</span>
                        </div>
                        <p className="tweet-body">{tweet}</p>
                        <div className="tweet-footer">
                          <span className="tweet-char-count" style={{ color: tweet.length > 280 ? '#ef4444' : 'var(--text-muted)' }}>
                            {tweet.length} / 280 chars {tweet.length > 280 ? '(Exceeds limit)' : ''}
                          </span>
                          <button
                            className="copy-btn"
                            onClick={() => copyToClipboard(tweet, `tweet-${i}`)}
                          >
                            {copiedTextId === `tweet-${i}` ? 'Copied!' : 'Copy'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === 'seo' && (
                <div>
                  <div className="section-title">
                    <span>Search Engine Optimization</span>
                    <button
                      className="copy-btn"
                      onClick={() => {
                        const formatted = `Title: ${campaignResult.seo.title}\nDescription: ${campaignResult.seo.description}\nKeywords: ${campaignResult.seo.keywords.join(', ')}`;
                        copyToClipboard(formatted, 'seo');
                      }}
                    >
                      {copiedTextId === 'seo' ? 'Copied!' : 'Copy Package'}
                    </button>
                  </div>
                  <div className="seo-grid">
                    <div className="seo-item">
                      <span className="seo-label">Meta Title Tag</span>
                      <div className="seo-value" style={{ fontWeight: 600 }}>{campaignResult.seo.title}</div>
                    </div>
                    <div className="seo-item">
                      <span className="seo-label">Meta Description Tag</span>
                      <div className="seo-value">{campaignResult.seo.description}</div>
                    </div>
                    <div className="seo-item">
                      <span className="seo-label">Keywords</span>
                      <div className="keywords-pills">
                        {campaignResult.seo.keywords.map((kw, i) => (
                          <span key={i} className="keyword-pill">{kw}</span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'images' && (
                <div>
                  <div className="section-title">
                    <span>AI-Generated Promotional Assets</span>
                  </div>
                  <div className="images-grid">
                    {campaignResult.images.map((url, i) => (
                      <div key={i} className="image-card">
                        <img 
                          src={url} 
                          alt={`Campaign Promotion #${i + 1}`} 
                          loading="lazy" 
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=600&auto=format&fit=crop';
                          }}
                        />
                        <div className="image-overlay">
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>Promo Graphic #{i + 1}</span>
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-action-small"
                          >
                            Open Original
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Empty Workspace Welcome Screen */
          <div className="glass-card empty-state">
            <svg fill="none" stroke="currentColor" strokeWidth="1" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
            <h3>No Campaign Loaded</h3>
            <p>Input a prompt and click "Generate Campaign" to orchestrate parallel AI copywriting, metadata formatting, and promotional graphic generations.</p>
          </div>
        )}
      </main>

      {/* Embedded Spin Keyframes style block */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}} />
    </div>
  );
}
