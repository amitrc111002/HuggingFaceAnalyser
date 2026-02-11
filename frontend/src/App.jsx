import React, { useState } from 'react';
import { Sparkles, BarChart2, Hash, AlignLeft, Send, AlertCircle, Layers, Fingerprint } from 'lucide-react';

function App() {
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const [simText, setSimText] = useState('');
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState(null);
  const [simError, setSimError] = useState(null);

  const analyzeText = async () => {
    if (!text.trim()) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('http://localhost:8000/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze text. Is the backend running?');
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const checkSimilarity = async () => {
    if (!simText.trim()) return;

    setSimLoading(true);
    setSimError(null);
    try {
      const response = await fetch('http://localhost:8000/similarity', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: simText }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to check similarity.');
      }

      const data = await response.json();
      setSimResult(data);
    } catch (err) {
      setSimError(err.message);
    } finally {
      setSimLoading(false);
    }
  };

  const getSentimentClass = (label) => {
    if (label.toLowerCase() === 'positive') return 'positive';
    if (label.toLowerCase() === 'negative') return 'negative';
    return 'neutral';
  };

  return (
    <div className="container">
      <header>
        <h1>Text Intelligence</h1>
        <p>AI-powered insights for your content</p>
      </header>

      <section>
        <div className="section-title">
          <AlignLeft size={20} />
          <span>General Analysis</span>
        </div>
        <div className="glass-card input-section">
          <textarea
            placeholder="Paste your text here for deep analysis..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="action-bar">
            <button
              className="primary"
              onClick={analyzeText}
              disabled={loading || !text.trim()}
            >
              {loading ? (
                <div className="loading-spinner" />
              ) : (
                <>
                  <Sparkles size={20} />
                  Analyze Now
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="glass-card" style={{ marginBottom: '2rem', border: '1px solid rgba(239, 68, 68, 0.5)' }}>
            <div style={{ color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={20} />
              {error}
            </div>
          </div>
        )}

        {result && (
          <div className="results-grid" style={{ marginBottom: '4rem' }}>
            <div className="glass-card result-card">
              <div className="result-header">
                <AlignLeft size={18} />
                Summary
              </div>
              <p className="summary-text">{result.summary}</p>
            </div>

            <div className="glass-card result-card">
              <div className="result-header">
                <BarChart2 size={18} />
                Sentiment
              </div>
              <div className={`sentiment-badge ${getSentimentClass(result.sentiment.label)}`}>
                {result.sentiment.label} ({Math.round(result.sentiment.score * 100)}%)
              </div>
            </div>

            <div className="glass-card result-card" style={{ gridColumn: '1 / -1' }}>
              <div className="result-header">
                <Hash size={18} />
                Named Entities
              </div>
              <div className="entity-tags">
                {result.entities.length > 0 ? (
                  result.entities.map((entity, idx) => (
                    <div key={idx} className="entity-tag">
                      <span className="entity-word">{entity.word}</span>
                      <span className="entity-type">{entity.entity} ({entity.score})</span>
                    </div>
                  ))
                ) : (
                  <span style={{ color: 'var(--text-secondary)' }}>No entities detected.</span>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <section style={{ marginTop: '4rem' }}>
        <div className="section-title">
          <Layers size={20} />
          <span>Semantic Similarity</span>
        </div>
        <div className="glass-card input-section">
          <textarea
            placeholder="Enter sentences or questions separated by commas (e.g. How is the weather?, Is it sunny today?, I like apples)..."
            value={simText}
            onChange={(e) => setSimText(e.target.value)}
            style={{ minHeight: '120px' }}
          />
          <div className="action-bar">
            <button
              className="primary"
              onClick={checkSimilarity}
              disabled={simLoading || !simText.trim()}
            >
              {simLoading ? (
                <div className="loading-spinner" />
              ) : (
                <>
                  <Fingerprint size={20} />
                  Check Similarity
                </>
              )}
            </button>
          </div>
        </div>

        {simError && (
          <div className="glass-card" style={{ marginBottom: '2rem', border: '1px solid rgba(239, 68, 68, 0.5)' }}>
            <div style={{ color: '#f87171', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={20} />
              {simError}
            </div>
          </div>
        )}

        {simResult && (
          <div className="results-grid">
            <div className="glass-card result-card" style={{ borderLeft: '4px solid #4ade80' }}>
              <div className="result-header" style={{ color: '#4ade80' }}>
                <Sparkles size={18} />
                Most Similar Meaning
              </div>
              <div className="similarity-result-content">
                <div className="sim-pair">
                  <div className="sim-sentence">"{simResult.most_similar.pair[0]}"</div>
                  <div className="sim-vs">is most similar to</div>
                  <div className="sim-sentence">"{simResult.most_similar.pair[1]}"</div>
                </div>
                <div className="sim-score-box">
                  Confidence: {Math.round(simResult.most_similar.score * 100)}%
                </div>
              </div>
            </div>

            <div className="glass-card result-card" style={{ borderLeft: '4px solid #f87171' }}>
              <div className="result-header" style={{ color: '#f87171' }}>
                <AlertCircle size={18} />
                Most Unrelated
              </div>
              <div className="similarity-result-content">
                <p className="unrelated-text">"{simResult.most_unrelated.text}"</p>
                <p className="unrelated-desc">This segment bears the least resemblance to others in the group.</p>
              </div>
            </div>

            {simResult.is_questions && simResult.similar_pairs.length > 0 && (
              <div className="glass-card result-card" style={{ gridColumn: '1 / -1' }}>
                <div className="result-header" style={{ color: 'var(--accent-color)' }}>
                  <Fingerprint size={18} />
                  Identical Questions Detected
                </div>
                <div className="identical-questions-list">
                  {simResult.similar_pairs.map((item, idx) => (
                    <div key={idx} className="identical-row">
                      <span>"{item.pair[0]}"</span>
                      <span className="match-icon">↔</span>
                      <span>"{item.pair[1]}"</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export default App;
