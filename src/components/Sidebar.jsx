import React from 'react';
import { 
  LayoutDashboard, 
  CloudSun, 
  ShieldCheck, 
  Sliders, 
  AlertTriangle 
} from 'lucide-react';

export default function Sidebar({ 
  currentTab, 
  setCurrentTab, 
  highDeviationCount,
  onOpenStockModal 
}) {
  const menuItems = [
    {
      id: 'resumen',
      label: 'Resumen General',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'viabilidad',
      label: 'Viabilidad y Clima',
      icon: CloudSun,
      badge: null
    },
    {
      id: 'auditoria',
      label: 'Auditoría de Metas IA',
      icon: ShieldCheck,
      badge: highDeviationCount > 0 ? String(highDeviationCount) : null
    },
    {
      id: 'simulador',
      label: 'Simulador What-If',
      icon: Sliders,
      badge: null
    }
  ];

  return (
    <aside className="w-[240px] min-w-[240px] max-w-[240px] bg-white border-r border-[#E3E5E7] flex flex-col justify-between h-screen sticky top-0 z-20 select-none">
      <div className="p-4 space-y-6">
        
        {/* Encabezado del Sidebar: Logo SP en verde #1A4D3E + Título */}
        <div className="flex items-center gap-3 pb-3 border-b border-[#F0F1F3]">
          <div className="w-9 h-9 rounded-lg bg-[#1A4D3E] flex items-center justify-center text-white font-bold text-sm shadow-2xs shrink-0">
            SP
          </div>
          <div className="min-w-0">
            <h1 className="text-sm font-bold text-[#111F1A] leading-tight truncate">
              SIGO-Pataz
            </h1>
            <p className="text-[11px] text-[#5A605C] leading-tight truncate">
              Asociación Pataz • POA 2026
            </p>
          </div>
        </div>

        {/* Enlaces de navegación vertical (SaaS moderno sin tarjetas de filtro) */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-[#1A4D3E] text-white shadow-2xs'
                    : 'text-[#111F1A] hover:bg-[#F0F1F3]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#1A4D3E]'}`} />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge && (
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded-full shrink-0 ${
                    isActive
                      ? 'bg-[#E1EEE7] text-[#0A3426]'
                      : 'bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/40'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Pie del Sidebar: Alerta compacta única */}
      <div className="p-3 border-t border-[#E3E5E7] bg-white">
        <div className="relative overflow-hidden bg-[#FFF4E6] border border-[#F67901]/30 rounded-lg p-2.5 pl-3">
          {/* Borde izquierdo 3px #F67901 */}
          <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-[#F67901]"></div>
          
          <div className="flex items-start justify-between gap-1.5">
            <div className="flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[#B62F2C] shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-bold text-[#111F1A] leading-tight">
                  Alerta de Almacén P1
                </p>
                <p className="text-[10px] text-[#5A605C] leading-tight mt-0.5">
                  Déficit de stock en Pías y Tayabamba
                </p>
              </div>
            </div>
            <button
              onClick={onOpenStockModal}
              className="text-[11px] font-bold text-[#B62F2C] hover:underline whitespace-nowrap self-center"
            >
              Ver ›
            </button>
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[10px] text-[#5A605C] px-1">
          <span>COBIT 2019 MEA01</span>
          <span className="font-mono text-[#0A3426]">POA 2026</span>
        </div>
      </div>
    </aside>
  );
}
