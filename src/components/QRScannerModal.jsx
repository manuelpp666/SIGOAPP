import React, { useState } from 'react';
import { X, QrCode, CheckCircle2, Warehouse, Search, ArrowRight } from 'lucide-react';

export default function QRScannerModal({ isOpen, onClose, onSelectProjectById }) {
  const [scannedResult, setScannedResult] = useState(null);
  const [isSimulatingScan, setIsSimulatingScan] = useState(false);

  if (!isOpen) return null;

  const mockQRs = [
    { code: 'QR-P1-PRJ01', label: 'Siembra Papa Nativa Chugay (Lavasen)', projectId: 'PRJ-01' },
    { code: 'QR-P1-PRJ02', label: 'Riego Palta Chuquitambo (Marañón)', projectId: 'PRJ-02' },
    { code: 'QR-P1-PRJ03', label: 'Mejoramiento Canal JASS Pías (Pataz)', projectId: 'PRJ-03' },
    { code: 'QR-P1-WH-LAV', label: 'Almacén Central Lavasen (Stock Físico)', projectId: 'PRJ-05' }
  ];

  const handleSimulateScan = (qr) => {
    setIsSimulatingScan(true);
    setTimeout(() => {
      setIsSimulatingScan(false);
      setScannedResult(qr);
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full border border-[#E3E5E7] shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="bg-[#1A4D3E] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="w-5 h-5 text-[#E7FFFB]" />
            <h3 className="text-sm font-bold text-white">
              Escanear Código QR · App Offline P1
            </h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#111F1A]">
          {/* Simulated Scanner viewfinder */}
          <div className="bg-[#F0F1F3] rounded-xl p-6 border-2 border-dashed border-[#1A4D3E]/40 text-center relative overflow-hidden">
            <div className="w-28 h-28 mx-auto border-2 border-[#1A4D3E] rounded-xl flex items-center justify-center relative">
              <QrCode className="w-16 h-16 text-[#1A4D3E]/60 animate-pulse" />
              {/* Laser scanner line */}
              <div className="absolute left-0 right-0 h-0.5 bg-[#B62F2C] top-1/2 -translate-y-1/2 shadow-xs"></div>
            </div>
            <p className="text-xs text-[#5A605C] mt-3 font-medium">
              Apunte la cámara de la tablet/móvil hacia el marbete de saco, tubería o guía de remisión P1.
            </p>
          </div>

          {/* Quick simulation buttons */}
          <div>
            <p className="text-[11px] font-bold text-[#5A605C] uppercase tracking-wider mb-2">
              Códigos de Prueba Rápidos (Simulación Demo):
            </p>
            <div className="space-y-1.5">
              {mockQRs.map((qr) => (
                <button
                  key={qr.code}
                  onClick={() => handleSimulateScan(qr)}
                  className="w-full p-2.5 rounded-lg border border-[#E3E5E7] hover:border-[#1A4D3E] hover:bg-[#E1EEE7]/30 text-left flex items-center justify-between transition-colors"
                >
                  <div>
                    <span className="font-mono text-[10px] text-[#1A4D3E] font-bold block">{qr.code}</span>
                    <span className="text-xs font-semibold text-[#111F1A]">{qr.label}</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#5A605C]" />
                </button>
              ))}
            </div>
          </div>

          {scannedResult && (
            <div className="p-3 bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-xl space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#0A3426]">
                <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
                ¡Código QR Verificado por App P1!
              </div>
              <p className="text-[11px] text-[#0A3426]">
                Vinculado a: <strong>{scannedResult.label}</strong>
              </p>
              <button
                onClick={() => {
                  onSelectProjectById(scannedResult.projectId);
                  onClose();
                }}
                className="w-full py-2 bg-[#1A4D3E] hover:bg-[#0A3426] text-white rounded-lg text-xs font-bold transition-colors"
              >
                Abrir Ficha de Monitoreo
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
