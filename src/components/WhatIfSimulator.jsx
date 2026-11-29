import React, { useState } from 'react';
import { 
  Sliders, 
  Sparkles, 
  DollarSign, 
  Users, 
  Calendar, 
  Warehouse, 
  CheckCircle2, 
  Send, 
  ShieldAlert,
  ArrowRight,
  TrendingUp,
  RotateCcw
} from 'lucide-react';

export default function WhatIfSimulator({ onDispatchPlan }) {
  const [selectedBase, setSelectedBase] = useState('lavasen');
  const [surplusLevel, setSurplusLevel] = useState(15); // % de excedente
  const [climateTolerance, setClimateTolerance] = useState('moderado'); // estricto, moderado, flexible
  const [timeHorizon, setTimeHorizon] = useState('inmediato'); // inmediato, 15dias, mes
  const [isGenerating, setIsGenerating] = useState(false);
  const [dispatchedSuccess, setDispatchedSuccess] = useState(false);

  // Dynamic simulation outcomes based on inputs
  const getSimulationResult = () => {
    if (selectedBase === 'lavasen') {
      if (timeHorizon === 'inmediato' && climateTolerance === 'estricto') {
        return {
          recommendedProject: 'Fortalecimiento Nutricional Materno - Cochorco',
          actionHeadline: 'ACTIVACIÓN INMEDIATA: Desviar brigadas hacia Cochorco',
          rationale: 'Dado que Chugay presenta alerta roja por heladas (-2.4°C), se recomienda priorizar el programa materno-infantil en Cochorco donde los caminos están libres y Almacén Lavasen cuenta con el 98% de kits listos.',
          estimatedSavings: 'US$ 48,500',
          savingsDetail: 'Ahorro al evitar pérdidas de fertilizante y semilla por heladas en Chugay.',
          socialImpact: '+450 madres e infantes atendidos',
          impactDetail: 'Reducción proyectada del 18% en tasa de anemia infantil en el sector alto.',
          operationalEfficiency: '96.4%',
          dispatchP1Code: 'DSP-LAV-2026-081',
          canDispatch: true
        };
      }
      return {
        recommendedProject: 'Viveros Forestales de Especies Nativas - Cochorco',
        actionHeadline: 'ACTIVAR PLANTERAS CON EXCEDENTE DE COMPOST (+15%)',
        rationale: 'Aprovechar el superávit de compost micorrizado en Almacén Lavasen para adelantar 20,000 bolsas de quinual en Cochorco bajo cubierta de vivero cerrado.',
        estimatedSavings: 'US$ 24,000',
        savingsDetail: 'Ahorro por economía de escala en adquisición anticipada de sustrato.',
        socialImpact: '+160 comuneros de rondas campesinas',
        impactDetail: '45 hectáreas de cabecera de cuenca protegidas contra erosión.',
        operationalEfficiency: '91.2%',
        dispatchP1Code: 'DSP-LAV-2026-082',
        canDispatch: true
      };
    }

    if (selectedBase === 'maranon') {
      return {
        recommendedProject: 'Riego Tecnificado Palta Hass - Chuquitambo',
        actionHeadline: 'AMPLIAR A 12 PARCELAS ADICIONALES (Superávit +15% Tubería)',
        rationale: 'El Almacén Marañón registra 1,800 m ociosos de tubería 2" HDPE y el pronóstico SENAMHI reporta radiación óptima sin lluvias en Chuquitambo. Costo marginal cero en nuevos materiales.',
        estimatedSavings: 'US$ 32,400',
        savingsDetail: 'Ahorro directo en fletes de devolución y costo de almacenaje prolongado.',
        socialImpact: '+12 familias campesinas integradas',
        impactDetail: '+28% de eficiencia en uso hídrico en época de estiaje.',
        operationalEfficiency: '98.5%',
        dispatchP1Code: 'DSP-MAR-2026-044',
        canDispatch: true
      };
    }

    // pataz
    return {
      recommendedProject: 'Saneamiento Básico y Cloración JASS - Huaylillas',
      actionHeadline: 'DESPACHO DE KITS DRIP-CHLOR A RESERVORIOS HUAYLILLAS',
      rationale: 'Mientras la ruta a Pías presenta deslaves por lluvias intensas, el acceso a Huaylillas está 100% operativo y Almacén Pataz tiene los equipos Drip-Chlor calibrados listos para entrega.',
      estimatedSavings: 'US$ 19,800',
      savingsDetail: 'Mitigación de tiempos muertos en cuadrillas de obra.',
      socialImpact: '380 familias con agua potable segura',
      impactDetail: '100% cobertura de desinfección en 18 sistemas rurales.',
      operationalEfficiency: '94.0%',
      dispatchP1Code: 'DSP-PTZ-2026-019',
      canDispatch: true
    };
  };

  const result = getSimulationResult();

  const handleDispatch = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setDispatchedSuccess(true);
      if (onDispatchPlan) onDispatchPlan(result);
    }, 600);
  };

  return (
    <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-[#E3E5E7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1A4D3E]"></span>
            <h3 className="text-base font-bold text-[#111F1A]">
              Simulador Rápido "¿Qué pasa si...?" (What-If Gerencial)
            </h3>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-[#E1EEE7] text-[#1A4D3E] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[#1A4D3E]" />
              Optimizador de Recursos Ociosos
            </span>
          </div>
          <p className="text-xs text-[#5A605C] mt-1">
            Simula escenarios operacionales cruzando inventario excedente en almacenes P1 con el pronóstico de la semana.
          </p>
        </div>

        <button
          onClick={() => {
            setSelectedBase('lavasen');
            setSurplusLevel(15);
            setClimateTolerance('moderado');
            setTimeHorizon('inmediato');
            setDispatchedSuccess(false);
          }}
          className="inline-flex items-center gap-1 text-xs text-[#5A605C] hover:text-[#111F1A] px-2.5 py-1 rounded-lg border border-[#E3E5E7] bg-white transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Restablecer Simulación
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#E3E5E7]">
        {/* Left Column: Parameter controls (5 cols) */}
        <div className="lg:col-span-5 p-4 sm:p-5 space-y-4 bg-[#F0F1F3]/20">
          <div className="flex items-center gap-2 text-xs font-bold text-[#111F1A]">
            <Sliders className="w-4 h-4 text-[#1A4D3E]" />
            Parámetros de la Pregunta Gerencial:
          </div>

          <div className="p-3 bg-[#E1EEE7]/50 rounded-xl border border-[#C5DACF] text-xs text-[#0A3426] font-medium leading-relaxed">
            <span className="font-bold text-[#1A4D3E]">Pregunta de Negocio:</span> "¿Qué proyecto podemos activar hoy en{' '}
            <strong className="underline decoration-[#1A4D3E]">
              {selectedBase === 'lavasen' ? 'Base Lavasen' : selectedBase === 'maranon' ? 'Base Marañón' : 'Base Pataz'}
            </strong>{' '}
            con el excedente actual de insumos y el clima de esta semana?"
          </div>

          {/* 1. Selector de Base Almacén */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5A605C] flex items-center justify-between">
              <span>Almacén Base de Despacho:</span>
              <span className="font-bold text-[#111F1A] capitalize">{selectedBase}</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'lavasen', name: 'Base Lavasen', loc: 'Chugay' },
                { id: 'maranon', name: 'Base Marañón', loc: 'Tayabamba' },
                { id: 'pataz', name: 'Base Pataz', loc: 'Campamento' }
              ].map((b) => (
                <button
                  key={b.id}
                  onClick={() => { setSelectedBase(b.id); setDispatchedSuccess(false); }}
                  className={`p-2 rounded-xl text-left border transition-all ${
                    selectedBase === b.id
                      ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] shadow-2xs'
                      : 'bg-white text-[#111F1A] border-[#E3E5E7] hover:bg-[#F0F1F3]'
                  }`}
                >
                  <p className="text-xs font-bold leading-tight truncate">{b.name}</p>
                  <p className={`text-[10px] mt-0.5 truncate ${selectedBase === b.id ? 'text-[#E7FFFB]' : 'text-[#5A605C]'}`}>
                    {b.loc}
                  </p>
                </button>
              ))}
            </div>
          </div>

          {/* 2. Slider de Excedente de Insumos */}
          <div className="space-y-1.5 bg-white p-3 rounded-xl border border-[#E3E5E7]">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#111F1A]">Margen de Excedente de Insumos:</span>
              <span className="font-extrabold text-[#1A4D3E] text-xs">+{surplusLevel}% Stock Ocioso</span>
            </div>
            <input
              type="range"
              min={0}
              max={35}
              step={5}
              value={surplusLevel}
              onChange={(e) => { setSurplusLevel(Number(e.target.value)); setDispatchedSuccess(false); }}
              className="w-full accent-[#1A4D3E] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-[#5A605C]">
              <span>0% (Just-In-Time)</span>
              <span>+15% (Excedente Tubería/Compost)</span>
              <span>+35% (Sobre-stock)</span>
            </div>
          </div>

          {/* 3. Tolerancia Climática */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5A605C] block">
              Tolerancia al Riesgo Climático SENAMHI:
            </label>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {[
                { id: 'estricto', label: 'Estricto', desc: '0% Helada/Lluvia' },
                { id: 'moderado', label: 'Moderado', desc: 'Riesgo Controlado' },
                { id: 'flexible', label: 'Flexible', desc: 'Obras Menores' }
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setClimateTolerance(t.id); setDispatchedSuccess(false); }}
                  className={`p-2 rounded-xl border text-center transition-all ${
                    climateTolerance === t.id
                      ? 'bg-[#E1EEE7] border-[#1A4D3E] text-[#0A3426] font-bold shadow-2xs'
                      : 'bg-white border-[#E3E5E7] text-[#5A605C] hover:bg-[#F0F1F3]'
                  }`}
                >
                  <p className="text-xs">{t.label}</p>
                  <p className="text-[9px] text-[#5A605C]">{t.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 4. Horizonte Temporal */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#5A605C] block">
              Horizonte de Decisión Gerencial:
            </label>
            <div className="flex gap-2 text-xs">
              {[
                { id: 'inmediato', label: 'Esta Semana (Inmediato)' },
                { id: '15dias', label: 'Próximos 15 Días' },
                { id: 'mes', label: 'Cierre de Mes' }
              ].map((h) => (
                <button
                  key={h.id}
                  onClick={() => { setTimeHorizon(h.id); setDispatchedSuccess(false); }}
                  className={`flex-1 py-1.5 px-2 rounded-lg border text-center transition-all ${
                    timeHorizon === h.id
                      ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] font-semibold'
                      : 'bg-white border-[#E3E5E7] text-[#5A605C] hover:bg-[#F0F1F3]'
                  }`}
                >
                  {h.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Dynamic Recommendation Card (7 cols) */}
        <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1B6B3A] bg-[#E1EEE7] px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#1B6B3A] animate-ping-slow"></span>
                Recomendación Gerencial IA Optimizada
              </span>
              <span className="text-xs font-mono text-[#5A605C]">
                Eficiencia: <strong className="text-[#1A4D3E]">{result.operationalEfficiency}</strong>
              </span>
            </div>

            {/* Recommendation Hero Box */}
            <div className="bg-[#1A4D3E] text-white rounded-xl p-4 shadow-sm relative overflow-hidden">
              <div className="relative z-10 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-[#E7FFFB] bg-white/10 px-2 py-0.5 rounded">
                    Proyecto Seleccionado
                  </span>
                  <span className="text-xs font-semibold text-[#E7FFFB]">
                    {result.recommendedProject}
                  </span>
                </div>

                <h4 className="text-lg font-bold text-white leading-tight">
                  {result.actionHeadline}
                </h4>

                <p className="text-xs text-[#E7FFFB] leading-relaxed">
                  {result.rationale}
                </p>
              </div>

              {/* Watermark decor */}
              <div className="absolute -bottom-3 right-2 text-white/5 font-black text-7xl select-none pointer-events-none">
                P1
              </div>
            </div>

            {/* Impact & Savings metrics row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
              {/* Savings Card */}
              <div className="bg-white border border-[#E3E5E7] p-3.5 rounded-xl shadow-2xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-lg bg-[#E1EEE7] flex items-center justify-center">
                    <DollarSign className="w-4 h-4 text-[#1B6B3A]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                      Ahorro Estimado / Costo Evitado
                    </span>
                    <span className="text-xl font-extrabold text-[#1B6B3A]">
                      {result.estimatedSavings}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-[#5A605C] mt-2 leading-snug">
                  {result.savingsDetail}
                </p>
              </div>

              {/* Social Impact Card */}
              <div className="bg-white border border-[#E3E5E7] p-3.5 rounded-xl shadow-2xs">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-7 h-7 rounded-lg bg-[#E8EDE9] flex items-center justify-center">
                    <Users className="w-4 h-4 text-[#1A4D3E]" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                      Impacto Social Proyectado
                    </span>
                    <span className="text-xl font-extrabold text-[#1A4D3E]">
                      {result.socialImpact}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-[#5A605C] mt-2 leading-snug">
                  {result.impactDetail}
                </p>
              </div>
            </div>
          </div>

          {/* Action Trigger Row */}
          <div className="pt-3 border-t border-[#E3E5E7] space-y-2">
            {dispatchedSuccess ? (
              <div className="bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-bold">
                    ✓
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#0A3426]">
                      ¡Orden de Despacho P1 Generada y Notificada!
                    </p>
                    <p className="text-[10px] text-[#1B6B3A]">
                      Código {result.dispatchP1Code} registrado en cola de Almacén y enviado a Dirigentes Comunales.
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#0A3426] bg-white px-2 py-1 rounded border border-[#C5DACF]">
                  P1 ENVIADO
                </span>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <button
                  onClick={handleDispatch}
                  disabled={isGenerating}
                  className={`w-full sm:flex-1 py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-all ${
                    isGenerating
                      ? 'bg-[#E8EDE9] text-[#5A605C] cursor-wait'
                      : 'bg-[#1A4D3E] hover:bg-[#0A3426] text-white active:scale-98'
                  }`}
                >
                  <Send className="w-4 h-4 text-[#E7FFFB]" />
                  {isGenerating 
                    ? 'Generando Orden en App P1...' 
                    : 'Generar Orden de Despacho P1 y Notificar a Comité'}
                </button>
                <div className="text-[10px] text-[#5A605C] text-center sm:text-right shrink-0">
                  <span className="block font-medium">Validación Automática</span>
                  <span className="text-[#1B6B3A] font-bold">Sin Quiebre Presupuestal</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
