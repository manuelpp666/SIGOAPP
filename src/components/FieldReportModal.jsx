import React, { useState } from 'react';
import { X, Send, Boxes, TrendingUp, AlertCircle, Sparkles } from 'lucide-react';

export default function FieldReportModal({
  isOpen,
  onClose,
  projects = [],
  onSubmit
}) {
  if (!isOpen) return null;

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id || 'PRJ-01');
  const selectedProj = projects.find(p => p.id === selectedProjectId) || projects[0] || {};

  const [metaDeclarada, setMetaDeclarada] = useState(selectedProj.declared || 100);
  const [stockPct, setStockPct] = useState(selectedProj.stockP1 || 85);
  const [gastoPct, setGastoPct] = useState(selectedProj.ejecucion_gasto_pct || 70);
  const [notas, setNotas] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Al cambiar de proyecto en el select, inicializar con sus valores
  const handleProjectChange = (e) => {
    const pId = e.target.value;
    setSelectedProjectId(pId);
    const p = projects.find(item => item.id === pId);
    if (p) {
      setMetaDeclarada(p.declared || 100);
      setStockPct(p.stockP1 || 85);
      setGastoPct(p.ejecucion_gasto_pct || 70);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({
        proyecto_id: selectedProjectId,
        proyecto_poa: selectedProj.proyecto_poa || selectedProj.name,
        meta_declarada: parseFloat(metaDeclarada),
        stock_almacen_pct: parseFloat(stockPct),
        ejecucion_gasto_pct: parseFloat(gastoPct),
        base_logistica: selectedProj.base_logistica || selectedProj.base,
        distrito: selectedProj.distrito || selectedProj.district,
        piso_ecologico: selectedProj.piso_ecologico,
        eje_estrategico: selectedProj.eje_estrategico || selectedProj.eje,
        notas: notas
      });
      onClose();
    } catch (err) {
      console.error('Error al registrar reporte de campo:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 select-none">
      {/* Backdrop */}
      <div 
        onClick={onClose}
        className="absolute inset-0 bg-black/40 backdrop-blur-2xs transition-opacity duration-200"
      ></div>

      {/* Modal Card */}
      <div className="relative w-full max-w-lg bg-white rounded-2xl border border-[#E3E5E7] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-[#1A4D3E] text-white flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-[#E1EEE7] text-[#0A3426] px-2 py-0.5 rounded">
                App Campo P1
              </span>
              <span className="text-xs text-[#E7FFFB]">Sincronización en Vivo</span>
            </div>
            <h3 className="text-base font-bold text-white mt-1">
              Registrar Reporte de Campo
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs text-[#111F1A]">
          
          {/* Selector de Proyecto */}
          <div>
            <label className="block font-bold text-[#111F1A] mb-1.5">
              Proyecto del POA 2026:
            </label>
            <select
              value={selectedProjectId}
              onChange={handleProjectChange}
              className="w-full h-10 px-3 text-xs font-semibold bg-[#F0F1F3]/50 border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E] text-[#111F1A]"
            >
              {projects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.id} • {p.name} ({p.base || p.base_logistica})
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#5A605C] mt-1">
              Eje: <span className="font-semibold text-[#111F1A]">{selectedProj.eje}</span> • Distrito: <span className="font-semibold text-[#111F1A]">{selectedProj.district || selectedProj.distrito}</span>
            </p>
          </div>

          {/* Grid de 2 columnas: Meta Declarada y Stock Almacén */}
          <div className="grid grid-cols-2 gap-4">
            
            {/* Meta Declarada */}
            <div className="p-3 bg-[#F0F1F3]/40 border border-[#E3E5E7] rounded-xl space-y-1.5">
              <label className="block font-bold text-[#111F1A] flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#1A4D3E]" />
                Meta Reportada:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  step="any"
                  min="1"
                  required
                  value={metaDeclarada}
                  onChange={(e) => setMetaDeclarada(e.target.value)}
                  className="w-full h-9 px-3 font-bold text-sm bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E]"
                />
                <span className="text-xs font-semibold text-[#5A605C] whitespace-nowrap">
                  {selectedProj.unit || 'uds'}
                </span>
              </div>
              <p className="text-[10px] text-[#5A605C]">Avance físico en campo</p>
            </div>

            {/* Stock Almacén P1 */}
            <div className="p-3 bg-[#F0F1F3]/40 border border-[#E3E5E7] rounded-xl space-y-1.5">
              <label className="block font-bold text-[#111F1A] flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-[#1A4D3E]" />
                Stock Almacén P1 (%):
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  max="150"
                  required
                  value={stockPct}
                  onChange={(e) => setStockPct(e.target.value)}
                  className="w-full h-9 px-3 font-bold text-sm bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E]"
                />
                <span className="text-xs font-semibold text-[#5A605C]">%</span>
              </div>
              <p className="text-[10px] text-[#5A605C]">Disponibilidad física real</p>
            </div>

          </div>

          {/* Ejecución de Gasto Contable SISGEAP */}
          <div>
            <label className="block font-bold text-[#111F1A] mb-1">
              Ejecución Presupuestal SISGEAP (%):
            </label>
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="100"
                value={gastoPct}
                onChange={(e) => setGastoPct(e.target.value)}
                className="flex-1 accent-[#1A4D3E]"
              />
              <span className="font-bold text-xs px-2 py-1 bg-[#F0F1F3] rounded border border-[#E3E5E7] w-12 text-center">
                {gastoPct}%
              </span>
            </div>
          </div>

          {/* Notas de campo */}
          <div>
            <label className="block font-bold text-[#111F1A] mb-1">
              Observaciones del Supervisor de Campo:
            </label>
            <textarea
              rows={2}
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              placeholder="Ej. Lluvias moderadas en el tramo; stock de semillas verificado en almacén comunal..."
              className="w-full p-2.5 bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E] text-xs resize-none"
            />
          </div>

          {/* Alerta informativa de inferencia */}
          <div className="p-3 bg-[#FFF4E6] border-l-4 border-[#F67901] rounded-r-lg text-[11px] text-[#111F1A] flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-[#D77009] shrink-0 mt-0.5" />
            <p>
              Al registrar, el sistema cruzará el avance reportado con el clima oficial en tiempo real para calcular la capacidad segura y alertar sobre posibles sobrestimaciones.
            </p>
          </div>

          {/* Botones de acción */}
          <div className="pt-2 border-t border-[#E3E5E7] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-[#5A605C] hover:text-[#111F1A] rounded-lg border border-[#E3E5E7] bg-white transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-[#1A4D3E] hover:bg-[#0A3426] rounded-lg transition-all shadow-sm flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Evaluando en IA...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#E7FFFB]" />
                  <span>Sincronizar y Auditar con IA</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
}
