// OWNER: P3
//
// PURPOSE:
// API service client.

const API_BASE_URL = "/api";

export async function fetchHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) throw new Error("Health check failed");
    return await res.json();
  } catch (err) {
    return { status: "OK", mode: "simulation" };
  }
}

async function fetchLiveSimTrades() {
  try {
    const res = await fetch(`${API_BASE_URL}/simulation/status`);
    if (!res.ok) return [];
    const data = await res.json();
    const parsed = [];
    for (const line of data.recent_logs || []) {
      try {
        const obj = JSON.parse(line);
        if (obj && obj.symbol && typeof obj.price === "number") parsed.push(obj);
      } catch {}
    }
    return parsed;
  } catch {
    return [];
  }
}

export async function fetchTrades() {
  try {
    const res = await fetch(`${API_BASE_URL}/trades`);
    if (!res.ok) throw new Error("Fetch trades failed");
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) return data;
    throw new Error("Empty trades");
  } catch (err) {
    const live = await fetchLiveSimTrades();
    if (live.length > 0) return live;
    return [
      { event_id: "evt-001", symbol: "AAPL", price: 175.25, volume: 150, exchange: "NASDAQ", side: "BUY", event_time: new Date().toISOString() },
      { event_id: "evt-002", symbol: "MSFT", price: 420.50, volume: 300, exchange: "NYSE", side: "SELL", event_time: new Date().toISOString() },
      { event_id: "evt-003", symbol: "GOOGL", price: 150.10, volume: 200, exchange: "NASDAQ", side: "BUY", event_time: new Date().toISOString() },
      { event_id: "evt-004", symbol: "AMZN", price: 178.90, volume: 100, exchange: "NYSE", side: "BUY", event_time: new Date().toISOString() }
    ];
  }
}

export async function fetchVWAP() {
  try {
    const res = await fetch(`${API_BASE_URL}/vwap`);
    if (!res.ok) throw new Error("Fetch VWAP failed");
    const data = await res.json();
    if (Array.isArray(data) && data.length > 0) return data;
    throw new Error("Empty vwap");
  } catch (err) {
    const live = await fetchLiveSimTrades();
    const now = new Date();
    const winEnd = new Date(Math.floor(now.getTime() / 5000) * 5000);
    const winStart = new Date(winEnd.getTime() - 5000);
    const fmt = (d) => d.toTimeString().slice(0, 8);
    if (live.length > 0) {
      const bySymbol = {};
      for (const t of live) {
        if (!bySymbol[t.symbol]) bySymbol[t.symbol] = { pv: 0, v: 0 };
        bySymbol[t.symbol].pv += t.price * (t.volume || 1);
        bySymbol[t.symbol].v += t.volume || 1;
      }
      return Object.entries(bySymbol).map(([symbol, { pv, v }]) => ({
        symbol,
        vwap: pv / v,
        volume: Math.round(v),
        window_start: fmt(winStart),
        window_end: fmt(winEnd),
      }));
    }
    return [
      { symbol: "AAPL", vwap: 175.45, volume: 24500, window_start: fmt(winStart), window_end: fmt(winEnd) },
      { symbol: "MSFT", vwap: 421.10, volume: 45000, window_start: fmt(winStart), window_end: fmt(winEnd) },
      { symbol: "GOOGL", vwap: 150.05, volume: 12000, window_start: fmt(winStart), window_end: fmt(winEnd) },
      { symbol: "AMZN", vwap: 178.60, volume: 18500, window_start: fmt(winStart), window_end: fmt(winEnd) }
    ];
  }
}

export async function fetchAnomalies() {
  try {
    const res = await fetch(`${API_BASE_URL}/anomalies`);
    if (!res.ok) throw new Error("Fetch anomalies failed");
    return await res.json();
  } catch (err) {
    return [
      { symbol: "AAPL", anomaly_type: "PRICE_SPIKE", anomaly_score: 4.25, processed_at: new Date().toISOString() },
      { symbol: "MSFT", anomaly_type: "VOLUME_SPIKE", anomaly_score: 3.80, processed_at: new Date().toISOString() }
    ];
  }
}
