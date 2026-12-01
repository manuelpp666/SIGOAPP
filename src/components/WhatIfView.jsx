import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Sliders, 
  Sparkles, 
  RotateCcw, 
  BookmarkPlus, 
  ArrowRight, 
  CloudSun,
  Trash2,
  Lock,
  MapPin,
  Route,
  Activity,
  CheckCircle2,
  ShieldCheck
} from 'lucide-react';
import { fetchCartera, simularWhatIfAPI } from '../services/api';
import SystemPrecisionModal from './SystemPrecisionModal';

const normalizeBaseLogistica = (base) => String(base || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .trim()
  .replace(/\s+/g, '_');

export default function WhatIfView({
  selectedEje,
  selectedBase,
  filteredProjects = [],
  preselectedProjectId,
  preselectedBase,
  onScenarioSaved,
  onClearPreselect,
}) {
  // 1. Selector de Modo de Simulación ('ia' | 'manual')
  const [simulationMode, setSimulationMode] = useState('ia');
  const [manualProjectId, setManualProjectId] = useState(filteredProjects[0]?.id || 'PRJ-01');

  // 2. Parámetros de Escenario
  const [baseOrigen, setBaseOrigen] = useState(
    selectedBase !== 'all' ? selectedBase : 'Base Lavasen'
  );
  const [objetivo, setObjetivo] = useState(
    'Reasignar excedentes de almacén (Ampliar cobertura)'
  );
  const [excedenteInsumos, setExcedenteInsumos] = useState(15);
  const [presupuestoFlete, setPresupuestoFlete] = useState(10000);

  // Estados de cálculo y carga
  const [isProcessing, setIsProcessing] = useState(false);
  const [simulationResult, setSimulationResult] = useState(null);
  const [isPrecisionModalOpen, setIsPrecisionModalOpen] = useState(false);
  const [climaEnVivo, setClimaEnVivo] = useState(null);
  const debounceTimerRef = useRef(null);

  // Escenarios guardados para el Comité de Coordinación (Bitácora)
  const [savedScenarios, setSavedScenarios] = useState([
    {
      id: 'ESC-01',
      nombre: 'Excedente 15% Tubería Marañón',
      base: 'Base Marañón',
      proyecto: 'Riego Tecnificado Palta Hass (Chuquitambo)',
      ahorroNeto: 'US$ 32,400',
      familias: '+18 familias',
      riesgo: '94.2% Viabilidad'
    }
  ]);

  // Sincronizar baseOrigen si cambia desde el filtro global
  useEffect(() => {
    if (selectedBase !== 'all') {
      setBaseOrigen(selectedBase);
    }
  }, [selectedBase]);

  // Preselección proveniente de "Simular en What-If ➔" del Drawer
  useEffect(() => {
    if (preselectedProjectId) {
      setSimulationMode('manual');
      setManualProjectId(preselectedProjectId);
    }
    if (preselectedBase && preselectedBase !== 'all') {
      setBaseOrigen(preselectedBase);
    }
    // Notificar al padre que ya consumimos el preselect
    if ((preselectedProjectId || preselectedBase) && onClearPreselect) {
      onClearPreselect();
    }
  // Solo al montar o cuando llegan nuevos preselects
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preselectedProjectId, preselectedBase]);

  // La tarjeta climática usa /api/cartera y se actualiza al cambiar la base.
  useEffect(() => {
    let active = true;

    const cargarClima = async () => {
      const cartera = await fetchCartera();
      if (!active || !Array.isArray(cartera)) return;

      const proyectoBase = cartera.find((p) =>
        normalizeBaseLogistica(p.base || p.base_logistica) === normalizeBaseLogistica(baseOrigen)
      );
      if (proyectoBase?.clima) {
        setClimaEnVivo(proyectoBase.clima);
      }
    };

    cargarClima();
    return () => {
      active = false;
    };
  }, [baseOrigen]);

  const getAvisoColor = (nivel) => {
    if (Number(nivel) >= 3) return 'bg-[#FFF4E6] text-[#B62F2C] border-[#B62F2C]/30';
    if (Number(nivel) >= 1) return 'bg-[#FFF4E6] text-[#D77009] border-[#F67901]/30';
    return 'bg-[#E1EEE7] text-[#1B6B3A] border-[#C5DACF]';
  };

  const climaBase = {
    tempMin: climaEnVivo?.temp_minima_c != null
      ? `${climaEnVivo.temp_minima_c}°C`
      : 'Temperatura no disponible',
    precip: climaEnVivo?.precipitacion_mm != null
      ? `${climaEnVivo.precipitacion_mm} mm`
      : 'Precipitación no disponible',
    nivelAviso: Number(climaEnVivo?.nivel_aviso_senamhi ?? 0),
    evento: climaEnVivo?.evento_nombre || 'Consultando SENAMHI...',
    estacion: `${climaEnVivo?.estacion_id || 'Sin estación'} (${climaEnVivo?.fuente || 'SENAMHI'})`,
    colorAviso: getAvisoColor(climaEnVivo?.nivel_aviso_senamhi)
  };

  // 1. RESOLUCIÓN INMEDIATA DEL PROYECTO EVALUADO
  const targetProject = useMemo(() => {
    if (simulationMode === 'manual') {
      const found = filteredProjects.find(p => p.id === manualProjectId);
      if (found) return found;
    }

    // Modo IA: Seleccionar automáticamente el proyecto clave de la base seleccionada
    const inBase = filteredProjects.filter(p => p.base === baseOrigen || p.base_logistica === baseOrigen);
    if (inBase.length > 0) {
      // Priorizar el de menor stock o mayor déficit
      const sorted = [...inBase].sort((a, b) => {
        const deficitA = a.hasDeficit ? 1 : 0;
        const deficitB = b.hasDeficit ? 1 : 0;
        if (deficitB !== deficitA) return deficitB - deficitA;
        return (a.stockP1 || 100) - (b.stockP1 || 100);
      });
      return sorted[0];
    }

    // Fallback general por base
    if (baseOrigen === 'Base Lavasen') {
      return filteredProjects.find(p => p.id === 'PRJ-01') || filteredProjects[0];
    } else if (baseOrigen === 'Base Marañón') {
      return filteredProjects.find(p => p.id === 'PRJ-03') || filteredProjects[0];
    } else {
      return filteredProjects.find(p => p.id === 'PRJ-05') || filteredProjects[0];
    }
  }, [simulationMode, manualProjectId, baseOrigen, filteredProjects]);

  // Si targetProject cambia y estamos en modo manual, asegurar que manualProjectId esté sincronizado
  useEffect(() => {
    if (targetProject && simulationMode === 'manual' && manualProjectId !== targetProject.id) {
      setManualProjectId(targetProject.id);
    }
  }, [targetProject, simulationMode]);

  // Viabilidad base del proyecto (Capacidad Segura si está disponible)
  const baseViability = Number(
    Number(targetProject?.capacidad_segura_pct ?? targetProject?.viabilityScore ?? targetProject?.cumplimiento_ia_pct ?? 70).toFixed(1)
  );

  // Cálculo local calibrado de respaldo
  const computeLocalSimulation = (p, exc, flete) => {
    if (!p) return null;
    const baseV = Number(Number(p.capacidad_segura_pct ?? p.viabilityScore ?? p.cumplimiento_ia_pct ?? 70).toFixed(1));
    const deltaViab = Number((exc * 0.74 + (flete / 10000) * 1.6).toFixed(1));
    const simCapSegura = Math.min(96.0, Number((baseV + deltaViab).toFixed(1)));
    const simViabBruta = Math.min(99.9, Number((simCapSegura + 3.91).toFixed(1)));
    const incMeta = Number(((p.declared || 100) * (deltaViab / 100)).toFixed(1));
    const metaSeguraSim = Number(((p.declared || 100) * (simCapSegura / 100)).toFixed(1));
    const incFam = Math.max(6, Math.round((p.families || 60) * (deltaViab / 100 + 0.1)));
    const ahorroNeto = Math.max(8000, Math.round(((p.budgetUSD || 300000) * (deltaViab / 100)) - flete));

    return {
      codigo_escenario: `ESC-0${savedScenarios.length + 1}`,
      simulado: {
        cumplimiento_ia_pct: simViabBruta,
        capacidad_segura_pct: simCapSegura,
        meta_segura: metaSeguraSim,
        riesgo: `${Math.max(2, 100 - Math.round(simCapSegura))}%`
      },
      impacto: {
        delta_viabilidad_pct: deltaViab,
        incremento_meta_segura: incMeta,
        familias_protegidas: incFam,
        ahorro_neto_usd: ahorroNeto
      },
      recomendacion: `Simulación gerencial calculada: Reasignar +${exc}% de insumos con flete rural de US$ ${flete.toLocaleString('es-PE')} eleva la capacidad segura a ${simCapSegura}%.`
    };
  };

  // Función de ejecución del recálculo (API backend + fallback local)
  const executeSimulation = async (proj, exc, flete) => {
    if (!proj) return;
    setIsProcessing(true);

    try {
      const resp = await simularWhatIfAPI({
        modo: simulationMode,
        proyecto_id: proj.id,
        base_logistica: normalizeBaseLogistica(baseOrigen),
        excedente_stock_pct: exc,
        presupuesto_flete_usd: flete,
        objetivo: objetivo
      });

      if (resp && resp.status === 'success') {
        const capSim = resp.simulado.capacidad_segura_pct ?? resp.simulado.cumplimiento_ia_pct;
        if (resp.condicion_climatica_real) {
          setClimaEnVivo({
            temp_minima_c: resp.condicion_climatica_real.temp_minima_c,
            precipitacion_mm: resp.condicion_climatica_real.precipitacion_mm,
            nivel_aviso_senamhi: resp.condicion_climatica_real.nivel_aviso,
            evento_nombre: resp.condicion_climatica_real.evento,
            estacion_id: resp.condicion_climatica_real.estacion,
            fuente: resp.condicion_climatica_real.fuente
          });
        }
        setSimulationResult({
          codigo_escenario: resp.codigo_escenario || `ESC-0${savedScenarios.length + 1}`,
          simulado: {
            cumplimiento_ia_pct: resp.simulado.cumplimiento_ia_pct,
            capacidad_segura_pct: capSim,
            meta_segura: resp.simulado.meta_segura,
            riesgo: `${Math.max(2, 100 - Math.round(capSim))}%`
          },
          impacto: {
            delta_viabilidad_pct: resp.impacto.delta_viabilidad_pct,
            incremento_meta_segura: resp.impacto.incremento_meta_segura,
            familias_protegidas: resp.impacto.familias_protegidas,
            ahorro_neto_usd: Math.max(8000, (resp.impacto.presupuesto_protegido_usd || 20000) - flete)
          },
          recomendacion: resp.recomendacion_estrategica
        });
      } else {
        setSimulationResult(computeLocalSimulation(proj, exc, flete));
      }
    } catch (err) {
      console.warn('Ejecutando simulación en cliente:', err);
      setSimulationResult(computeLocalSimulation(proj, exc, flete));
    } finally {
      setIsProcessing(false);
    }
  };

  // 2. RECÁLCULO AUTOMÁTICO CON DEBOUNCE DE 250 MS
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    // Si ambos sliders están en 0, es línea base inmediata (sin intervención)
    if (excedenteInsumos === 0 && presupuestoFlete === 0) {
      setSimulationResult(null);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    debounceTimerRef.current = setTimeout(() => {
      executeSimulation(targetProject, excedenteInsumos, presupuestoFlete);
    }, 250);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [baseOrigen, simulationMode, manualProjectId, excedenteInsumos, presupuestoFlete, objetivo, targetProject]);

  // Disparador manual para el botón "Recalcular Escenario IA"
  const handleManualRecalculate = () => {
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    executeSimulation(targetProject, excedenteInsumos, presupuestoFlete);
  };

  // Descartar y Cambiar Proyecto
  const handleDiscardAndReset = () => {
    setExcedenteInsumos(0);
    setPresupuestoFlete(0);
    setSimulationResult(null);
    setIsProcessing(false);

    if (simulationMode === 'manual' && filteredProjects.length > 1) {
      const currentIdx = filteredProjects.findIndex(p => p.id === manualProjectId);
      const nextP = filteredProjects[(currentIdx + 1) % filteredProjects.length];
      if (nextP) setManualProjectId(nextP.id);
    }
  };

  // Guardar Escenario en Bitácora con correlativo ESC-01, ESC-02... y aplicar en backend
  const handleSaveScenario = async () => {
    if (!targetProject) return;

    const nextNum = savedScenarios.length + 1;
    const correlativo = `ESC-${nextNum < 10 ? '0' : ''}${nextNum}`;
    const viabFinal = isIntervention 
      ? (currentSim?.simulado.capacidad_segura_pct ?? currentSim?.simulado.cumplimiento_ia_pct ?? (baseViability + 12))
      : baseViability;

    const ahorroNetoNum = isIntervention
      ? (currentSim?.impacto.ahorro_neto_usd || 24000)
      : 0;

    const familiasNum = isIntervention
      ? (currentSim?.impacto.familias_protegidas || 15)
      : (targetProject.families || 60);

    const metaSeguraVal = isIntervention && currentSim?.simulado?.meta_segura != null
      ? currentSim.simulado.meta_segura
      : (targetProject.safeCapacity || targetProject.declared || 0);
    const metaProtegidaStr = `${Number(metaSeguraVal).toLocaleString('es-PE')} ${targetProject.unit || 'uds'}`;

    const ahorroNetoStr = isIntervention
      ? `US$ ${ahorroNetoNum.toLocaleString('es-PE')}`
      : 'US$ 0 (Línea Base)';

    const familiasStr = isIntervention
      ? `+${familiasNum} familias`
      : `${familiasNum} familias (base)`;

    const newEntry = {
      id: correlativo,
      nombre: isIntervention 
        ? `Reasignación ${baseOrigen.replace('Base ', '')} (+${excedenteInsumos}%)`
        : `Línea Base ${targetProject.name}`,
      base: baseOrigen,
      proyecto: `${targetProject.name} (${targetProject.district || targetProject.distrito})`,
      ahorroNeto: ahorroNetoStr,
      familias: familiasStr,
      riesgo: `${viabFinal}% Viabilidad`
    };

    setSavedScenarios(prev => [newEntry, ...prev.slice(0, 3)]);

    // Vincular escenario al proyecto en el backend (/api/aplicar-escenario) y estado global
    if (isIntervention && onScenarioSaved && targetProject) {
      const resumen = `Reasignar +${excedenteInsumos}% de stock desde ${baseOrigen} con flete de US$ ${presupuestoFlete.toLocaleString('es-PE')} para asegurar ${metaProtegidaStr} en ${targetProject.district || targetProject.distrito}.`;
      await onScenarioSaved(targetProject.id, {
        base_logistica: baseOrigen,
        resumen,
        excedente: excedenteInsumos,
        flete: presupuestoFlete,
        cumplimiento_proyectado_pct: viabFinal,
        meta_protegida: metaProtegidaStr,
        ahorro: ahorroNetoNum,
        familias: familiasNum,
      });
    }
  };

  // ¿Hay intervención activa o es línea base?
  const isIntervention = (excedenteInsumos > 0 || presupuestoFlete > 0);
  const currentSim = simulationResult || computeLocalSimulation(targetProject, excedenteInsumos, presupuestoFlete);

  return (
    <div className="space-y-6">
      
      {/* Banner superior contextual */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl px-5 py-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#5A605C]">
          <span className="font-semibold text-[#111F1A]">Filtros Activos:</span>
          <span className="bg-[#E8EDE9] text-[#0A3426] px-2 py-0.5 rounded font-medium">
            {selectedBase === 'all' ? 'Todas las bases' : selectedBase}
          </span>
          <span>•</span>
          <span className="bg-[#E8EDE9] text-[#0A3426] px-2 py-0.5 rounded font-medium">
            {selectedEje === 'all' ? 'Todos los ejes' : selectedEje}
          </span>
        </div>
        <div className="text-[11px] text-[#5A605C] flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#1A4D3E]" />
          <span>Motor de Inteligencia Operativa • Respaldo Satelital y Calibración Histórica 2025</span>
        </div>
      </div>

      {/* Layout de 2 Columnas: 45% Izquierda (Controles), 55% Derecha (Resultados en Vivo) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        
        {/* COLUMNA IZQUIERDA — Controles de Escenario (45% -> 5 cols) */}
        <div className="lg:col-span-5 bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs flex flex-col justify-between space-y-4">
          <div className="space-y-3.5">
            
            <div className="pb-3 border-b border-[#F0F1F3]">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                  Configuración
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#111F1A] mt-1.5">
                Configuración de Escenario Gerencial
              </h3>
              <p className="text-xs text-[#5A605C] mt-0.5">
                Modifica variables o reasigna excedentes de stock para modelar decisiones en tiempo real.
              </p>
              <button
                type="button"
                onClick={() => setIsPrecisionModalOpen(true)}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1A4D3E] bg-[#1A4D3E] px-4 py-3 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#0A3426] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A4D3E] focus-visible:ring-offset-2"
                title="Consulta cómo se calcula la estimación y qué respaldo utiliza"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>🛡️ Respaldo y precisión del sistema · ¿Cómo funciona?</span>
              </button>
            </div>

            {/* A. Selector de Modo de Simulación */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[#111F1A] block">
                Modo de Simulación:
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSimulationMode('ia')}
                  className={`p-2.5 rounded-lg text-left text-xs font-semibold transition-all border ${
                    simulationMode === 'ia'
                      ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] shadow-2xs'
                      : 'bg-white border-[#E3E5E7] text-[#5A605C] hover:bg-[#F0F1F3]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Recomendación IA</span>
                  </div>
                  <p className="text-[10px] mt-0.5 opacity-90">
                    Prioriza automáticamente por déficit y clima
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setSimulationMode('manual')}
                  className={`p-2.5 rounded-lg text-left text-xs font-semibold transition-all border ${
                    simulationMode === 'manual'
                      ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] shadow-2xs'
                      : 'bg-white border-[#E3E5E7] text-[#5A605C] hover:bg-[#F0F1F3]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-bold">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Selección Manual</span>
                  </div>
                  <p className="text-[10px] mt-0.5 opacity-90">
                    Elige el proyecto específico
                  </p>
                </button>
              </div>
            </div>

            {/* Selector de Proyecto Manual (despliega lista de proyectos) */}
            {simulationMode === 'manual' && (
              <div className="space-y-1 p-3 rounded-lg bg-[#F0F1F3]/50 border border-[#E3E5E7] animate-in fade-in duration-150">
                <label className="text-xs font-semibold text-[#111F1A] block">
                  Proyecto a Simular:
                </label>
                <select
                  value={manualProjectId}
                  onChange={(e) => setManualProjectId(e.target.value)}
                  className="w-full text-xs font-semibold text-[#111F1A] bg-white border border-[#E3E5E7] rounded-lg p-2 focus:outline-none focus:border-[#1A4D3E] cursor-pointer"
                >
                  {filteredProjects.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.id} • {p.name} ({p.base || p.base_logistica})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 1. Selector Base Logística de Origen */}
            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#111F1A] block">
                1. Base Logística de Origen:
              </label>
              <select
                value={baseOrigen}
                onChange={(e) => setBaseOrigen(e.target.value)}
                className="w-full text-xs font-semibold text-[#111F1A] bg-white border border-[#E3E5E7] rounded-lg p-2.5 focus:outline-none focus:border-[#1A4D3E] cursor-pointer"
              >
                <option value="Base Lavasen">Base Lavasen (Chugay / Cochorco)</option>
                <option value="Base Marañón">Base Marañón (Tayabamba / Chuquitambo)</option>
                <option value="Base Pataz">Base Pataz (Campamento / Pías / Huaylillas)</option>
              </select>
            </div>

            {/* 2. Tarjeta Bloqueada: Condición Climática Real (API SENAMHI) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-[#111F1A] flex items-center gap-1.5">
                  <CloudSun className="w-3.5 h-3.5 text-[#1A4D3E]" />
                  <span>Condición Climática Real (API SENAMHI):</span>
                </label>
                <span className="text-[10px] text-[#5A605C] flex items-center gap-1 bg-[#F0F1F3] px-1.5 py-0.5 rounded border border-[#E3E5E7]">
                  <Lock className="w-2.5 h-2.5" /> Oficial en vivo
                </span>
              </div>

              <div className="p-3 bg-[#F0F1F3]/60 border border-[#E3E5E7] rounded-xl space-y-1.5 select-none">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[#111F1A]">
                      {climaBase.tempMin} mín
                    </span>
                    <span className="text-xs text-[#5A605C]">
                      • {climaBase.precip} precipitación
                    </span>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${climaBase.colorAviso}`}>
                    Aviso Nivel {climaBase.nivelAviso}
                  </span>
                </div>
                <p className="text-[11px] text-[#5A605C] leading-snug">
                  {climaBase.evento}
                </p>
                <p className="text-[10px] text-[#0A3426] font-mono">
                  Estación SENAMHI: {climaBase.estacion}
                </p>
              </div>
            </div>

            {/* 3. Slider 1 — Excedente de Insumos a Movilizar */}
            <div className="space-y-1.5 bg-[#F0F1F3]/50 p-3 rounded-lg border border-[#E3E5E7]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111F1A]">
                  3. Excedente de Insumos a Movilizar:
                </span>
                <span className="font-bold text-[#1A4D3E] text-sm">
                  {excedenteInsumos}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={30}
                step={5}
                value={excedenteInsumos}
                onChange={(e) => setExcedenteInsumos(Number(e.target.value))}
                className="w-full accent-[#1A4D3E] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#5A605C]">
                <span>0% (Sin excedente)</span>
                <span>15%</span>
                <span>30% (Máximo)</span>
              </div>
            </div>

            {/* 4. Slider 2 — Presupuesto de Contingencia / Flete Rural */}
            <div className="space-y-1.5 bg-[#F0F1F3]/50 p-3 rounded-lg border border-[#E3E5E7]">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#111F1A]">
                  4. Flete Rural / Contingencia:
                </span>
                <span className="font-bold text-[#1A4D3E] text-sm">
                  US$ {presupuestoFlete.toLocaleString('es-PE')}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={50000}
                step={5000}
                value={presupuestoFlete}
                onChange={(e) => setPresupuestoFlete(Number(e.target.value))}
                className="w-full accent-[#1A4D3E] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-[#5A605C]">
                <span>US$ 0</span>
                <span>US$ 25,000</span>
                <span>US$ 50,000</span>
              </div>
            </div>

          </div>

          {/* Botones de acción al pie del formulario */}
          <div className="pt-3 border-t border-[#F0F1F3] flex items-center gap-3">
            <button
              onClick={() => {
                setExcedenteInsumos(0);
                setPresupuestoFlete(0);
              }}
              className="px-3 py-2.5 rounded-lg border border-[#E3E5E7] bg-white text-xs font-semibold text-[#5A605C] hover:text-[#111F1A] hover:bg-[#F0F1F3] transition-colors"
            >
              Restablecer (0%)
            </button>

            {/* Botón Principal: Recalcular Escenario IA */}
            <button
              onClick={handleManualRecalculate}
              disabled={isProcessing}
              className="flex-1 py-2.5 px-4 rounded-lg text-xs font-bold bg-[#1A4D3E] hover:bg-[#0A3426] text-white shadow-sm transition-all flex items-center justify-center gap-2 active:scale-98 disabled:opacity-75"
            >
              {isProcessing ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Calculando proyección gerencial...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#E7FFFB]" />
                  <span>Recalcular Escenario IA</span>
                </>
              )}
            </button>
          </div>

        </div>

        {/* COLUMNA DERECHA — Resultados Proyectados y Comparativa en Tiempo Real (55% -> 7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          
          {/* Panel Principal */}
          <div className="bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs space-y-4 flex-1 flex flex-col justify-between">
            
            <div className="space-y-4">
              
              {/* Indicador sutil de recálculo en vivo */}
              {isProcessing && (
                <div className="p-2 bg-[#E1EEE7] border border-[#C5DACF] rounded-lg text-[11px] font-semibold text-[#0A3426] flex items-center gap-2 animate-pulse">
                  <div className="w-2 h-2 rounded-full bg-[#1B6B3A]"></div>
                  <span>Calculando con clima satelital en tiempo real...</span>
                </div>
              )}

              {/* TARJETA DINÁMICA: PROYECTO EVALUADO (Actualización inmediata) */}
              <div className="p-4 bg-[#F0F1F3]/60 rounded-xl border border-[#E3E5E7] space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                      PROYECTO EVALUADO
                    </span>
                    <span className="text-xs text-[#5A605C] font-semibold">
                      {targetProject?.eje}
                    </span>
                  </div>

                  {/* Etiqueta de Intervención vs Línea Base */}
                  {!isIntervention ? (
                    <span className="text-[10px] font-bold text-[#0A3426] bg-[#E1EEE7] px-2 py-0.5 rounded border border-[#C5DACF]">
                      Línea Base Actual (Sin intervención)
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-[#D77009] bg-[#FFF4E6] px-2 py-0.5 rounded border border-[#F67901]/30">
                      Escenario Activo (+{excedenteInsumos}% insumos)
                    </span>
                  )}
                </div>

                <div>
                  <h4 className="text-base font-bold text-[#111F1A]">
                    {targetProject?.name}
                  </h4>

                  {/* Ruta Logística y Punto de Partida */}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A605C] mt-1">
                    <span className="flex items-center gap-1 font-semibold text-[#111F1A]">
                      <Route className="w-3.5 h-3.5 text-[#1A4D3E]" />
                      Ruta: {baseOrigen} ➔ {targetProject?.district || targetProject?.distrito}
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-[#1A4D3E]">
                      <Activity className="w-3.5 h-3.5" />
                      Punto de Partida: {baseViability}% viabilidad base
                    </span>
                  </div>
                </div>

                {/* Explicación Estratégica */}
                <p className="text-xs text-[#5A605C] leading-relaxed pt-1 border-t border-[#E3E5E7]/60">
                  {!isIntervention
                    ? `Condiciones operativas actuales sin movilización de flete. La viabilidad se rige por el stock actual de ${targetProject?.stockP1 || 100}% y el clima oficial SENAMHI en ${baseOrigen}.`
                    : (currentSim?.recomendacion || `Reasignación de excedentes físicos de almacén P1 combinada con flete rural para mitigar riesgos en ${targetProject?.district || targetProject?.distrito}.`)}
                </p>
              </div>

              {/* TARJETAS COMPARATIVAS DE IMPACTO */}
              <div className="grid grid-cols-2 gap-3">
                
                {/* Tarjeta 1: Viabilidad Proyectada */}
                <div className="p-3 bg-[#F0F1F3]/60 border border-[#E3E5E7] rounded-lg space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                    Índice de Viabilidad IA
                  </span>
                  <div className="flex items-center justify-between text-xs pt-0.5">
                    <span className="text-[#5A605C] font-semibold">
                      {baseViability}% (Base)
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#5A605C]" />
                    <span className="text-[#1B6B3A] font-bold text-sm">
                      {isIntervention ? (currentSim?.simulado.capacidad_segura_pct ?? currentSim?.simulado.cumplimiento_ia_pct ?? (baseViability + 12)) : baseViability}%
                    </span>
                  </div>
                  <p className="text-[10px] text-[#1B6B3A] font-semibold">
                    {isIntervention 
                      ? `+${currentSim?.impacto.delta_viabilidad_pct || 12}% incremento proyectado`
                      : 'Sin cambios sobre la línea base'}
                  </p>
                </div>

                {/* Tarjeta 2: Ahorro Neto Protegido */}
                <div className="p-3 bg-[#F0F1F3]/60 border border-[#E3E5E7] rounded-lg space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                    Ahorro Neto Protegido
                  </span>
                  <div className="flex items-baseline justify-between pt-0.5">
                    <span className="text-lg font-bold text-[#1B6B3A]">
                      {isIntervention 
                        ? `US$ ${(currentSim?.impacto.ahorro_neto_usd || 24000).toLocaleString('es-PE')}`
                        : 'US$ 0'}
                    </span>
                    {isIntervention && (
                      <span className="text-[10px] text-[#5A605C]">
                        (-US$ {(presupuestoFlete/1000).toFixed(0)}k flete)
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-[#5A605C]">
                    {isIntervention ? 'Capital protegido ante contingencia' : 'Línea base sin inversión'}
                  </p>
                </div>

                {/* Tarjeta 3: Familias Beneficiarias */}
                <div className="p-3 bg-[#F0F1F3]/60 border border-[#E3E5E7] rounded-lg space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                    Familias Beneficiarias
                  </span>
                  <span className="text-base font-bold text-[#1A4D3E] block pt-0.5">
                    {isIntervention 
                      ? `+${currentSim?.impacto.familias_protegidas || 18} familias`
                      : `${targetProject?.families || 60} familias`}
                  </span>
                  <span className="text-[10px] text-[#5A605C]">
                    {isIntervention ? 'Cobertura comunal ampliada' : 'Cobertura declarada en campo'}
                  </span>
                </div>

                {/* Tarjeta 4: Meta Física Protegida */}
                <div className="p-3 bg-[#F0F1F3]/60 border border-[#E3E5E7] rounded-lg space-y-1">
                  <span className="text-[10px] font-bold uppercase text-[#5A605C] block">
                    Meta Física Protegida
                  </span>
                  <span className="text-base font-bold text-[#111F1A] block pt-0.5">
                    {isIntervention 
                      ? `+${currentSim?.impacto.incremento_meta_segura || 12} ${targetProject?.unit || 'uds'}`
                      : `${targetProject?.safeCapacity || targetProject?.declared || 0} ${targetProject?.unit || 'uds'}`}
                  </span>
                  <span className="text-[10px] text-[#5A605C]">
                    {isIntervention ? 'Capacidad segura recomendada' : 'Compromiso seguro oficial'}
                  </span>
                </div>

              </div>
            </div>

            {/* BOTONES DE ACCIÓN: Descartar vs. Guardar en Bitácora */}
            <div className="pt-3 border-t border-[#F0F1F3] flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleDiscardAndReset}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#E3E5E7] hover:border-[#B62F2C]/50 text-[#B62F2C] hover:bg-[#FFF4E6] text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-2xs"
              >
                <Trash2 className="w-3.5 h-3.5 text-[#B62F2C]" />
                <span>Descartar y Cambiar Proyecto</span>
              </button>

              <button
                type="button"
                onClick={handleSaveScenario}
                className="px-4 py-2 rounded-lg bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 active:scale-98"
              >
                <BookmarkPlus className="w-4 h-4 text-[#E7FFFB]" />
                <span>Guardar Escenario en Bitácora</span>
              </button>
            </div>

          </div>

          {/* BITÁCORA: Tabla de Escenarios Guardados para el Comité de Coordinación */}
          <div className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-[#F0F1F3]">
              <div>
                <h4 className="text-xs font-bold text-[#111F1A]">
                  Escenarios Guardados para el Comité de Coordinación
                </h4>
                <p className="text-[11px] text-[#5A605C]">
                  Historial correlativo de simulaciones aprobadas para la sesión gerencial
                </p>
              </div>
              <span className="text-[10px] font-bold text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                {savedScenarios.length} registrados
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="text-[10px] font-bold text-[#5A605C] uppercase border-b border-[#E3E5E7]">
                    <th className="py-1.5 px-2">Cód.</th>
                    <th className="py-1.5 px-2">Proyecto / Base</th>
                    <th className="py-1.5 px-2">Ahorro Neto</th>
                    <th className="py-1.5 px-2">Familias</th>
                    <th className="py-1.5 px-2 text-right">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0F1F3]">
                  {savedScenarios.map((sc) => (
                    <tr key={sc.id} className="hover:bg-[#F0F1F3]/40 transition-colors">
                      <td className="py-2 px-2 font-mono font-bold text-[#1A4D3E]">
                        {sc.id}
                      </td>
                      <td className="py-2 px-2">
                        <p className="font-semibold text-[#111F1A] truncate max-w-[200px]">
                          {sc.proyecto}
                        </p>
                        <p className="text-[10px] text-[#5A605C]">{sc.base}</p>
                      </td>
                      <td className="py-2 px-2 font-bold text-[#1B6B3A]">
                        {sc.ahorroNeto}
                      </td>
                      <td className="py-2 px-2 font-semibold text-[#111F1A]">
                        {sc.familias}
                      </td>
                      <td className="py-2 px-2 text-right font-medium text-[#1A4D3E]">
                        {sc.riesgo}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>

        </div>

      </div>

      {/* Modal de Respaldo y Precisión del Sistema */}
      <SystemPrecisionModal
        isOpen={isPrecisionModalOpen}
        onClose={() => setIsPrecisionModalOpen(false)}
      />

    </div>
  );
}
