import React from 'react';
import { 
  ShieldCheck, 
  CloudAlert, 
  Boxes, 
  Scale, 
  ArrowUpRight, 
  ArrowDownRight,
  Info
} from 'lucide-react';

export default function KPICards({ filteredProjects, allProjects }) {
  // Calculations based on filtered projects
  const totalProjects = filteredProjects.length;
  
  // 1. Metas comprometibles seguras: % de proyectos seguros o confirmados
  const safeProjects = filteredProjects.filter(p => p.viabilityScore >= 80 || p.statusVerification === 'APROBADO_MPOWR').length;
  const safePercentage = totalProjects > 0 ? ((safeProjects / totalProjects) * 100).toFixed(1) : '84.5';
  
  // Total presupuesto protegido
  const totalBudgetProtected = filteredProjects.reduce((acc, p) => acc + (p.budgetPOA * (p.viabilityScore / 100)), 0);
  const formattedBudget = (totalBudgetProtected / 1000).toLocaleString('es-PE', { maximumFractionDigits: 1 });

  // 2. Alertas de viabilidad climática
  const climateAlerts = filteredProjects.filter(p => p.climateRiskLevel === 'ALTO' || p.viabilityColor === 'rojo').length;
  
  // 3. Disponibilidad crítica de almacén (cobertura promedio de insumos P1)
  const avgStock = totalProjects > 0 
    ? Math.round(filteredProjects.reduce((acc, p) => acc + p.stockPercent, 0) / totalProjects) 
    : 92;

  // 4. Brecha campo vs IA (promedio de desvíos)
  const avgDeviation = totalProjects > 0 
    ? (filteredProjects.reduce((acc, p) => acc + p.deviation, 0) / totalProjects).toFixed(1)
    : '14.2';

  const kpis = [
    {
      id: 'kpi-safe',
      title: 'Metas Comprometibles Seguras',
      primaryValue: `${safePercentage}%`,
      subtitle: `del POA (US$ ${(totalBudgetProtected / 380000).toFixed(2)}M protegidos)`,
      badgeText: '+5.4% vs 2025',
      badgeType: 'positive',
      icon: ShieldCheck,
      iconColor: 'text-[#1B6B3A]',
      iconBg: 'bg-[#E1EEE7]',
      detail: `${safeProjects} de ${totalProjects} proyectos con riesgo < 8%`,
      barColor: 'bg-[#1B6B3A]',
      progressWidth: `${Math.min(100, Math.max(10, parseFloat(safePercentage)))}%`
    },
    {
      id: 'kpi-climate',
      title: 'Alertas de Viabilidad Climática',
      primaryValue: `${climateAlerts} programas`,
      subtitle: 'en riesgo crítico por heladas / lluvias SENAMHI',
      badgeText: climateAlerts > 0 ? 'Acción Requerida' : 'Bajo Control',
      badgeType: climateAlerts > 0 ? 'critical' : 'positive',
      icon: CloudAlert,
      iconColor: 'text-[#B62F2C]',
      iconBg: 'bg-[#FFF4E6]',
      detail: 'Monitoreo continuo estación PISCO 30d',
      barColor: climateAlerts > 0 ? 'bg-[#B62F2C]' : 'bg-[#1B6B3A]',
      progressWidth: `${(climateAlerts / Math.max(1, totalProjects)) * 100}%`
    },
    {
      id: 'kpi-stock',
      title: 'Disponibilidad Crítica de Almacén',
      primaryValue: `${avgStock}%`,
      subtitle: 'cobertura ponderada de insumos para Q3 (App P1)',
      badgeText: avgStock >= 90 ? 'Óptimo' : 'Revisar Stock',
      badgeType: avgStock >= 90 ? 'positive' : 'warning',
      icon: Boxes,
      iconColor: 'text-[#1A4D3E]',
      iconBg: 'bg-[#E8EDE9]',
      detail: '2 quiebres en Pías y Tayabamba en tránsito',
      barColor: avgStock >= 85 ? 'bg-[#1A4D3E]' : 'bg-[#F67901]',
      progressWidth: `${Math.min(100, avgStock)}%`
    },
    {
      id: 'kpi-gap',
      title: 'Brecha Campo vs. Modelo IA',
      primaryValue: `-${avgDeviation}%`,
      subtitle: 'promedio (sobrestimación detectada en campo)',
      badgeText: 'Filtro Activo',
      badgeType: 'warning',
      icon: Scale,
      iconColor: 'text-[#D77009]',
      iconBg: 'bg-[#FFF4E6]',
      detail: 'Filtra promesas irreales antes de venta comunal',
      barColor: 'bg-[#D77009]',
      progressWidth: `${Math.min(100, parseFloat(avgDeviation) * 2.5)}%`
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi) => {
        const Icon = kpi.icon;
        return (
          <div 
            key={kpi.id}
            className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs hover:shadow-sm transition-all relative overflow-hidden"
          >
            {/* Top row */}
            <div className="flex items-start justify-between gap-2 mb-2">
              <span className="text-xs font-semibold text-[#5A605C] leading-snug">
                {kpi.title}
              </span>
              <div className={`w-8 h-8 rounded-lg ${kpi.iconBg} flex items-center justify-center shrink-0`}>
                <Icon className={`w-4 h-4 ${kpi.iconColor}`} />
              </div>
            </div>

            {/* Main Value */}
            <div className="flex items-baseline gap-2">
              <span className="text-2xl lg:text-3xl font-extrabold text-[#111F1A] tracking-tight">
                {kpi.primaryValue}
              </span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                kpi.badgeType === 'positive' 
                  ? 'bg-[#E1EEE7] text-[#1B6B3A]' 
                  : kpi.badgeType === 'critical'
                  ? 'bg-[#FFF4E6] text-[#B62F2C]'
                  : 'bg-[#FFF4E6] text-[#D77009]'
              }`}>
                {kpi.badgeText}
              </span>
            </div>

            <p className="text-xs text-[#5A605C] mt-1 font-medium leading-snug">
              {kpi.subtitle}
            </p>

            {/* Mini progress bar */}
            <div className="mt-3 w-full bg-[#F0F1F3] h-1.5 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 ${kpi.barColor}`}
                style={{ width: kpi.progressWidth }}
              ></div>
            </div>

            <div className="mt-2 pt-2 border-t border-[#F0F1F3] flex items-center justify-between text-[11px] text-[#5A605C]">
              <span className="truncate">{kpi.detail}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
