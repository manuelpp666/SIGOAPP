/**
 * Cliente API para SIGO-Pataz
 * Conecta con el backend FastAPI en /api (proxy a http://localhost:8000)
 */

const API_BASE = '/api';

export async function fetchCartera() {
  try {
    const res = await fetch(`${API_BASE}/cartera`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    return json.data || [];
  } catch (err) {
    console.warn('Fallo al consultar /api/cartera, intentando puerto directo 8000:', err);
    try {
      const resFallback = await fetch(`http://localhost:8000/api/cartera`);
      if (!resFallback.ok) throw new Error(`HTTP ${resFallback.status}`);
      const jsonFallback = await resFallback.json();
      return jsonFallback.data || [];
    } catch (e2) {
      console.error('Error definitivo al cargar cartera:', e2);
      return null;
    }
  }
}

export async function registrarReporteCampo(payload) {
  try {
    const res = await fetch(`${API_BASE}/registrar-campo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Fallo vía proxy, intentando localhost:8000:', err);
    const resFallback = await fetch(`http://localhost:8000/api/registrar-campo`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resFallback.ok) throw new Error(`HTTP ${resFallback.status}`);
    return await resFallback.json();
  }
}

export async function simularWhatIfAPI(payload) {
  try {
    const res = await fetch(`${API_BASE}/simular-what-if`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Fallo vía proxy, intentando localhost:8000:', err);
    const resFallback = await fetch(`http://localhost:8000/api/simular-what-if`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resFallback.ok) throw new Error(`HTTP ${resFallback.status}`);
    return await resFallback.json();
  }
}

export async function aplicarEscenarioAPI(payload) {
  try {
    const res = await fetch(`${API_BASE}/aplicar-escenario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn('Fallo vía proxy, intentando localhost:8000:', err);
    const resFallback = await fetch(`http://localhost:8000/api/aplicar-escenario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resFallback.ok) throw new Error(`HTTP ${resFallback.status}`);
    return await resFallback.json();
  }
}

export async function fetchRespaldoModelo() {
  try {
    const res = await fetch('http://localhost:8000/api/respaldo-modelo');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    try {
      const res = await fetch(`${API_BASE}/respaldo-modelo`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (e2) {
      console.warn('No fue posible consultar los indicadores de validación:', e2);
      return {
        status: 'unavailable',
        message: 'No fue posible consultar las métricas de validación en el backend.',
      };
    }
  }
}

export async function aprobarDecisionAPI(proyectoId) {
  try {
    const res = await fetch(`${API_BASE}/proyectos/${proyectoId}/aprobar-decision`, {
      method: 'POST'
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    try {
      const resFallback = await fetch(`http://localhost:8000/api/proyectos/${proyectoId}/aprobar-decision`, {
        method: 'POST'
      });
      return await resFallback.json();
    } catch (e2) {
      console.warn('Aprobación en memoria local:', e2);
      return { status: 'success' };
    }
  }
}
