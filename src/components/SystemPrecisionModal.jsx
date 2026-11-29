import React, { useEffect, useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { fetchRespaldoModelo } from '../services/api';

export default function SystemPrecisionModal({ isOpen, onClose }) {
  const [modelInfo, setModelInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    let isActive = true;
    setModelInfo(null);
    setError('');
    fetchRespaldoModelo()
      .then(data => {
        if (!isActive) return;
        if (data?.status === 'success') {
          setModelInfo(data);
        } else {
          setError(data?.message || 'No fue posible consultar los indicadores de validación.');
        }
      })
      .catch(() => {
        if (isActive) setError('No fue posible consultar los indicadores de validación.');
      });

    return () => {
      isActive = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label="Cerrar explicación"
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="system-precision-title"
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#E3E5E7] bg-white shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[#E3E5E7] p-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E1EEE7] text-[#1A4D3E]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="system-precision-title" className="text-sm font-bold text-[#111F1A]">
                {modelInfo?.titulo || 'Respaldo y precisión del sistema'}
              </h2>
              <p className="mt-1 text-xs text-[#5A605C]">
                {modelInfo?.subtitulo || 'Indicadores de confianza y criterios de prioridad para la Gerencia.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-2 text-[#5A605C] transition-colors hover:bg-[#F0F1F3] hover:text-[#111F1A]"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="space-y-4 overflow-y-auto p-5 text-xs text-[#111F1A]">
          {error ? (
            <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
              {error}
            </p>
          ) : !modelInfo ? (
            <p className="text-[#5A605C]" role="status">Consultando estado del modelo...</p>
          ) : (
            <>
              <section aria-label="Indicadores de confianza" className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {modelInfo.tarjetas_confianza.map(card => (
                  <article key={card.titulo} className="rounded-xl border border-[#C5DACF] bg-[#E1EEE7]/40 p-4">
                    <h3 className="text-sm font-bold text-[#1A4D3E]">{card.titulo}</h3>
                    <p className="mt-1 text-xs font-semibold text-[#111F1A]">{card.subtitulo}</p>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#5A605C]">{card.detalle}</p>
                  </article>
                ))}
              </section>

              <section className="space-y-4 rounded-xl border border-[#E3E5E7] bg-white p-4">
                <div>
                  <h3 className="text-sm font-bold text-[#111F1A]">Criterios de prioridad</h3>
                  <p className="mt-1 text-[11px] text-[#5A605C]">
                    Peso real de cada factor al calcular la viabilidad operativa del proyecto.
                  </p>
                </div>
                {modelInfo.criterios_prioridad.map(criterion => (
                  <div key={criterion.factor} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <h4 className="font-bold text-[#111F1A]">{criterion.factor}</h4>
                      <span className="shrink-0 font-bold text-[#1A4D3E]">{criterion.peso_pct}%</span>
                    </div>
                    <div
                      role="progressbar"
                      aria-label={criterion.factor}
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow={criterion.peso_pct}
                      className="h-2 overflow-hidden rounded-full bg-[#F0F1F3]"
                    >
                      <div
                        className="h-full rounded-full bg-[#1A4D3E]"
                        style={{ width: `${criterion.peso_pct}%` }}
                      />
                    </div>
                    <p className="text-[11px] leading-relaxed text-[#5A605C]">{criterion.explicacion}</p>
                  </div>
                ))}
              </section>
            </>
          )}
        </div>

        <footer className="flex flex-col gap-3 border-t border-[#E3E5E7] p-4 sm:flex-row sm:items-center sm:justify-between">
          {modelInfo?.fuente && (
            <p className="text-[10px] text-[#5A605C]">Fuente: {modelInfo.fuente}</p>
          )}
          <div className="flex items-center gap-3 sm:ml-auto">
            {modelInfo?.regla_gobierno && (
              <p className="max-w-xl text-[10px] leading-relaxed text-[#5A605C]">
                {modelInfo.regla_gobierno}
              </p>
            )}
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-lg bg-[#1A4D3E] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0A3426]"
            >
              Entendido
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
