import React, { useEffect, useState } from 'react';

const API_BASE = 'http://localhost:8000';

export default function Simulation() {
  const [status, setStatus] = useState({
    generator_running: false,
    pid: null,
    recent_logs: [],
    chaos_results: {},
  });
  const [loadingGen, setLoadingGen] = useState(false);
  const [loadingChaos, setLoadingChaos] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/simulation/status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setStatus(data);
      setError(null);
    } catch (err) {
      setError(`Backend unreachable (${err.message})`);
    }
  };

  useEffect(() => {
    fetchStatus();
    const id = setInterval(fetchStatus, 1500);
    return () => clearInterval(id);
  }, []);

  const handleStart = async () => {
    setLoadingGen(true);
    try {
      await fetch(`${API_BASE}/simulation/start`, { method: 'POST' });
      await fetchStatus();
    } finally {
      setLoadingGen(false);
    }
  };

  const handleStop = async () => {
    setLoadingGen(true);
    try {
      await fetch(`${API_BASE}/simulation/stop`, { method: 'POST' });
      await fetchStatus();
    } finally {
      setLoadingGen(false);
    }
  };

  const handleRunChaos = async () => {
    setLoadingChaos(true);
    try {
      await fetch(`${API_BASE}/simulation/chaos`, { method: 'POST' });
      await fetchStatus();
    } finally {
      setLoadingChaos(false);
    }
  };

  const cardStyle = {
    background: '#1E293B',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    borderRadius: '12px',
    padding: '20px',
    color: '#F8FAFC',
  };

  return (
    <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '24px', display: 'grid', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', color: '#F8FAFC' }}>Simulation & Generator</h1>
          <p style={{ margin: '4px 0 0', color: '#94A3B8', fontSize: '0.9rem' }}>
            Start/stop the market data generator and run chaos experiments from one place.
          </p>
        </div>
        {error && (
          <span style={{ color: '#F87171', fontSize: '0.85rem', background: 'rgba(248,113,113,0.1)', padding: '6px 12px', borderRadius: '8px' }}>
            {error}
          </span>
        )}
      </div>

      {/* Generator Control */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Market Data Generator</h2>
            <span style={{
              padding: '4px 10px',
              borderRadius: '999px',
              fontSize: '0.75rem',
              fontWeight: 700,
              background: status.generator_running ? 'rgba(34, 197, 94, 0.15)' : 'rgba(148, 163, 184, 0.15)',
              color: status.generator_running ? '#4ADE80' : '#94A3B8',
            }}>
              {status.generator_running ? `RUNNING (PID ${status.pid})` : 'STOPPED'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={handleStart}
              disabled={loadingGen || status.generator_running}
              style={{
                background: status.generator_running ? '#334155' : '#0EA5E9',
                color: '#F8FAFC',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: status.generator_running ? 'not-allowed' : 'pointer',
                fontWeight: 600,
              }}
            >
              Start Generator
            </button>
            <button
              onClick={handleStop}
              disabled={loadingGen || !status.generator_running}
              style={{
                background: !status.generator_running ? '#334155' : '#EF4444',
                color: '#F8FAFC',
                border: 'none',
                padding: '8px 16px',
                borderRadius: '8px',
                cursor: !status.generator_running ? 'not-allowed' : 'pointer',
                fontWeight: 600,
              }}
            >
              Stop Generator
            </button>
          </div>
        </div>

        <div style={{
          background: '#0F172A',
          borderRadius: '8px',
          padding: '12px',
          fontFamily: 'monospace',
          fontSize: '0.8rem',
          color: '#CBD5E1',
          height: '240px',
          overflowY: 'auto',
          border: '1px solid rgba(255,255,255,0.05)',
        }}>
          {status.recent_logs.length === 0 ? (
            <span style={{ color: '#64748B' }}>No generator output yet. Click "Start Generator" to stream events.</span>
          ) : (
            status.recent_logs.map((line, i) => (
              <div key={i} style={{ marginBottom: '4px', wordBreak: 'break-all' }}>{line}</div>
            ))
          )}
        </div>
      </div>

      {/* Chaos Experiments */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Chaos & Resilience Experiments</h2>
          <button
            onClick={handleRunChaos}
            disabled={loadingChaos}
            style={{
              background: '#8B5CF6',
              color: '#F8FAFC',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '8px',
              cursor: loadingChaos ? 'wait' : 'pointer',
              fontWeight: 600,
            }}
          >
            {loadingChaos ? 'Running...' : 'Run Chaos Suite'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
          {Object.entries(status.chaos_results || {}).map(([name, res]) => (
            <div key={name} style={{
              background: '#0F172A',
              borderRadius: '8px',
              padding: '12px',
              border: '1px solid rgba(255,255,255,0.06)',
            }}>
              <div style={{ fontWeight: 700, color: '#38BDF8', marginBottom: '6px', fontSize: '0.9rem' }}>{name}</div>
              <pre style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8', whiteSpace: 'pre-wrap' }}>
                {JSON.stringify(res, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
