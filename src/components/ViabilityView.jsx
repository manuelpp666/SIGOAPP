import React, { useState } from 'react';
import { 
  ChevronRight, 
  Sun, 
  Snowflake, 
  CloudRain, 
  Boxes,
  MapPin,
  CheckCircle2
} from 'lucide-react';

export default function ViabilityView({
  filteredProjects = [],
  onOpenDrawer
}) {
  const [internalStatusFilter, setInternalStatusFilter] = useState('ALL');

  // Clasificación canónica:
  // >= 80%: Viable | 50–79%: Precaución | <50%: En Riesgo
  const getCategory = (p) => {
    const score = Number(p.capacidad_segura_pct ?? p.viabilityScore ?? p.cumplimiento_ia_pct ?? 0);
    if (score >= 80) return 'VIABLE';
    if (score >= 50) return 'PRECAUCION';
    return 'RIESGO';
  };

  const displayedProjects = filteredProjects.filter(p => {
    if (internalStatusFilter === 'VIABLE') return getCategory(p) === 'VIABLE';
    if (internalStatusFilter === 'PRECAUCION') return getCategory(p) === 'PRECAUCION';
    if (internalStatusFilter === 'RIESGO') return getCategory(p) === 'RIESGO';
    return true;
  });

  // Conteo dinámico real
  const countViable = filteredProjects.filter(p => getCategory(p) === 'VIABLE').length;
  const countPrecaucion = filteredProjects.filter(p => getCategory(p) === 'PRECAUCION').length;
  const countRiesgo = filteredProjects.filter(p => getCategory(p) === 'RIESGO').length;

  // Formato compacto uniforme de insignias (badges) en una sola línea
  const renderViabilityBadge = (score) => {
    const val = Number(score || 0);
    const displayVal = val % 1 !== 0 ? val.toFixed(1) : Math.round(val);
    if (val >= 80) {
      return (
        <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E1EEE7] text-[#1B6B3A] border border-[#C5DACF]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#1B6B3A] shrink-0"></span>
          <span>{displayVal}% • Viable</span>
        </span>
      );
    }
    if (val >= 50) {
      return (
        <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/30">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F67901] shrink-0"></span>
          <span>{displayVal}% • Precaución</span>
        </span>
      );
    }
    return (
      <span className="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FFF4E6] text-[#B62F2C] border border-[#B62F2C]/30">
        <span className="w-1.5 h-1.5 rounded-full bg-[#B62F2C] shrink-0"></span>
        <span>{displayVal}% • En Riesgo</span>
      </span>
    );
  };

  const getClimateIcon = (text) => {
    const lower = (text || '').toLowerCase();
    if (lower.includes('helada')) return <Snowflake className="w-3.5 h-3.5 text-[#B62F2C] shrink-0" />;
    if (lower.includes('lluvia') || lower.includes('derrumbe')) return <CloudRain className="w-3.5 h-3.5 text-[#D77009] shrink-0" />;
    return <Sun className="w-3.5 h-3.5 text-[#1B6B3A] shrink-0" />;
  };

  return (
    <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
      
      {/* Pestañas de Filtro Interno */}
      <div className="p-3 border-b border-[#E3E5E7] flex flex-wrap items-center justify-between gap-2 bg-white">
        <div className="bg-[#E8EDE9] p-1 rounded-lg flex items-center gap-1">
          <button
            onClick={() => setInternalStatusFilter('ALL')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              internalStatusFilter === 'ALL'
                ? 'bg-white text-[#111F1A] shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Todos ({filteredProjects.length})
          </button>
          <button
            onClick={() => setInternalStatusFilter('VIABLE')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              internalStatusFilter === 'VIABLE'
                ? 'bg-white text-[#111F1A] shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Viables ≥80% ({countViable})
          </button>
          <button
            onClick={() => setInternalStatusFilter('PRECAUCION')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              internalStatusFilter === 'PRECAUCION'
                ? 'bg-white text-[#111F1A] shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Precaución ({countPrecaucion})
          </button>
          <button
            onClick={() => setInternalStatusFilter('RIESGO')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              internalStatusFilter === 'RIESGO'
                ? 'bg-white text-[#111F1A] shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            En Riesgo ({countRiesgo})
          </button>
        </div>

        <span className="text-xs text-[#5A605C] font-medium hidden md:inline">
          Mostrando {displayedProjects.length} de {filteredProjects.length} proyectos filtrados
        </span>
      </div>

      {/* Tabla de 5 Columnas */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F0F1F3]/50 text-[11px] font-bold uppercase tracking-wider text-[#5A605C] border-b border-[#E3E5E7]">
              <th className="py-3 px-5">1. Proyecto, Eje y Distrito</th>
              <th className="py-3 px-5">2. Stock Almacén P1</th>
              <th className="py-3 px-5">3. CLIMA Y AVISOS</th>
              <th className="py-3 px-5">4. Índice Viabilidad IA</th>
              <th className="py-3 px-5 text-right">5. Decisión Gerencial</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E5E7] text-xs">
            {displayedProjects.length > 0 ? (
              displayedProjects.map((p) => (
                <tr 
                  key={p.id}
                  className="hover:bg-[#F0F1F3]/40 transition-colors group"
                >
                  {/* ── Col 1: Proyecto + badges de estado ── */}
                  <td className="py-3.5 px-5 align-middle">
                    <p className="font-bold text-[#111F1A] group-hover:text-[#1A4D3E] transition-colors leading-snug">
                      {p.name}
                    </p>
                    <p className="text-[11px] text-[#5A605C] leading-snug mt-0.5">
                      {p.eje} • <span className="font-medium text-[#111F1A]">{p.district || p.distrito}</span> ({p.base || p.base_logistica})
                    </p>

                    {/* Badge: Escenario Gerencial Aplicado */}
                    {p.escenario_aplicado && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-[#1A4D3E] bg-[#E1EEE7] border border-[#C5DACF] px-1.5 py-0.5 rounded">
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        Escenario Gerencial Aplicado
                      </span>
                    )}

                    {/* Badge: Decisión Ratificada (solo si no hay escenario, pero sí aprobación directa) */}
                    {!p.escenario_aplicado && p.decision_aprobada && (
                      <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#5A605C] bg-[#F0F1F3] border border-[#E3E5E7] px-1.5 py-0.5 rounded">
                        <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />
                        Decisión Gerencial Ratificada
                      </span>
                    )}
                  </td>

                  {/* ── Col 2: Stock Almacén P1 (actualizado si hay escenario aplicado) ── */}
                  <td className="py-3.5 px-5 align-middle">
                    <p className="font-semibold text-[#111F1A] leading-snug">
                      {p.escenario_aplicado && (p.excedente_aplicado != null || p.escenario_excedente != null)
                        ? `${Math.round(p.stock_pct ?? p.stock_almacen_pct ?? p.stockP1)}% disponible (+${Math.round(p.excedente_aplicado ?? p.escenario_excedente)}% reasignado)`
                        : (p.stockLabel || `${Math.round(p.stock_pct ?? p.stock_almacen_pct ?? p.stockP1)}% disponible`)}
                    </p>
                    <p className="text-[11px] text-[#5A605C] leading-snug mt-0.5">
                      {p.stockItems}
                    </p>
                  </td>

                  {/* ── Col 3: CLIMA Y AVISOS SENAMHI ── */}
                  <td className="py-3.5 px-5 align-middle">
                    <div className="flex items-center gap-1.5">
                      {getClimateIcon(p.climateSENAMHI)}
                      <span className="font-semibold text-[#111F1A] leading-snug">
                        {p.clima
                          ? `${p.clima.temp_minima_c != null ? `${p.clima.temp_minima_c}°C mín` : 'Temperatura no disponible'} • ${p.clima.precipitacion_mm != null ? `${p.clima.precipitacion_mm} mm` : 'Precipitación no disponible'}`
                          : p.climateSENAMHI}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5A605C] leading-snug mt-0.5 truncate max-w-[240px]">
                      <span className="font-medium text-[#0A3426]">
                        Aviso Nivel {p.clima?.nivel_aviso_senamhi ?? (p.viabilityColor === 'rojo' ? 3 : p.viabilityColor === 'naranja' ? 2 : 0)}
                      </span>
                      {' • '}
                      <span>{p.clima?.fuente || 'Fuente climática no especificada'}</span>
                    </p>
                  </td>

                  {/* ── Col 4: Índice Viabilidad IA (capacidad_segura_pct) ── */}
                  <td className="py-3.5 px-5 align-middle">
                    {renderViabilityBadge(p.capacidad_segura_pct ?? p.viabilityScore ?? p.cumplimiento_ia_pct)}
                  </td>

                  {/* ── Col 5: Decisión Gerencial Dinámica (máximo 2 líneas limpias) + Botón Detalle ── */}
                  <td className="py-3.5 px-5 align-middle text-right">
                    <div className="flex items-center justify-end gap-3">
                      <p 
                        title={p.decision_gerencial || p.decision || p.escenario_resumen}
                        className={`font-semibold text-xs text-right max-w-[290px] line-clamp-2 leading-tight ${
                          p.escenario_aplicado ? 'text-[#1A4D3E]' : 'text-[#111F1A]'
                        }`}
                      >
                        {p.decision_gerencial || p.decision || p.escenario_resumen}
                      </p>
                      <button
                        onClick={() => onOpenDrawer(p)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E3E5E7] text-[#0A3426] text-xs font-semibold hover:bg-[#E8EDE9] transition-colors flex items-center gap-1 shrink-0 shadow-2xs"
                      >
                        Detalle
                        <ChevronRight className="w-3.5 h-3.5 text-[#0A3426]" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#5A605C] text-xs">
                  No hay proyectos que coincidan con la categoría seleccionada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
}
