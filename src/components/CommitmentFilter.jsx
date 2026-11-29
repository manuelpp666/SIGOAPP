import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  CheckCircle2, 
  AlertTriangle, 
  Sliders, 
  ShieldCheck, 
  FileCheck, 
  Sparkles,
  ArrowRight,
  TrendingDown,
  Info,
  Layers,
  Award
} from 'lucide-react';

export default function CommitmentFilter({ 
  projects, 
  selectedProject, 
  setSelectedProject, 
  onApproveProject 
}) {
  // If no project selected, select the first one with deviation > 15% (Caso 1: Chugay)
  const currentProject = selectedProject || projects.find(p => p.deviation > 15) || projects[0];

  const [adjustedSafeMeta, setAdjustedSafeMeta] = useState(currentProject.metaSafeConfirmed);
  const [technicalNote, setTechnicalNote] = useState(
    'Ajuste técnico validado según curva agroclimática SENAMHI y stock auditado en almacén P1. Garantiza 100% cumplimiento de ventas comunales.'
  );
  const [isApproving, setIsApproving] = useState(false);
  const [approvalSuccess, setApprovalSuccess] = useState(false);

  useEffect(() => {
    if (currentProject) {
      setAdjustedSafeMeta(currentProject.metaSafeConfirmed);
      setApprovalSuccess(currentProject.statusVerification === 'APROBADO_MPOWR');
    }
  }, [currentProject]);

  const handleApprove = () => {
    setIsApproving(true);
    setTimeout(() => {
      setIsApproving(false);
      setApprovalSuccess(true);
      onApproveProject(currentProject.id, adjustedSafeMeta, technicalNote);
    }, 700);
  };

  // Desviación calculada en tiempo real
  const currentDeviation = ((currentProject.metaDeclared - adjustedSafeMeta) / currentProject.metaDeclared * 100).toFixed(1);

  // Projects list for comparison chart (show first 5 or active ones)
  const chartProjects = projects.slice(0, 6);

  return (
    <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-[#E3E5E7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1A4D3E]"></span>
            <h3 className="text-base font-bold text-[#111F1A]">
              Filtro de 3 Niveles para Compromisos Gerenciales
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#E8EDE9] text-[#0A3426]">
              Meta Declarada vs. Modelo IA vs. Capacidad Segura
            </span>
          </div>
          <p className="text-xs text-[#5A605C] mt-1">
            Garantiza que ningún compromiso contractual con mineras, agroexportadoras o JASS exceda la capacidad técnica real.
          </p>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-3 text-xs bg-[#F0F1F3] px-3 py-1.5 rounded-lg">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#A0AEC0]"></span>
            <span className="text-[#5A605C] font-medium">1. Declarada (Campo)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#F67901]"></span>
            <span className="text-[#5A605C] font-medium">2. Modelo IA</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-[#1A4D3E]"></span>
            <span className="text-[#0A3426] font-bold">3. Capacidad Segura</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E3E5E7]">
        {/* Left Column: Grouped Bar Chart (7 cols) */}
        <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A605C]">
                Comparativo de Cartera Seleccionada (Muestra POA)
              </h4>
              <span className="text-[11px] text-[#1A4D3E] font-semibold bg-[#E1EEE7] px-2 py-0.5 rounded">
                Tolerancia Máx: 15% Desvío
              </span>
            </div>

            {/* Custom Interactive SVG/HTML Grouped Bar Chart */}
            <div className="space-y-4">
              {chartProjects.map((p) => {
                const isSelected = p.id === currentProject.id;
                const maxVal = Math.max(p.metaDeclared, 1);
                const wDeclared = 100;
                const wIA = Math.min(100, Math.round((p.metaEstimatedIA / maxVal) * 100));
                const wSafe = Math.min(100, Math.round((p.metaSafeConfirmed / maxVal) * 100));
                const hasHighDeviation = p.deviation > 15;

                return (
                  <div 
                    key={p.id}
                    onClick={() => setSelectedProject(p)}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                      isSelected 
                        ? 'bg-[#E1EEE7]/40 border-[#1A4D3E] shadow-2xs' 
                        : 'border-[#E3E5E7] hover:border-[#1A4D3E]/50 hover:bg-[#F0F1F3]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${isSelected ? 'bg-[#1A4D3E]' : 'bg-[#C5DACF]'}`}></span>
                        <span className="font-bold text-[#111F1A]">{p.shortName}</span>
                        <span className="text-[10px] text-[#5A605C] bg-white border border-[#E3E5E7] px-1.5 py-0.2 rounded">
                          {p.district}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 font-mono text-[11px]">
                        <span className={`px-1.5 py-0.2 rounded font-bold ${
                          hasHighDeviation 
                            ? 'bg-[#FFF4E6] text-[#B62F2C]' 
                            : 'bg-[#E1EEE7] text-[#1B6B3A]'
                        }`}>
                          Desvío: {p.deviation}%
                        </span>
                        {p.statusVerification === 'APROBADO_MPOWR' && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-[#1B6B3A] font-semibold">
                            <CheckCircle2 className="w-3 h-3" /> Auditado
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Grouped 3 bars stacked vertically for readability */}
                    <div className="space-y-1">
                      {/* Bar 1: Declarada */}
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[10px] text-[#5A605C] shrink-0">Declarada:</span>
                        <div className="flex-1 bg-[#F0F1F3] h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-[#A0AEC0] h-full rounded-full"
                            style={{ width: `${wDeclared}%` }}
                          ></div>
                        </div>
                        <span className="w-16 text-right text-[10px] font-semibold text-[#5A605C]">
                          {p.metaDeclared.toLocaleString('es-PE')} {p.unit.split(' ')[0]}
                        </span>
                      </div>

                      {/* Bar 2: Modelo IA */}
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[10px] text-[#F67901] font-semibold shrink-0">Estimado IA:</span>
                        <div className="flex-1 bg-[#F0F1F3] h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-[#F67901] h-full rounded-full transition-all"
                            style={{ width: `${wIA}%` }}
                          ></div>
                        </div>
                        <span className="w-16 text-right text-[10px] font-bold text-[#D77009]">
                          {p.metaEstimatedIA.toLocaleString('es-PE')} {p.unit.split(' ')[0]}
                        </span>
                      </div>

                      {/* Bar 3: Capacidad Segura */}
                      <div className="flex items-center gap-2">
                        <span className="w-20 text-[10px] text-[#1A4D3E] font-bold shrink-0">Meta Segura:</span>
                        <div className="flex-1 bg-[#F0F1F3] h-2.5 rounded-full overflow-hidden">
                          <div 
                            className="bg-[#1A4D3E] h-full rounded-full transition-all"
                            style={{ width: `${wSafe}%` }}
                          ></div>
                        </div>
                        <span className="w-16 text-right text-[10px] font-extrabold text-[#1A4D3E]">
                          {p.metaSafeConfirmed.toLocaleString('es-PE')} {p.unit.split(' ')[0]}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="text-[11px] text-[#5A605C] mt-3 italic">
            * Selecciona cualquier proyecto de la lista para cargarlo en el panel de validación técnica de la derecha.
          </p>
        </div>

        {/* Right Column: Panel Interactivo de Validación Técnica (5 cols) */}
        <div className="lg:col-span-5 p-4 sm:p-5 bg-[#F0F1F3]/30 flex flex-col justify-between">
          <div className="space-y-4">
            {/* Title & badge */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                  Panel de Validación Técnica
                </span>
                <h4 className="text-sm font-bold text-[#111F1A] mt-1 leading-snug">
                  {currentProject.name}
                </h4>
                <p className="text-xs text-[#5A605C]">
                  {currentProject.district} · {currentProject.baseName}
                </p>
              </div>

              {currentProject.deviation > 15 ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#B62F2C] bg-[#FFF4E6] border border-[#B62F2C]/30 px-2 py-0.5 rounded-full shrink-0">
                  <AlertTriangle className="w-3.5 h-3.5 text-[#B62F2C]" />
                  Desvío &gt; 15%
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1B6B3A] bg-[#E1EEE7] border border-[#1B6B3A]/30 px-2 py-0.5 rounded-full shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#1B6B3A]" />
                  Margen Seguro
                </span>
              )}
            </div>

            {/* 3 Metrics Cards */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="bg-white border border-[#E3E5E7] p-2.5 rounded-xl shadow-2xs">
                <span className="text-[10px] font-semibold text-[#5A605C] block">1. En Campo</span>
                <span className="text-base font-extrabold text-[#5A605C] block mt-0.5">
                  {currentProject.metaDeclared}
                </span>
                <span className="text-[9px] text-[#68706C]">{currentProject.unit}</span>
              </div>

              <div className="bg-[#FFF4E6] border border-[#F67901]/40 p-2.5 rounded-xl shadow-2xs">
                <span className="text-[10px] font-semibold text-[#D77009] block">2. Modelo IA</span>
                <span className="text-base font-extrabold text-[#D77009] block mt-0.5">
                  {currentProject.metaEstimatedIA}
                </span>
                <span className="text-[9px] text-[#D77009]">{currentProject.unit}</span>
              </div>

              <div className="bg-[#1A4D3E] text-white p-2.5 rounded-xl shadow-2xs">
                <span className="text-[10px] font-semibold text-[#E7FFFB] block">3. Segura Final</span>
                <span className="text-base font-extrabold text-white block mt-0.5">
                  {adjustedSafeMeta}
                </span>
                <span className="text-[9px] text-[#E7FFFB]">{currentProject.unit}</span>
              </div>
            </div>

            {/* Interactive Slider for Safe Capacity Adjustment */}
            <div className="bg-white border border-[#E3E5E7] p-3.5 rounded-xl space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="safeSlider" className="font-bold text-[#111F1A]">
                  Ajustar Capacidad Segura de Compromiso:
                </label>
                <span className="font-extrabold text-[#1A4D3E] text-sm">
                  {adjustedSafeMeta} {currentProject.unit}
                </span>
              </div>
              <input
                id="safeSlider"
                type="range"
                min={Math.round(currentProject.metaEstimatedIA * 0.7)}
                max={Math.round(currentProject.metaDeclared)}
                step={1}
                value={adjustedSafeMeta}
                onChange={(e) => {
                  setAdjustedSafeMeta(Number(e.target.value));
                  setApprovalSuccess(false);
                }}
                className="w-full accent-[#1A4D3E] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#5A605C]">
                <span>Piso conservador: {Math.round(currentProject.metaEstimatedIA * 0.7)}</span>
                <span className="font-semibold text-[#D77009]">IA: {currentProject.metaEstimatedIA}</span>
                <span>Tope campo: {currentProject.metaDeclared}</span>
              </div>
            </div>

            {/* Diagnostic Alert Box */}
            <div className={`p-3 rounded-xl border text-xs ${
              currentDeviation > 15
                ? 'bg-[#FFF4E6] border-[#F67901]/40 text-[#111F1A]'
                : 'bg-[#E1EEE7] border-[#C5DACF] text-[#0A3426]'
            }`}>
              <div className="flex items-start gap-2">
                <Info className={`w-4 h-4 mt-0.5 shrink-0 ${currentDeviation > 15 ? 'text-[#D77009]' : 'text-[#1B6B3A]'}`} />
                <div className="space-y-1">
                  <p className="font-bold">
                    {currentDeviation > 15 
                      ? `Desvío crítico de ${currentDeviation}% respecto a lo prometido en campo.` 
                      : `Desvío controlado de ${currentDeviation}%. Dentro de límites aceptables.`}
                  </p>
                  <p className="text-[11px] text-[#5A605C] leading-snug">
                    {currentProject.recommendationDetail}
                  </p>
                </div>
              </div>
            </div>

            {/* Technical Validation Memo */}
            <div>
              <label className="block text-[11px] font-bold text-[#5A605C] mb-1">
                Dictamen del Coordinador de Zona / Gerencia:
              </label>
              <textarea
                rows={2}
                value={technicalNote}
                onChange={(e) => setTechnicalNote(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E] text-[#111F1A]"
                placeholder="Ingresar sustento de validación técnica..."
              />
            </div>
          </div>

          {/* Action Button & Status Feedback */}
          <div className="mt-4 pt-3 border-t border-[#E3E5E7] space-y-2">
            {approvalSuccess ? (
              <div className="bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0A3426]">
                      ¡Meta Segura Aprobada y Auditada!
                    </p>
                    <p className="text-[10px] text-[#1B6B3A]">
                      Certificado MPOWR Envision POA-2026 emitido y sincronizado.
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#0A3426] bg-white px-2 py-1 rounded border border-[#C5DACF] font-bold">
                  AUD-2026-OK
                </span>
              </div>
            ) : (
              <button
                onClick={handleApprove}
                disabled={isApproving}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all ${
                  isApproving
                    ? 'bg-[#E8EDE9] text-[#5A605C] cursor-wait'
                    : 'bg-[#1A4D3E] hover:bg-[#0A3426] text-white active:scale-98'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#E7FFFB]" />
                {isApproving 
                  ? 'Registrando en  ...' 
                  : 'Aprobar Meta Segura para Comité y MPOWR Envision'}
              </button>
            )}

            <div className="flex items-center justify-between text-[10px] text-[#5A605C] px-1">
              <span>Soporte COBIT MEA01 / OETI 2</span>
              <span>Integración SISGEAP Contable Activa</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
