import React from 'react';
import { X, ShieldCheck, MapPin, Boxes, CloudSun, CheckCircle2, ArrowRight, Sparkles, AlertTriangle } from 'lucide-react';

export default function ProjectDrawer({ 
  project, 
  onClose,
  // Legacy (mantener para compatibilidad)
  onApproveDecision,
  // Nuevos handlers
  onApproveProjectDecision,
  onRatificarOrdenLogistica,
  onNavigateToSimulator,
}) {
  if (!project) return null;

  const hasScenario = !!project.escenario_aplicado;
  const isApproved  = !!project.decision_aprobada;

  // Score de viabilidad y capacidad segura
  const viabScore = project.viabilityScore ?? project.cumplimiento_ia_pct ?? 0;
  const capSeguraVal = project.capacidad_segura_pct != null
    ? project.capacidad_segura_pct
    : Math.max(0, Number((Number(viabScore) - 3.91).toFixed(1)));
  const capSegura = `${capSeguraVal}%`;
  const estimacionInicial = project.cumplimiento_ia_pct != null 
    ? project.cumplimiento_ia_pct 
    : Number((capSeguraVal + 3.9).toFixed(1));

  // Diagnóstico en lenguaje ejecutivo natural
  const getDiagnostico = () => {
    const stockVal = project.stock_pct ?? project.stock_almacen_pct ?? project.stockP1 ?? 100;
    const stockP1 = Math.round(stockVal);
    const base = project.base || (project.base_logistica ? project.base_logistica.replace('_', ' ') : 'la base');
    const insumo = project.insumo_clave || project.stockItems || 'materiales críticos';
    const nivelAviso = project.clima?.nivel_aviso_senamhi ?? (project.viabilityColor === 'rojo' ? 3 : project.viabilityColor === 'naranja' ? 2 : 0);
    const eventoClima = project.clima?.evento_nombre || project.climateDetail || 'precipitaciones o bajas temperaturas';
    const distrito = project.district || project.distrito || 'la zona';

    if (hasScenario) {
      return `El proyecto cuenta con una intervención logística aprobada (+${project.escenario_excedente || 15}% de insumos reasignados desde ${base}), logrando asegurar una capacidad operativa de ${project.safeCapacity} ${project.unit} y protegiendo a ${project.families} familias en ${distrito}.`;
    }

    if (stockP1 < 80 && nivelAviso >= 3) {
      return `El proyecto presenta riesgo alto porque solo cuenta con ${stockP1}% de ${insumo} en ${base} y la zona de ${distrito} tiene alerta climática nivel ${nivelAviso} por ${eventoClima.toLowerCase()}.`;
    }

    if (stockP1 < 80) {
      return `El proyecto presenta precaución operativa debido a un stock reducido (${stockP1}% de ${insumo} disponible en ${base}), requiriéndose transferencia desde almacén central para evitar retrasos en ${distrito}.`;
    }

    if (nivelAviso >= 3) {
      return `El proyecto cuenta con materiales en almacén (${stockP1}%), pero la zona de ${distrito} registra alerta climática activa nivel ${nivelAviso} (${eventoClima}), requiriéndose medidas preventivas en campo.`;
    }

    return `El proyecto presenta condiciones operativas estables con ${stockP1}% de disponibilidad en ${base} y clima favorable en ${distrito}, permitiendo un avance normal hacia las metas del POA 2026.`;
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden select-none">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/30 backdrop-blur-2xs transition-opacity duration-200"
      ></div>

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-[#E3E5E7] shadow-xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
          
          {/* Header */}
          <div className="p-5 border-b border-[#E3E5E7] flex items-start justify-between bg-white">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                  {project.id}
                </span>
                <span className="text-xs text-[#5A605C] font-medium">
                  {project.eje}
                </span>
              </div>
              <h3 className="text-base font-bold text-[#111F1A] mt-1.5 leading-snug">
                {project.name}
              </h3>
              <p className="text-xs text-[#5A605C] mt-0.5 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-[#5A605C]" />
                {project.district} • {project.base}
              </p>

              {/* Estado badge en header */}
              {hasScenario && (
                <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-bold text-[#1A4D3E] bg-[#E1EEE7] border border-[#C5DACF] px-1.5 py-0.5 rounded">
                  <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                  Escenario Gerencial Aplicado
                </span>
              )}
              {!hasScenario && isApproved && (
                <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold text-[#5A605C] bg-[#F0F1F3] border border-[#E3E5E7] px-1.5 py-0.5 rounded">
                  <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                  Decisión Gerencial Ratificada
                </span>
              )}
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-lg text-[#5A605C] hover:text-[#111F1A] hover:bg-[#F0F1F3] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content — scrollable */}
          <div className="p-5 space-y-4 overflow-y-auto text-xs text-[#111F1A] flex-1">

            {/* 3 Metrics Row */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-lg bg-[#F0F1F3] border border-[#E3E5E7]">
                <span className="text-[10px] text-[#5A605C] block">Viabilidad</span>
                <span className={`text-lg font-bold block mt-0.5 ${
                  project.viabilityColor === 'verde'
                    ? 'text-[#1B6B3A]'
                    : project.viabilityColor === 'naranja'
                    ? 'text-[#D77009]'
                    : 'text-[#B62F2C]'
                }`}>
                  {capSeguraVal}%
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#F0F1F3] border border-[#E3E5E7]">
                <span className="text-[10px] text-[#5A605C] block">Stock en Almacén</span>
                <span className="text-lg font-bold text-[#1A4D3E] block mt-0.5">
                  {Math.round(project.stock_pct ?? project.stockP1 ?? 100)}%
                </span>
              </div>

              <div className="p-2.5 rounded-lg bg-[#F0F1F3] border border-[#E3E5E7]">
                <span className="text-[10px] text-[#5A605C] block">Desviación</span>
                <span className={`text-lg font-bold block mt-0.5 ${
                  project.deviation > 15 ? 'text-[#B62F2C]' : 'text-[#1B6B3A]'
                }`}>
                  {project.deviation}%
                </span>
              </div>
            </div>

            {/* ── Diagnóstico en palabras simples ── */}
            <div className="p-3.5 rounded-xl border border-[#E3E5E7] bg-white space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1A4D3E]">
                <AlertTriangle className="w-4 h-4 text-[#1A4D3E]" />
                Diagnóstico de Situación Actual
              </div>
              <p className="text-xs text-[#111F1A] leading-relaxed">
                {getDiagnostico()}
              </p>
            </div>

            {/* ── Cálculo de Capacidad Segura (Ecuación visual ejecutiva) ── */}
            <div className="p-3.5 rounded-xl border border-[#E3E5E7] bg-white space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1A4D3E]">
                  <ShieldCheck className="w-4 h-4 text-[#1A4D3E]" />
                  Cálculo de Capacidad Segura
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#E1EEE7] text-[#0A3426]">
                  Colchón preventivo: 3.9%
                </span>
              </div>

              {/* Fórmula visual */}
              <div className="p-3 rounded-lg bg-[#F0F1F3]/60 border border-[#E3E5E7] flex items-center justify-between text-center gap-1">
                <div className="flex-1">
                  <span className="text-[10px] text-[#5A605C] block">Estimación inicial</span>
                  <span className="font-bold text-xs text-[#111F1A] mt-0.5 block">
                    {estimacionInicial}%
                  </span>
                  <span className="text-[10px] text-[#5A605C]">({project.iaEstimate} {project.unit})</span>
                </div>

                <span className="text-[#5A605C] font-bold text-sm shrink-0">−</span>

                <div className="flex-1">
                  <span className="text-[10px] text-[#D77009] block">Colchón preventivo</span>
                  <span className="font-bold text-xs text-[#D77009] mt-0.5 block">3.9%</span>
                  <span className="text-[10px] text-[#5A605C]">(Margen seguro)</span>
                </div>

                <span className="text-[#5A605C] font-bold text-sm shrink-0">=</span>

                <div className="flex-1 p-1 rounded bg-[#E1EEE7] border border-[#C5DACF]">
                  <span className="text-[10px] font-bold text-[#0A3426] block">Capacidad Segura</span>
                  <span className="font-bold text-sm text-[#1B6B3A] mt-0.5 block">{capSegura}</span>
                  <span className="text-[10px] font-bold text-[#0A3426]">({project.safeCapacity} {project.unit})</span>
                </div>
              </div>

              <p className="text-[10px] text-[#5A605C] leading-snug">
                El sistema descuenta automáticamente un colchón de seguridad del 3.9% para proteger las metas ante imprevistos de clima o transporte rural.
              </p>
            </div>

            {/* Disponibilidad Insumos P1 */}
            <div className="p-3.5 rounded-lg border border-[#E3E5E7] bg-white space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-xs text-[#1A4D3E]">
                <Boxes className="w-4 h-4 text-[#1A4D3E]" />
                Disponibilidad en Almacén P1
              </div>
              <p className="font-semibold text-[#111F1A]">
                {project.stockLabel}
              </p>
              <p className="text-[11px] text-[#5A605C]">
                {project.stockItems}
              </p>
            </div>

            {/* ── BLOQUE CONDICIONAL: Intervención Logística (si escenario_aplicado) ── */}
            {hasScenario && (
              <div className="p-3.5 rounded-lg border border-[#C5DACF] bg-[#E1EEE7]/50 space-y-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#1A4D3E]" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#0A3426]">
                    Intervención Logística Vinculada (Bitácora What-If)
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <span className="text-[10px] text-[#5A605C] block">Excedente de Stock</span>
                    <span className="font-bold text-[#1A4D3E]">+{project.escenario_excedente ?? '—'}%</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5A605C] block">Flete Rural Aprobado</span>
                    <span className="font-bold text-[#1A4D3E]">
                      US$ {project.escenario_flete != null ? Number(project.escenario_flete).toLocaleString('es-PE') : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5A605C] block">Ahorro Neto Protegido</span>
                    <span className="font-bold text-[#1B6B3A]">
                      US$ {project.escenario_ahorro != null ? Number(project.escenario_ahorro).toLocaleString('es-PE') : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[#5A605C] block">Familias Beneficiarias</span>
                    <span className="font-bold text-[#1A4D3E]">+{project.escenario_familias ?? '—'} familias</span>
                  </div>
                </div>
                {project.escenario_resumen && (
                  <p className="text-[11px] font-semibold text-[#0A3426] border-t border-[#C5DACF] pt-1.5 leading-snug">
                    {project.escenario_resumen}
                  </p>
                )}
              </div>
            )}

            {/* Condición Climática en la Zona */}
            <div className="p-3.5 rounded-lg border border-[#E3E5E7] bg-white space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#1A4D3E]">
                  <CloudSun className="w-4 h-4 text-[#1A4D3E]" />
                  Condición Climática en la Zona
                </div>
                <span className="text-[10px] font-semibold text-[#5A605C]">
                  {project.clima?.fuente || 'Monitoreo Oficial'}
                </span>
              </div>
              <p className="font-semibold text-[#111F1A]">
                {project.clima
                  ? `${project.clima.temp_minima_c != null ? `${project.clima.temp_minima_c}°C mín` : 'Temperatura no disponible'} • ${project.clima.precipitacion_mm != null ? `${project.clima.precipitacion_mm} mm precipitación` : 'Precipitación no disponible'}`
                  : project.climateSENAMHI}
              </p>
              <p className="text-[11px] text-[#5A605C]">
                {project.clima
                  ? `${project.clima.evento_nombre} (Aviso Nivel ${project.clima.nivel_aviso_senamhi})`
                  : project.climateDetail}
              </p>
            </div>

            {/* Decisión Gerencial Recomendada */}
            <div className={`p-3.5 rounded-lg border ${
              project.viabilityColor === 'verde'
                ? 'bg-[#E1EEE7] border-[#C5DACF] text-[#0A3426]'
                : project.viabilityColor === 'naranja'
                ? 'bg-[#FFF4E6] border-[#F67901]/30 text-[#111F1A]'
                : 'bg-[#FFF4E6] border-[#B62F2C]/30 text-[#111F1A]'
            }`}>
              <span className="text-[10px] font-bold uppercase tracking-wider block mb-1">
                Decisión Gerencial Recomendada
              </span>
              <p className="font-bold text-xs">
                {project.decision_gerencial || project.decision}
              </p>
              <p className="text-[11px] text-[#5A605C] mt-1 leading-snug">
                Capacidad segura fijada en {project.safeCapacity} {project.unit} (Meta declarada: {project.declared} {project.unit}).
              </p>
            </div>

            {/* Ficha Presupuesto & Beneficiarios */}
            <div className="text-[11px] text-[#5A605C] space-y-1 pt-1 border-t border-[#F0F1F3]">
              <div className="flex justify-between">
                <span>Beneficiarios Directos:</span>
                <span className="font-semibold text-[#111F1A]">{project.families} familias</span>
              </div>
              <div className="flex justify-between">
                <span>Presupuesto POA 2026:</span>
                <span className="font-semibold text-[#111F1A]">US$ {(project.budgetUSD / 1000).toFixed(0)}k</span>
              </div>
              <div className="flex justify-between">
                <span>Ahorro por Riesgo Evitado:</span>
                <span className="font-semibold text-[#1B6B3A]">US$ {(project.savingsAvoidedUSD / 1000).toFixed(1)}k</span>
              </div>
            </div>
          </div>

          {/* ── Footer Actions — Condicional ── */}
          <div className="p-4 bg-white border-t border-[#E3E5E7] flex items-center justify-end gap-2.5">

            {/* Botón Cerrar */}
            <button
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-[#E3E5E7] text-xs font-semibold text-[#5A605C] hover:text-[#111F1A] bg-white"
            >
              Cerrar
            </button>

            {/* ── CASO A: Escenario aplicado → Ratificar Orden Logística ── */}
            {hasScenario && (
              <button
                onClick={() => {
                  onRatificarOrdenLogistica && onRatificarOrdenLogistica(project.id);
                  onClose();
                }}
                className="px-4 py-2 rounded-lg bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-[#E7FFFB]" />
                Ratificar Orden Logística
              </button>
            )}

            {/* ── CASO B: Sin escenario → Probar solución en What-If + Aprobar Decisión ── */}
            {!hasScenario && (
              <>
                <button
                  onClick={() => {
                    onNavigateToSimulator && onNavigateToSimulator(
                      project.id,
                      project.base || project.base_logistica
                    );
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-lg border border-[#E3E5E7] bg-white text-xs font-semibold text-[#1A4D3E] hover:bg-[#E8EDE9] transition-colors flex items-center gap-1.5"
                >
                  Probar solución en Simulador What-If ➔
                </button>

                <button
                  onClick={() => {
                    onApproveProjectDecision && onApproveProjectDecision(project.id);
                    onClose();
                  }}
                  disabled={isApproved}
                  className={`px-4 py-2 rounded-lg text-white text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 ${
                    isApproved
                      ? 'bg-[#1B6B3A]/60 cursor-not-allowed'
                      : 'bg-[#1A4D3E] hover:bg-[#0A3426]'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-[#E7FFFB]" />
                  {isApproved ? 'Decisión Ratificada' : 'Aprobar Decisión Gerencial'}
                </button>
              </>
            )}

          </div>

        </div>
      </div>
    </div>
  );
}
