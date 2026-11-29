import React from 'react';
import { X, AlertTriangle, PackageX, CheckCircle2 } from 'lucide-react';

export default function StockDeficitModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E3E5E7] shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Banner crema ámbar #FFF4E6 con franja izquierda naranja #F67901 */}
        <div className="bg-[#FFF4E6] border-b border-[#F67901]/30 p-4 relative">
          <div className="absolute left-0 top-0 bottom-0 w-[4px] bg-[#F67901]"></div>
          <div className="flex items-start justify-between pl-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-white shadow-2xs flex items-center justify-center">
                <AlertTriangle className="w-4 h-4 text-[#B62F2C]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#111F1A]">
                  Déficit Crítico en Almacenes P1 (2 Insumos)
                </h3>
                <p className="text-xs text-[#D77009]">
                  Desbalance que condiciona el inicio de obras y talleres
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-[#5A605C] hover:text-[#111F1A]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3.5 text-xs text-[#111F1A]">
          {/* Caso 1: Pías */}
          <div className="p-3.5 rounded-xl border border-[#B62F2C]/30 bg-[#FFF4E6]/50 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-[#B62F2C] flex items-center gap-1.5">
                <PackageX className="w-4 h-4 text-[#B62F2C]" />
                1. Cemento Portland Tipo MS • Almacén Pataz (Pías)
              </span>
              <span className="bg-[#B62F2C] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Déficit 35%
              </span>
            </div>
            <p className="text-[11px] text-[#5A605C] leading-relaxed">
              Faltan <strong>80 bolsas de cemento</strong> para continuar el vaciado de 3,200 m en el canal JASS Pías. La vía Chagual-Pías presenta derrumbes activos reportados por SENAMHI.
            </p>
            <div className="pt-2 border-t border-[#F67901]/20 flex justify-between text-[11px]">
              <span className="text-[#5A605C]">Acción:</span>
              <span className="font-bold text-[#D77009]">Reprogramar entrega y flete 14 días</span>
            </div>
          </div>

          {/* Caso 2: Tayabamba */}
          <div className="p-3.5 rounded-xl border border-[#B62F2C]/30 bg-[#FFF4E6]/50 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="font-bold text-[#B62F2C] flex items-center gap-1.5">
                <PackageX className="w-4 h-4 text-[#B62F2C]" />
                2. Sulfato Ferroso en Gotas • Almacén Marañón (Tayabamba)
              </span>
              <span className="bg-[#B62F2C] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Déficit 30%
              </span>
            </div>
            <p className="text-[11px] text-[#5A605C] leading-relaxed">
              Stock actual cubre 210 de 300 niños (&lt;36m). El lote de reposición está en tránsito por la microrred de salud.
            </p>
            <div className="pt-2 border-t border-[#F67901]/20 flex justify-between text-[11px]">
              <span className="text-[#5A605C]">Acción:</span>
              <span className="font-bold text-[#B62F2C]">Filtro preventivo de meta en 205 niños</span>
            </div>
          </div>

          <div className="p-3 bg-[#E1EEE7] rounded-xl text-[#0A3426] text-[11px] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1B6B3A] shrink-0" />
            <span>Órdenes de reposición elevadas automáticamente a Logística SISGEAP ERP.</span>
          </div>
        </div>

        <div className="p-4 bg-[#F0F1F3]/60 border-t border-[#E3E5E7] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold rounded-xl transition-colors"
          >
            Entendido, volver a la plataforma
          </button>
        </div>
      </div>
    </div>
  );
}
