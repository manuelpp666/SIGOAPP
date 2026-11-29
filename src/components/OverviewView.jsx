import React from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Cell 
} from 'recharts';
import { 
  ShieldCheck, 
  Boxes, 
  DollarSign, 
  ArrowRight,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  FolderGit2
} from 'lucide-react';
import { CUMPLIMIENTO_EJES_DATA, EJES_LIST } from '../data/mockData';

export default function OverviewView({
  filteredProjects,
  selectedEje,
  selectedBase,
  onNavigateTab,
  onSelectProjectDetail
}) {
  // 1. Cálculos dinámicos para las 4 Tarjetas KPI
  const countFiltered = filteredProjects.length;

  // Presupuesto total del filtro activo
  const totalBudgetActivo = filteredProjects.reduce((acc, p) => acc + p.budgetUSD, 0);
  
  // Presupuesto seguro ponderado por viabilidad
  const safeBudget = filteredProjects.reduce((acc, p) => acc + (p.budgetUSD * (p.viabilityScore / 100)), 0);
  const safePct = totalBudgetActivo > 0 
    ? ((safeBudget / totalBudgetActivo) * 100).toFixed(1) 
    : '84.5';
  
  const formattedSafeBudget = (safeBudget / 1000000).toFixed(2);
  const formattedTotalBudget = (totalBudgetActivo / 1000000).toFixed(2);

  // Stock promedio P1 del filtro
  const avgStock = countFiltered > 0
    ? Math.round(filteredProjects.reduce((acc, p) => acc + p.stockP1, 0) / countFiltered)
    : 92;

  // Ahorro total evitado por filtro IA
  const totalSavings = filteredProjects.reduce((acc, p) => acc + p.savingsAvoidedUSD, 0);
  const formattedSavings = (totalSavings / 1000).toFixed(1);

  // Recharts Horizontal Bar Chart Data
  const chartData = CUMPLIMIENTO_EJES_DATA.map(d => ({
    ...d,
    isSelected: selectedEje === d.eje
  }));

  return (
    <div className="space-y-6">
      
      {/* 1. Fila de 4 Tarjetas KPI Dinámicas */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5A605C]">Ejecución Segura POA</p>
          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-2xl font-bold text-[#111F1A]">{safePct}%</h3>
            <span className="text-[10px] font-bold text-[#1B6B3A] bg-[#E1EEE7] px-2 py-0.5 rounded">
              Protegido
            </span>
          </div>
          <p className="text-[11px] text-[#5A605C] mt-1 truncate">
            {selectedEje === 'all' && selectedBase === 'all'
              ? 'US$ 4.25M de US$ 5.03M protegidos'
              : `US$ ${formattedSafeBudget}M de US$ ${formattedTotalBudget}M protegidos`}
          </p>
        </div>

        {/* KPI 2 */}
        <div className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5A605C]">Proyectos Monitoreados</p>
          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-2xl font-bold text-[#111F1A]">
              {selectedEje === 'all' && selectedBase === 'all'
                ? '10 de 27'
                : `${countFiltered} proyectos`}
            </h3>
            <span className="text-[10px] font-bold text-[#0A3426] bg-[#E8EDE9] px-2 py-0.5 rounded">
              POA 2026
            </span>
          </div>
          <p className="text-[11px] text-[#5A605C] mt-1 truncate">
            {selectedEje === 'all' ? 'Consolidado 5 ejes' : selectedEje}
          </p>
        </div>

        {/* KPI 3 */}
        <div className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5A605C]">Stock Almacenes (App P1)</p>
          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-2xl font-bold text-[#111F1A]">{avgStock}%</h3>
            <span className="text-[10px] font-bold text-[#1B6B3A] bg-[#E1EEE7] px-2 py-0.5 rounded">
              Inventario
            </span>
          </div>
          <p className="text-[11px] text-[#5A605C] mt-1 truncate">
            Cobertura promedio en {selectedBase === 'all' ? '3 bases' : selectedBase}
          </p>
        </div>

        {/* KPI 4 */}
        <div className="bg-white border border-[#E3E5E7] rounded-xl p-4 shadow-2xs">
          <p className="text-xs font-semibold text-[#5A605C]">Ahorro por Filtro IA</p>
          <div className="flex items-baseline justify-between mt-1">
            <h3 className="text-2xl font-bold text-[#1B6B3A]">US$ {formattedSavings}k</h3>
            <span className="text-[10px] font-bold text-[#1B6B3A] bg-[#E1EEE7] px-2 py-0.5 rounded">
              Evitado
            </span>
          </div>
          <p className="text-[11px] text-[#5A605C] mt-1 truncate">
            Riesgo climático y desbalance mitigado
          </p>
        </div>
      </div>

      {/* 2. Sección Media en 2 Columnas (60% / 40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Izquierda (60%): Gráfico de barras horizontales (Recharts) */}
        <div className="lg:col-span-7 bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F1F3]">
            <div>
              <h3 className="text-sm font-bold text-[#111F1A]">
                Cumplimiento Proyectado (%) por Eje Estratégico
              </h3>
              <p className="text-xs text-[#5A605C] mt-0.5">
                Capacidad de logro seguro de metas ante condiciones de almacén y clima
              </p>
            </div>
            {selectedEje !== 'all' && (
              <span className="text-[11px] font-bold text-[#0A3426] bg-[#E1EEE7] px-2 py-0.5 rounded">
                Filtro: {selectedEje}
              </span>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 25, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" horizontal={false} />
                <XAxis 
                  type="number" 
                  domain={[0, 100]} 
                  unit="%" 
                  tick={{ fill: '#5A605C', fontSize: 11 }}
                  axisLine={{ stroke: '#E3E5E7' }}
                  tickLine={false}
                />
                <YAxis 
                  dataKey="eje" 
                  type="category" 
                  width={130}
                  tick={{ fill: '#111F1A', fontSize: 11, fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip 
                  formatter={(value) => [`${value}%`, 'Cumplimiento']}
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E3E5E7', borderRadius: '8px', fontSize: '12px' }}
                />
                <Bar dataKey="cumplimiento" radius={[0, 4, 4, 0]} barSize={18}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.isSelected ? '#1A4D3E' : (selectedEje === 'all' ? '#1A4D3E' : '#A0AEC0')} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-[#F0F1F3] flex items-center justify-between text-xs text-[#5A605C]">
            <span>Cartera institucional de 5 ejes estratégicos POA 2026</span>
            <span className="font-bold text-[#1A4D3E]">Meta Global &gt; 85%</span>
          </div>
        </div>

        {/* Derecha (40%): Decisiones Gerenciales Prioritarias */}
        <div className="lg:col-span-5 bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F1F3]">
            <div>
              <h3 className="text-sm font-bold text-[#111F1A]">
                Decisiones Gerenciales Prioritarias
              </h3>
              <p className="text-xs text-[#5A605C] mt-0.5">
                Acciones requeridas para el filtro actual ({countFiltered} proyectos)
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('viabilidad')}
              className="text-xs font-semibold text-[#1A4D3E] hover:underline flex items-center gap-0.5"
            >
              Ver tabla
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 max-h-[370px] overflow-y-auto pr-1.5 scrollbar-thin">
            {filteredProjects.map((p) => {
              const badgeBg = p.viabilityColor === 'verde'
                ? 'bg-[#E1EEE7] text-[#1B6B3A]'
                : p.viabilityColor === 'naranja'
                ? 'bg-[#FFF4E6] text-[#D77009]'
                : 'bg-[#FFF4E6] text-[#B62F2C]';

              return (
                <div 
                  key={p.id}
                  className="p-2.5 rounded-lg border border-[#E3E5E7] hover:border-[#1A4D3E]/40 transition-colors flex items-center justify-between gap-3 bg-white"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${badgeBg}`}>
                        {p.viabilityScore}%
                      </span>
                      <p className="text-xs font-bold text-[#111F1A] truncate">
                        {p.name}
                      </p>
                    </div>
                    <p className="text-[11px] text-[#5A605C] mt-0.5 truncate">
                      {p.decision}
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      if (p.deviation > 15) {
                        onNavigateTab('auditoria');
                      } else {
                        onNavigateTab('viabilidad');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E3E5E7] hover:bg-[#E8EDE9] text-[#0A3426] text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 shadow-2xs"
                  >
                    Gestionar
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#F0F1F3] flex items-center justify-between text-xs text-[#5A605C]">
            <span>Priorizado por desvío e impacto</span>
            <span className="font-semibold text-[#0A3426]">P1 • SISGEAP Conectado</span>
          </div>
        </div>

      </div>

    </div>
  );
}
