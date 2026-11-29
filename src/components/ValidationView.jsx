import React, { useState, useEffect } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  CartesianGrid 
} from 'recharts';
import { CheckCircle2, ShieldCheck, AlertTriangle } from 'lucide-react';

export default function ValidationView({ 
  filteredProjects, 
  onConfirmSafeCapacity 
}) {
  const [selectedProjectId, setSelectedProjectId] = useState(
    filteredProjects[0]?.id || ''
  );

  useEffect(() => {
    if (filteredProjects.length > 0) {
      const exists = filteredProjects.some(p => p.id === selectedProjectId);
      if (!exists) {
        setSelectedProjectId(filteredProjects[0].id);
      }
    }
  }, [filteredProjects, selectedProjectId]);

  const currentProject = filteredProjects.find(p => p.id === selectedProjectId) || filteredProjects[0];
  const [adjustedSafeVal, setAdjustedSafeVal] = useState(currentProject?.safeCapacity || 0);
  const [showSuccessToast, setShowSuccessToast] = useState(false);

  useEffect(() => {
    if (currentProject) {
      setAdjustedSafeVal(currentProject.safeCapacity);
      setShowSuccessToast(false);
    }
  }, [currentProject]);

  // Normalizado en Porcentaje (%) de la Meta Planificada (0% a 110%)
  const chartData = filteredProjects.map(p => {
    const decPct = 100;
    const iaPct = p.cumplimiento_ia_pct !== undefined 
      ? Number(p.cumplimiento_ia_pct) 
      : Number(((p.iaEstimate / p.declared) * 100).toFixed(1));
    const safePct = p.capacidad_segura_pct !== undefined 
      ? Number(p.capacidad_segura_pct) 
      : Number(((p.safeCapacity / p.declared) * 100).toFixed(1));

    // Abreviatura clara para que quepan las 10 etiquetas perfectamente
    const shortLabel = p.name.length > 16 ? p.name.substring(0, 15) + '…' : p.name;

    return {
      id: p.id,
      name: shortLabel,
      fullName: p.name,
      eje: p.eje,
      district: p.district,
      unit: p.unit,
      rawDeclared: p.declared,
      rawIA: p.iaEstimate,
      rawSafe: p.safeCapacity,
      "Reportado en Campo": decPct,
      "Estimado Modelo IA": iaPct,
      "Capacidad Segura Aprobada": safePct
    };
  });

  const handleConfirm = () => {
    if (!currentProject) return;
    onConfirmSafeCapacity(currentProject.id, Number(adjustedSafeVal));
    setShowSuccessToast(true);
    setTimeout(() => setShowSuccessToast(false), 3500);
  };

  if (!currentProject) {
    return (
      <div className="bg-white border border-[#E3E5E7] rounded-xl p-8 text-center text-[#5A605C] text-xs">
        No hay proyectos en el filtro actual para auditar. Cambie la base o el eje en la barra superior.
      </div>
    );
  }

  const deviationCurrent = Number(((currentProject.declared - adjustedSafeVal) / currentProject.declared * 100).toFixed(1));

  return (
    <div className="space-y-6">
      
      {/* Layout en 2 Columnas (60% / 40%) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Izquierda (60% -> 7 cols): Gráfico Normalizado en % */}
        <div className="lg:col-span-7 bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-[#F0F1F3]">
            <div>
              <h3 className="text-sm font-bold text-[#111F1A]">
                Comparativo Normalizado de Cumplimiento (% Meta)
              </h3>
              <p className="text-xs text-[#5A605C] mt-0.5">
                Escala normalizada (0% a 110%) para comparar equitativamente toneladas, metros y niños
              </p>
            </div>
            <span className="text-[11px] font-bold text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
              {filteredProjects.length} proyectos
            </span>
          </div>

          <div className="h-80 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -15, bottom: 45 }}
                barCategoryGap="15%"
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F0F1F3" vertical={false} />
                <XAxis 
                  dataKey="name" 
                  interval={0}
                  angle={-35}
                  textAnchor="end"
                  height={55}
                  tick={{ fill: '#5A605C', fontSize: 10 }} 
                  axisLine={{ stroke: '#E3E5E7' }}
                  tickLine={false}
                />
                <YAxis 
                  domain={[0, 110]} 
                  unit="%" 
                  tick={{ fill: '#5A605C', fontSize: 11 }} 
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white border border-[#E3E5E7] rounded-lg p-2.5 shadow-md text-xs space-y-1">
                          <p className="font-bold text-[#111F1A]">{data.fullName}</p>
                          <p className="text-[11px] text-[#5A605C]">{data.district} • {data.eje}</p>
                          <div className="pt-1 border-t border-[#F0F1F3] space-y-0.5 font-mono text-[11px]">
                            <p className="text-[#5A605C]">Campo: {data.rawDeclared} {data.unit} (100%)</p>
                            <p className="text-[#D77009] font-bold">IA: {data.rawIA} {data.unit} ({data["Estimado Modelo IA"]}%)</p>
                            <p className="text-[#1A4D3E] font-bold">Segura: {data.rawSafe} {data.unit} ({data["Capacidad Segura Aprobada"]}%)</p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend 
                  verticalAlign="top" 
                  align="right" 
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', paddingBottom: '10px' }}
                />
                <Bar dataKey="Reportado en Campo" fill="#5A605C" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Estimado Modelo IA" fill="#D77009" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Capacidad Segura Aprobada" fill="#1A4D3E" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="pt-2 border-t border-[#F0F1F3] flex items-center justify-between text-xs text-[#5A605C]">
            <span>Gris: Campo (100%) | Naranja: Modelo IA | Verde: Capacidad Segura</span>
            <span className="font-semibold text-[#0A3426]">Tolerancia institucional: 15%</span>
          </div>
        </div>

        {/* Derecha (40% -> 5 cols): Panel de Aprobación Técnica */}
        <div className="lg:col-span-5 bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs space-y-4">
          <div className="pb-3 border-b border-[#F0F1F3]">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
              Auditoría y Compromiso
            </span>
            <h3 className="text-sm font-bold text-[#111F1A] mt-1">
              Aprobación Técnica de Compromiso
            </h3>
            <p className="text-xs text-[#5A605C] mt-0.5">
              Valida la meta que se registrará formalmente ante el Comité y MPOWR Envision.
            </p>
          </div>

          {/* Selector de Proyecto Filtrado */}
          <div>
            <label className="block text-xs font-semibold text-[#5A605C] mb-1.5">
              Seleccionar Proyecto a Auditar:
            </label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full text-xs font-semibold text-[#111F1A] bg-white border border-[#E3E5E7] rounded-lg p-2.5 focus:outline-none focus:border-[#1A4D3E] cursor-pointer"
            >
              {filteredProjects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.district}) • Brecha {p.deviation}%
                </option>
              ))}
            </select>
          </div>

          {/* Comparativo de 2 Métricas */}
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="bg-[#F0F1F3] p-2.5 rounded-lg border border-[#E3E5E7]">
              <span className="text-[10px] font-semibold text-[#5A605C] block">Reportado en Campo</span>
              <span className="text-base font-bold text-[#5A605C] mt-0.5 block">
                {currentProject.declared} {currentProject.unit}
              </span>
            </div>

            <div className="bg-[#FFF4E6] p-2.5 rounded-lg border border-[#F67901]/30">
              <span className="text-[10px] font-semibold text-[#D77009] block">Estimado Modelo IA</span>
              <span className="text-base font-bold text-[#D77009] mt-0.5 block">
                {currentProject.iaEstimate} {currentProject.unit}
              </span>
            </div>
          </div>

          {/* Input de Ajuste de Capacidad Segura */}
          <div className="bg-white p-3 rounded-lg border border-[#E3E5E7] space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="safeInput" className="font-semibold text-[#111F1A]">
                Volumen Seguro a Comprometer:
              </label>
              <span className="text-[11px] text-[#5A605C]">({currentProject.unit})</span>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="safeInput"
                type="number"
                value={adjustedSafeVal}
                onChange={(e) => setAdjustedSafeVal(e.target.value)}
                className="w-full text-sm font-bold text-[#1A4D3E] bg-[#F0F1F3] border border-[#E3E5E7] rounded-lg px-3 py-2 focus:outline-none focus:border-[#1A4D3E]"
              />
              <span className="text-xs font-semibold text-[#5A605C] shrink-0">
                {currentProject.unit}
              </span>
            </div>
            <div className="flex justify-between items-center text-[11px] pt-1">
              <span className="text-[#5A605C]">Desvío resultante:</span>
              <span className={`font-bold ${deviationCurrent > 15 ? 'text-[#B62F2C]' : 'text-[#1B6B3A]'}`}>
                {deviationCurrent}% {deviationCurrent > 15 ? '(Supera 15%)' : '(Alineado)'}
              </span>
            </div>
          </div>

          {/* Botón Primario Verde Bosque (#1A4D3E) */}
          <button
            onClick={handleConfirm}
            className="w-full py-2.5 px-4 rounded-lg text-xs font-bold bg-[#1A4D3E] hover:bg-[#0A3426] text-white shadow-sm transition-all flex items-center justify-center gap-2 active:scale-98"
          >
            <ShieldCheck className="w-4 h-4 text-[#E7FFFB]" />
            Confirmar Compromiso Oficial
          </button>

          {/* Notificación de Éxito */}
          {showSuccessToast && (
            <div className="p-3 bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-lg flex items-center gap-2 text-xs text-[#0A3426] animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A] shrink-0" />
              <span>
                Compromiso oficial de <strong>{adjustedSafeVal} {currentProject.unit}</strong> registrado para  .
              </span>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
