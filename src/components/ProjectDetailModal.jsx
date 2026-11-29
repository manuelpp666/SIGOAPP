import React from 'react';
import { 
  X, 
  Warehouse, 
  CloudSun, 
  AlertTriangle, 
  CheckCircle2, 
  DollarSign, 
  TrendingUp, 
  Calendar, 
  MapPin, 
  ShieldCheck,
  Boxes
} from 'lucide-react';

export default function ProjectDetailModal({ project, onClose, onValidateNow }) {
  if (!project) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-[#E3E5E7] shadow-xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-[#1A4D3E] text-white p-5 flex items-start justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider bg-white/15 text-[#E7FFFB] px-2 py-0.5 rounded">
                Diagnóstico Bio-Climático y Logístico P1
              </span>
              <span className="text-xs text-[#E7FFFB] font-medium">
                {project.id}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white">
              {project.name}
            </h3>
            <p className="text-xs text-[#E7FFFB] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#E7FFFB]" />
              Distrito de {project.district} · {project.baseName}
            </p>
          </div>

          <button 
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-5 text-xs text-[#111F1A]">
          {/* Key Indicators Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-2.5 rounded-xl bg-[#F0F1F3] border border-[#E3E5E7]">
              <span className="text-[10px] text-[#5A605C] font-semibold block">Viabilidad IA</span>
              <span className={`text-xl font-black block mt-0.5 ${
                project.viabilityColor === 'verde'
                  ? 'text-[#1B6B3A]'
                  : project.viabilityColor === 'ambar'
                  ? 'text-[#D77009]'
                  : 'text-[#B62F2C]'
              }`}>
                {project.viabilityScore}%
              </span>
              <span className="text-[10px] text-[#5A605C] capitalize">{project.viabilityColor}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F0F1F3] border border-[#E3E5E7]">
              <span className="text-[10px] text-[#5A605C] font-semibold block">Stock Almacén P1</span>
              <span className="text-xl font-black text-[#1A4D3E] block mt-0.5">
                {project.stockPercent}%
              </span>
              <span className="text-[10px] text-[#5A605C]">Cobertura</span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F0F1F3] border border-[#E3E5E7]">
              <span className="text-[10px] text-[#5A605C] font-semibold block">Desvío de Meta</span>
              <span className={`text-xl font-black block mt-0.5 ${
                project.deviation > 15 ? 'text-[#B62F2C]' : 'text-[#1B6B3A]'
              }`}>
                {project.deviation}%
              </span>
              <span className="text-[10px] text-[#5A605C]">Campo vs Seguro</span>
            </div>

            <div className="p-2.5 rounded-xl bg-[#F0F1F3] border border-[#E3E5E7]">
              <span className="text-[10px] text-[#5A605C] font-semibold block">Presupuesto POA</span>
              <span className="text-xl font-black text-[#111F1A] block mt-0.5">
                S/. {(project.budgetPOA / 1000).toFixed(0)}k
              </span>
              <span className="text-[10px] text-[#5A605C]">{project.budgetSpent}% Ejecutado</span>
            </div>
          </div>

          {/* Logistics & SENAMHI Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Logística P1 */}
            <div className="p-3.5 bg-white border border-[#E3E5E7] rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#1A4D3E]">
                <Boxes className="w-4 h-4 text-[#1A4D3E]" />
                Disponibilidad en Almacén P1:
              </div>
              <p className="text-xs font-semibold text-[#111F1A]">
                {project.stockStatusLabel} ({project.stockSurplusDeficit})
              </p>
              <p className="text-[11px] text-[#5A605C] leading-relaxed">
                {project.stockDetail}
              </p>
              <div className="mt-2 text-[10px] bg-[#E8EDE9] p-2 rounded-lg text-[#0A3426] flex items-center justify-between">
                <span>Inventario físico auditado:</span>
                <span className="font-bold">App Offline P1</span>
              </div>
            </div>

            {/* Clima SENAMHI */}
            <div className="p-3.5 bg-white border border-[#E3E5E7] rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#111F1A]">
                <CloudSun className="w-4 h-4 text-[#1A4D3E]" />
                Pronóstico SENAMHI PISCO (30 días):
              </div>
              <p className="text-xs font-semibold text-[#B62F2C]">
                {project.climateForecast}
              </p>
              <p className="text-[11px] text-[#5A605C] leading-relaxed">
                {project.climateDetail}
              </p>
              <div className="mt-2 text-[10px] bg-[#FFF4E6] p-2 rounded-lg text-[#D77009] flex items-center justify-between">
                <span>Riesgo meteorológico:</span>
                <span className="font-bold">{project.climateRiskLevel}</span>
              </div>
            </div>
          </div>

          {/* Gerencial Recommendation box */}
          <div className={`p-4 rounded-xl border ${
            project.viabilityColor === 'verde'
              ? 'bg-[#E1EEE7] border-[#C5DACF] text-[#0A3426]'
              : project.viabilityColor === 'ambar'
              ? 'bg-[#FFF4E6] border-[#F67901]/40 text-[#111F1A]'
              : 'bg-[#FFF4E6] border-[#B62F2C]/40 text-[#111F1A]'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider block mb-1">
              Directriz Automatizada del Motor de Decisiones:
            </span>
            <p className="text-xs font-bold leading-snug">
              {project.recommendationAction}
            </p>
            <p className="text-[11px] text-[#5A605C] mt-1.5 leading-relaxed">
              {project.recommendationDetail}
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#F0F1F3]/60 border-t border-[#E3E5E7] flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-[#5A605C] hover:text-[#111F1A] bg-white border border-[#E3E5E7] rounded-xl transition-colors"
          >
            Cerrar
          </button>
          <button
            onClick={() => {
              onClose();
              onValidateNow(project);
            }}
            className="px-4 py-2 text-xs font-bold text-white bg-[#1A4D3E] hover:bg-[#0A3426] rounded-xl transition-colors flex items-center gap-1.5"
          >
            <ShieldCheck className="w-4 h-4 text-[#E7FFFB]" />
            Abrir en Filtro de 3 Niveles
          </button>
        </div>
      </div>
    </div>
  );
}
