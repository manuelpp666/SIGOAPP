import React from 'react';
import { X, AlertTriangle, PackageX, Truck, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';

export default function AlertDetailModal({ isOpen, onClose, onResolveAlert }) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full border border-[#E3E5E7] shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Banner with exact palette: Crema ámbar #FFF4E6, franja naranja #F67901, rojo #B62F2C */}
        <div className="bg-[#FFF4E6] border-b border-[#F67901]/40 p-4 relative">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#F67901]"></div>
          <div className="flex items-start justify-between pl-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white shadow-2xs flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-[#B62F2C]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#111F1A]">
                  Desbalance de Inventario y Alertas Críticas (2)
                </h3>
                <p className="text-xs text-[#D77009] font-medium">
                  Riesgo de paralización en obras comunales por quiebre de stock
                </p>
              </div>
            </div>
            <button onClick={onClose} className="text-[#5A605C] hover:text-[#111F1A]">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#111F1A]">
          {/* Incident 1 */}
          <div className="p-3.5 rounded-xl border border-[#B62F2C]/30 bg-[#FFF4E6]/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#B62F2C] text-xs flex items-center gap-1.5">
                <PackageX className="w-4 h-4 text-[#B62F2C]" />
                1. Cemento Portland Tipo MS · Almacén Pataz
              </span>
              <span className="bg-[#B62F2C] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Déficit 35%
              </span>
            </div>
            <p className="text-[11px] text-[#5A605C] leading-relaxed">
              Faltan <strong>80 bolsas de cemento</strong> para continuar el vaciado de 3,200 m en el canal JASS Pías. La vía Chagual-Pías reporta derrumbes por lluvias según SENAMHI.
            </p>
            <div className="pt-2 border-t border-[#F67901]/20 flex items-center justify-between text-[11px]">
              <span className="text-[#5A605C]">Acción recomendada:</span>
              <span className="font-bold text-[#D77009]">Reprogramar fase de vaciado 14 días</span>
            </div>
          </div>

          {/* Incident 2 */}
          <div className="p-3.5 rounded-xl border border-[#B62F2C]/30 bg-[#FFF4E6]/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#B62F2C] text-xs flex items-center gap-1.5">
                <PackageX className="w-4 h-4 text-[#B62F2C]" />
                2. Bioinsecticida Orgánico · Almacén Marañón
              </span>
              <span className="bg-[#B62F2C] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                Quiebre 55%
              </span>
            </div>
            <p className="text-[11px] text-[#5A605C] leading-relaxed">
              Stock actual: 15 L vs. Requerido: 60 L para 75 productores de Quinua en Tayabamba. Humedad relativa alta (88%) favorece mildiú.
            </p>
            <div className="pt-2 border-t border-[#F67901]/20 flex items-center justify-between text-[11px]">
              <span className="text-[#5A605C]">Acción recomendada:</span>
              <span className="font-bold text-[#B62F2C]">Bloquear compromiso comercial hasta compra</span>
            </div>
          </div>

          <div className="p-3 bg-[#E1EEE7] rounded-xl text-[#0A3426] text-[11px] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#1B6B3A] shrink-0" />
            <span>Las órdenes de reposición ya fueron elevadas automáticamente a Logística SISGEAP ERP.</span>
          </div>
        </div>

        <div className="p-4 bg-[#F0F1F3]/60 border-t border-[#E3E5E7] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold rounded-xl transition-colors"
          >
            Entendido, continuar en el tablero
          </button>
        </div>
      </div>
    </div>
  );
}
