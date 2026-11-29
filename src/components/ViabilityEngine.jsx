import React, { useState } from 'react';
import { 
  CloudSun, 
  CloudRain, 
  Snowflake, 
  Sun, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  ChevronRight, 
  Filter, 
  Warehouse, 
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Sparkles,
  Eye
} from 'lucide-react';

export default function ViabilityEngine({ 
  projects, 
  onSelectProject, 
  onOpenDetailsModal 
}) {
  const [filterViability, setFilterViability] = useState('ALL');

  const filteredProjects = projects.filter(p => {
    if (filterViability === 'VERDE') return p.viabilityColor === 'verde';
    if (filterViability === 'AMBAR') return p.viabilityColor === 'ambar';
    if (filterViability === 'ROJO') return p.viabilityColor === 'rojo';
    return true;
  });

  const getStatusBadge = (color, score) => {
    if (color === 'verde') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#E1EEE7] text-[#1B6B3A] border border-[#C5DACF]">
          <span className="w-2 h-2 rounded-full bg-[#1B6B3A]"></span>
          {score}% · Óptimo
        </span>
      );
    }
    if (color === 'ambar') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/30">
          <span className="w-2 h-2 rounded-full bg-[#F67901]"></span>
          {score}% · Precaución
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#FFF4E6] text-[#B62F2C] border border-[#B62F2C]/30 animate-pulse">
        <span className="w-2 h-2 rounded-full bg-[#B62F2C]"></span>
        {score}% · Riesgo Crítico
      </span>
    );
  };

  const getClimateIcon = (text) => {
    const lower = text.toLowerCase();
    if (lower.includes('helada')) return <Snowflake className="w-4 h-4 text-[#B62F2C] shrink-0" />;
    if (lower.includes('lluvia') || lower.includes('niebla') || lower.includes('tormenta')) 
      return <CloudRain className="w-4 h-4 text-[#D77009] shrink-0" />;
    return <Sun className="w-4 h-4 text-[#1B6B3A] shrink-0" />;
  };

  return (
    <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
      {/* Header of Section */}
      <div className="p-4 sm:p-5 border-b border-[#E3E5E7] flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1A4D3E]"></span>
            <h3 className="text-base font-bold text-[#111F1A]">
              Motor de Viabilidad de Programas
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#E1EEE7] text-[#0A3426]">
              Cruce Clima SENAMHI + Stock Almacenes P1
            </span>
          </div>
          <p className="text-xs text-[#5A605C] mt-1">
            Evaluación multidimensional de lanzamiento para evitar quiebres y pérdidas agronómicas en los 27 proyectos.
          </p>
        </div>

        {/* Viability Filters */}
        <div className="flex items-center gap-1.5 bg-[#F0F1F3] p-1 rounded-lg self-stretch md:self-auto overflow-x-auto">
          <button
            onClick={() => setFilterViability('ALL')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              filterViability === 'ALL'
                ? 'bg-white text-[#111F1A] shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Todos ({projects.length})
          </button>
          <button
            onClick={() => setFilterViability('VERDE')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              filterViability === 'VERDE'
                ? 'bg-[#1B6B3A] text-white shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Viables (≥80%)
          </button>
          <button
            onClick={() => setFilterViability('AMBAR')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              filterViability === 'AMBAR'
                ? 'bg-[#D77009] text-white shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            Precaución (50-79%)
          </button>
          <button
            onClick={() => setFilterViability('ROJO')}
            className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              filterViability === 'ROJO'
                ? 'bg-[#B62F2C] text-white shadow-2xs'
                : 'text-[#5A605C] hover:text-[#111F1A]'
            }`}
          >
            En Riesgo (&lt;50%)
          </button>
        </div>
      </div>

      {/* Interactive Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[980px]">
          <thead>
            <tr className="bg-[#F0F1F3]/60 text-[11px] font-bold uppercase tracking-wider text-[#5A605C] border-b border-[#E3E5E7]">
              <th className="py-3 px-4">Proyecto / Distrito</th>
              <th className="py-3 px-4">Stock Requerido vs. Disponible (P1)</th>
              <th className="py-3 px-4">Pronóstico SENAMHI (30 días)</th>
              <th className="py-3 px-4 text-center">Índice Viabilidad IA</th>
              <th className="py-3 px-4">Recomendación Gerencial Automatizada</th>
              <th className="py-3 px-4 text-center">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3E5E7] text-xs">
            {filteredProjects.map((proj) => {
              const isHighlight = proj.id === 'PRJ-01' || proj.id === 'PRJ-02' || proj.id === 'PRJ-03';
              return (
                <tr 
                  key={proj.id}
                  className={`hover:bg-[#F0F1F3]/40 transition-colors group ${
                    isHighlight ? 'bg-white' : ''
                  }`}
                >
                  {/* Column 1: Proyecto / Distrito */}
                  <td className="py-3.5 px-4 align-top max-w-[230px]">
                    <div className="flex items-start gap-2">
                      <div className="w-2 h-2 rounded-full mt-1.5 shrink-0 bg-[#1A4D3E]"></div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-[#111F1A] group-hover:text-[#1A4D3E] transition-colors leading-snug">
                            {proj.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-[#5A605C] mt-0.5">
                          <span className="font-medium text-[#1A4D3E] bg-[#E1EEE7] px-1.5 py-0.2 rounded text-[10px]">
                            {proj.district}
                          </span>
                          <span>·</span>
                          <span>{proj.baseName}</span>
                        </div>
                        <p className="text-[10px] text-[#68706C] mt-0.5">
                          {proj.beneficiaries}
                        </p>
                      </div>
                    </div>
                  </td>

                  {/* Column 2: Stock Almacén P1 */}
                  <td className="py-3.5 px-4 align-top max-w-[210px]">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-[#111F1A] text-[11px]">
                          {proj.stockStatusLabel}
                        </span>
                        <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                          proj.stockPercent >= 100
                            ? 'bg-[#E1EEE7] text-[#1B6B3A]'
                            : proj.stockPercent >= 70
                            ? 'bg-[#FFF4E6] text-[#D77009]'
                            : 'bg-[#FFF4E6] text-[#B62F2C]'
                        }`}>
                          {proj.stockSurplusDeficit}
                        </span>
                      </div>
                      
                      {/* Stock bar */}
                      <div className="w-full bg-[#E8EDE9] h-2 rounded-full overflow-hidden mb-1">
                        <div
                          className={`h-full rounded-full transition-all ${
                            proj.stockPercent >= 100
                              ? 'bg-[#1B6B3A]'
                              : proj.stockPercent >= 70
                              ? 'bg-[#F67901]'
                              : 'bg-[#B62F2C]'
                          }`}
                          style={{ width: `${Math.min(100, proj.stockPercent)}%` }}
                        ></div>
                      </div>

                      <p className="text-[11px] text-[#5A605C] leading-tight">
                        {proj.stockDetail}
                      </p>
                    </div>
                  </td>

                  {/* Column 3: Clima SENAMHI */}
                  <td className="py-3.5 px-4 align-top max-w-[200px]">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5">
                        {getClimateIcon(proj.climateForecast)}
                        <span className="font-semibold text-[#111F1A] text-[11px] leading-tight">
                          {proj.climateForecast}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#5A605C] leading-snug">
                        {proj.climateDetail}
                      </p>
                    </div>
                  </td>

                  {/* Column 4: Viabilidad IA */}
                  <td className="py-3.5 px-4 align-top text-center whitespace-nowrap">
                    <div className="inline-flex flex-col items-center">
                      {getStatusBadge(proj.viabilityColor, proj.viabilityScore)}
                      <span className="text-[10px] text-[#5A605C] mt-1 font-mono">
                        Histórico: {proj.historicalComplianceZone}%
                      </span>
                    </div>
                  </td>

                  {/* Column 5: Recomendación Gerencial */}
                  <td className="py-3.5 px-4 align-top max-w-[260px]">
                    <div className={`p-2.5 rounded-lg border text-[11px] ${
                      proj.viabilityColor === 'verde'
                        ? 'bg-[#E1EEE7]/40 border-[#C5DACF] text-[#0A3426]'
                        : proj.viabilityColor === 'ambar'
                        ? 'bg-[#FFF4E6] border-[#F67901]/30 text-[#111F1A]'
                        : 'bg-[#FFF4E6] border-[#B62F2C]/40 text-[#111F1A]'
                    }`}>
                      <p className={`font-bold uppercase tracking-wide leading-tight ${
                        proj.viabilityColor === 'verde'
                          ? 'text-[#1B6B3A]'
                          : proj.viabilityColor === 'ambar'
                          ? 'text-[#D77009]'
                          : 'text-[#B62F2C]'
                      }`}>
                        {proj.recommendationAction}
                      </p>
                      <p className="text-[10px] text-[#5A605C] mt-1 line-clamp-2 leading-relaxed">
                        {proj.recommendationDetail}
                      </p>
                    </div>
                  </td>

                  {/* Column 6: Acciones */}
                  <td className="py-3.5 px-4 align-middle text-center whitespace-nowrap">
                    <div className="flex flex-col gap-1 items-center">
                      <button
                        onClick={() => onSelectProject(proj)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A4D3E] bg-[#E1EEE7] hover:bg-[#C5DACF] px-2.5 py-1 rounded-md transition-colors"
                        title="Ver validación técnica de metas"
                      >
                        Validar Meta
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onOpenDetailsModal(proj)}
                        className="inline-flex items-center gap-1 text-[10px] text-[#5A605C] hover:text-[#111F1A] px-2 py-0.5 rounded"
                      >
                        <Eye className="w-3 h-3" />
                        Ver Insumos P1
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Footer of Table */}
      <div className="p-3 bg-[#F0F1F3]/50 border-t border-[#E3E5E7] flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A605C]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1B6B3A]"></span>
            Viabilidad &gt;80%: Autorizado para lanzamiento
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D77009]"></span>
            50-79%: Reprogramar o condicionar
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B62F2C]"></span>
            &lt;50%: Bloqueo preventivo de desembolso
          </span>
        </div>
        <p className="text-[11px] font-medium text-[#0A3426]">
          Mostrando {filteredProjects.length} de {projects.length} proyectos monitoreados
        </p>
      </div>
    </div>
  );
}
