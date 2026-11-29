import React, { useState, useMemo, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import OverviewView from './components/OverviewView';
import ViabilityView from './components/ViabilityView';
import ValidationView from './components/ValidationView';
import WhatIfView from './components/WhatIfView';
import ProjectDrawer from './components/ProjectDrawer';
import StockDeficitModal from './components/StockDeficitModal';
import FieldReportModal from './components/FieldReportModal';
import { PROJECTS_MASTER } from './data/mockData';
import { fetchCartera, registrarReporteCampo, aprobarDecisionAPI, aplicarEscenarioAPI } from './services/api';
import { CheckCircle2 } from 'lucide-react';

export default function App() {
  const [projects, setProjects] = useState(PROJECTS_MASTER);
  const [currentTab, setCurrentTab] = useState('resumen'); // 'resumen' | 'viabilidad' | 'auditoria' | 'simulador'
  
  // 1. Estados Globales de Filtro (Controlados desde el Header)
  const [selectedBase, setSelectedBase] = useState('all');
  const [selectedEje, setSelectedEje] = useState('all');

  // Modales
  const [drawerProject, setDrawerProject] = useState(null);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isFieldReportModalOpen, setIsFieldReportModalOpen] = useState(false);

  // Preselección para el Simulador What-If (desde "Simular en What-If ➔")
  const [simulatorPreselect, setSimulatorPreselect] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = (title, message) => {
    setToast({ title, message });
    setTimeout(() => setToast(null), 3800);
  };

  // Carga inicial y sincronización desde backend FastAPI (/api/cartera)
  const reloadCartera = async () => {
    try {
      const data = await fetchCartera();
      if (data && Array.isArray(data) && data.length > 0) {
        setProjects(prev => {
          return data.map(apiP => {
            const local = prev.find(lp => lp.id === apiP.id);
            const hasScenario = Boolean(apiP.escenario_aplicado || local?.escenario_aplicado);
            const isApproved = Boolean(apiP.decision_aprobada || apiP.approved || local?.decision_aprobada);
            return {
              ...local,
              ...apiP,
              escenario_aplicado: hasScenario,
              decision_aprobada: isApproved,
              decision: apiP.decision_gerencial || apiP.decision || local?.decision,
              decision_gerencial: apiP.decision_gerencial || apiP.decision || local?.decision_gerencial,
              escenario_resumen: apiP.escenario_resumen ?? apiP.decision_gerencial ?? local?.escenario_resumen ?? null,
              escenario_excedente: apiP.escenario_excedente ?? apiP.excedente_aplicado ?? local?.escenario_excedente ?? null,
              escenario_flete: apiP.escenario_flete ?? apiP.flete_usd ?? local?.escenario_flete ?? null,
              escenario_ahorro: apiP.escenario_ahorro ?? local?.escenario_ahorro ?? null,
              escenario_familias: apiP.escenario_familias ?? local?.escenario_familias ?? null,
            };
          });
        });
      }
    } catch (err) {
      console.warn('Usando datos locales de contingencia:', err);
    }
  };

  useEffect(() => {
    reloadCartera();
  }, []);

  // 2. Filtro Global Dinámico (100% Funcional en todas las vistas)
  const filteredProjects = useMemo(() => {
    return projects.filter(p => {
      const matchBase = selectedBase === 'all' || p.base === selectedBase || p.base_logistica === selectedBase;
      const matchEje = selectedEje === 'all' || p.eje === selectedEje || p.eje_estrategico === selectedEje;
      return matchBase && matchEje;
    });
  }, [projects, selectedBase, selectedEje]);

  // Conteo dinámico de proyectos con desviación >15% según el filtro activo
  const highDeviationCount = useMemo(() => {
    return filteredProjects.filter(p => p.deviation > 15).length;
  }, [filteredProjects]);

  // Título dinámico para la cabecera
  const activeViewTitle = useMemo(() => {
    switch (currentTab) {
      case 'resumen':
        return 'Resumen General • Cartera POA 2026';
      case 'viabilidad':
        return 'Viabilidad de Proyectos y Riesgo Climático';
      case 'auditoria':
        return 'Auditoría de Metas IA • MPOWR Envision';
      case 'simulador':
        return 'Simulador What-If • Escenarios Gerenciales';
      default:
        return 'SIGO-Pataz';
    }
  }, [currentTab]);

  // Manejador del Registro de Campo (App P1 -> POST /api/registrar-campo)
  const handleSaveFieldReport = async (payload) => {
    try {
      const res = await registrarReporteCampo(payload);
      if (res && res.status === 'success') {
        const audit = res.auditoria_ia;
        showToast(
          'Reporte de Campo Sincronizado',
          `Meta de ${payload.meta_declarada} evaluada con IA: Capacidad Segura ${audit.capacidad_segura_p85} (Brecha: ${audit.brecha_sobrestimacion_pct}%)`
        );
        await reloadCartera();
      } else {
        showToast('Reporte Registrado', 'Avance guardado localmente en App P1.');
      }
    } catch (err) {
      console.error('Error al guardar reporte:', err);
      setProjects(prev => prev.map(p => {
        if (p.id === payload.proyecto_id) {
          return {
            ...p,
            stockP1: payload.stock_almacen_pct,
            declared: payload.meta_declarada
          };
        }
        return p;
      }));
      showToast('Sincronización Local', 'Reporte registrado en modo contingencia.');
    }
  };

  // Confirmar capacidad segura en Vista 3 (Auditoría)
  const handleConfirmSafeCapacity = (projectId, newSafeVal) => {
    setProjects(prev => prev.map(p => {
      if (p.id === projectId) {
        const newDev = Number(((p.declared - newSafeVal) / p.declared * 100).toFixed(1));
        return {
          ...p,
          safeCapacity: newSafeVal,
          deviation: newDev
        };
      }
      return p;
    }));

    showToast(
      'Compromiso Oficial Confirmado',
      `Meta de ${newSafeVal} registrada`
    );
  };

  // Aprobar decisión legacy (desde el drawer, botón "Aprobar Decisión")
  const handleApproveDecisionFromDrawer = async (proj) => {
    try {
      await aprobarDecisionAPI(proj.id);
      setProjects(prev => prev.map(p => p.id === proj.id ? { ...p, approved: true } : p));
      showToast(
        'Decisión Aprobada Oficialmente',
        `"${proj.decision}" confirmada para ${proj.name}.`
      );
    } catch (err) {
      showToast(
        'Decisión Aprobada',
        `"${proj.decision}" registrada localmente para ${proj.name}.`
      );
    }
  };

  // ── NUEVOS HANDLERS ──────────────────────────────────────────────────────────

  // Aprobar decisión estándar (sin escenario) → marca decision_aprobada: true
  const handleApproveProjectDecision = async (projectId) => {
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, decision_aprobada: true } : p
    ));
    const proj = projects.find(p => p.id === projectId);
    try { await aprobarDecisionAPI(projectId); } catch (_) { /* contingencia local */ }
    showToast(
      '✓ Decisión Gerencial Ratificada',
      proj ? `"${proj.decision}" registrada oficialmente para ${proj.name}.` : 'Decisión registrada.'
    );
  };

  // Ratificar orden logística (escenario_aplicado=true) → mismo efecto que aprobar
  const handleRatificarOrdenLogistica = async (projectId) => {
    setProjects(prev => prev.map(p =>
      p.id === projectId ? { ...p, decision_aprobada: true } : p
    ));
    const proj = projects.find(p => p.id === projectId);
    try { await aprobarDecisionAPI(projectId); } catch (_) { /* contingencia local */ }
    showToast(
      '✓ Orden Logística Ratificada',
      proj ? `Intervención aprobada para ${proj.name}.` : 'Orden ratificada.'
    );
  };

  // Navegar al Simulador preseleccionando un proyecto específico
  const handleNavigateToSimulatorWithProject = (projectId, base) => {
    setSimulatorPreselect({ projectId, base });
    setCurrentTab('simulador');
  };

  // Guardar escenario What-If en backend (/api/aplicar-escenario) y refrescar cartera
  const handleSaveScenarioToProject = async (projectId, escenarioData) => {
    try {
      const res = await aplicarEscenarioAPI({
        proyecto_id: projectId,
        base_logistica: escenarioData.base_logistica,
        excedente_stock_pct: escenarioData.excedente,
        flete_usd: escenarioData.flete,
        cumplimiento_proyectado_pct: escenarioData.cumplimiento_proyectado_pct,
        meta_protegida: escenarioData.meta_protegida,
        ahorro_neto_usd: escenarioData.ahorro,
        familias_protegidas: escenarioData.familias,
      });

      if (res && res.status === 'success') {
        await reloadCartera();
        showToast(
          '✓ Escenario Aplicado y Sincronizado',
          res.proyecto?.decision_gerencial || escenarioData.resumen || 'Escenario What-If vinculado al proyecto.'
        );
        return;
      }
    } catch (err) {
      console.warn('Error al aplicar escenario en backend, guardando localmente:', err);
    }

    // Fallback local si el backend no está disponible
    setProjects(prev => prev.map(p =>
      p.id === projectId ? {
        ...p,
        escenario_aplicado: true,
        escenario_resumen: escenarioData.resumen,
        decision: escenarioData.resumen,
        decision_gerencial: escenarioData.resumen,
        capacidad_segura_pct: escenarioData.cumplimiento_proyectado_pct ?? p.capacidad_segura_pct,
        escenario_excedente: escenarioData.excedente,
        escenario_flete: escenarioData.flete,
        escenario_ahorro: escenarioData.ahorro,
        escenario_familias: escenarioData.familias,
      } : p
    ));
    showToast(
      '✓ Escenario Guardado en Bitácora',
      escenarioData.resumen || 'Escenario What-If vinculado al proyecto.'
    );
  };

  return (
    <div className="flex h-screen bg-[#F0F1F3] text-[#111F1A] overflow-hidden font-sans">
      
      {/* Toast Notifier */}
      {toast && (
        <div className="fixed top-5 right-6 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="bg-[#1A4D3E] text-white px-4 py-3 rounded-xl shadow-lg border border-[#C5DACF]/30 flex items-center gap-3">
            <CheckCircle2 className="w-4 h-4 text-[#E7FFFB] shrink-0" />
            <div className="text-xs">
              <p className="font-bold">{toast.title}</p>
              <p className="text-[#E7FFFB] text-[11px]">{toast.message}</p>
            </div>
          </div>
        </div>
      )}

      {/* 1. SIDEBAR IZQUIERDO ESTÁNDAR (Fijo, 240px, fondo #FFFFFF, borde derecho 1px #E3E5E7) */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        highDeviationCount={highDeviationCount}
        onOpenStockModal={() => setIsStockModalOpen(true)}
      />

      {/* 2. ÁREA PRINCIPAL CON HEADER SUPERIOR */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        
        {/* BARRA SUPERIOR (HEADER GLOBAL) */}
        <Header
          activeViewTitle={activeViewTitle}
          selectedBase={selectedBase}
          setSelectedBase={setSelectedBase}
          selectedEje={selectedEje}
          setSelectedEje={setSelectedEje}
          onOpenFieldReportModal={() => setIsFieldReportModalOpen(true)}
        />

        {/* 3. CONTENIDO PRINCIPAL (Padding 24px sobre fondo #F0F1F3) */}
        <main className="flex-1 overflow-y-auto p-6 max-w-7xl w-full mx-auto">
          
          {/* VISTA 1: Resumen General */}
          {currentTab === 'resumen' && (
            <OverviewView
              filteredProjects={filteredProjects}
              selectedEje={selectedEje}
              selectedBase={selectedBase}
              onNavigateTab={(tab) => setCurrentTab(tab)}
              onSelectProjectDetail={(p) => setDrawerProject(p)}
            />
          )}

          {/* VISTA 2: Viabilidad y Clima */}
          {currentTab === 'viabilidad' && (
            <ViabilityView
              filteredProjects={filteredProjects}
              onOpenDrawer={(p) => setDrawerProject(p)}
            />
          )}

          {/* VISTA 3: Auditoría de Metas IA */}
          {currentTab === 'auditoria' && (
            <ValidationView
              filteredProjects={filteredProjects}
              onConfirmSafeCapacity={handleConfirmSafeCapacity}
            />
          )}

          {/* VISTA 4: Simulador What-If */}
          {currentTab === 'simulador' && (
            <WhatIfView
              selectedEje={selectedEje}
              selectedBase={selectedBase}
              filteredProjects={filteredProjects}
              preselectedProjectId={simulatorPreselect?.projectId}
              preselectedBase={simulatorPreselect?.base}
              onScenarioSaved={handleSaveScenarioToProject}
              onClearPreselect={() => setSimulatorPreselect(null)}
            />
          )}

        </main>
      </div>

      {/* Panel Lateral Deslizable (Drawer) */}
      <ProjectDrawer
        project={drawerProject}
        onClose={() => setDrawerProject(null)}
        onApproveDecision={handleApproveDecisionFromDrawer}
        onApproveProjectDecision={handleApproveProjectDecision}
        onRatificarOrdenLogistica={handleRatificarOrdenLogistica}
        onNavigateToSimulator={handleNavigateToSimulatorWithProject}
      />

      {/* Modal de Alerta de Almacenes P1 */}
      <StockDeficitModal
        isOpen={isStockModalOpen}
        onClose={() => setIsStockModalOpen(false)}
      />

      {/* Modal de Registro de Reporte de Campo (App P1) */}
      <FieldReportModal
        isOpen={isFieldReportModalOpen}
        onClose={() => setIsFieldReportModalOpen(false)}
        projects={projects}
        onSubmit={handleSaveFieldReport}
      />

    </div>
  );
}
