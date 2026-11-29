import React from 'react';
import { ChevronDown, Building2, Layers, Plus } from 'lucide-react';
import { BASES_LIST, EJES_LIST } from '../data/mockData';

export default function Header({
  activeViewTitle,
  selectedBase,
  setSelectedBase,
  selectedEje,
  setSelectedEje,
  onOpenFieldReportModal
}) {
  return (
    <header className="h-16 min-h-[64px] bg-white border-b border-[#E3E5E7] px-6 flex items-center justify-between sticky top-0 z-10 select-none">
      
      {/* Izquierda: Título dinámico + Píldora menta suave */}
      <div className="flex items-center gap-3">
        <h2 className="text-base font-bold text-[#111F1A] tracking-tight">
          {activeViewTitle}
        </h2>
        
      </div>

      {/* Derecha: Filtros Globales Funcionales, Botón de Registro Campo y Perfil */}
      <div className="flex items-center gap-3">
        {/* 1. Selector de Base Logística */}
        <div className="relative flex items-center">
          <Building2 className="w-3.5 h-3.5 text-[#5A605C] absolute left-2.5 pointer-events-none" />
          <select
            value={selectedBase}
            onChange={(e) => setSelectedBase(e.target.value)}
            className="h-9 pl-7 pr-7 text-xs font-semibold text-[#111F1A] bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E] cursor-pointer shadow-2xs appearance-none"
          >
            {BASES_LIST.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#5A605C] absolute right-2 pointer-events-none" />
        </div>

        {/* 2. Selector de Eje Estratégico */}
        <div className="relative flex items-center">
          <Layers className="w-3.5 h-3.5 text-[#5A605C] absolute left-2.5 pointer-events-none" />
          <select
            value={selectedEje}
            onChange={(e) => setSelectedEje(e.target.value)}
            className="h-9 pl-7 pr-7 text-xs font-semibold text-[#111F1A] bg-white border border-[#E3E5E7] rounded-lg focus:outline-none focus:border-[#1A4D3E] cursor-pointer shadow-2xs appearance-none max-w-[210px] truncate"
          >
            {EJES_LIST.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#5A605C] absolute right-2 pointer-events-none" />
        </div>

        {/* 3. Botón Verde Bosque: + Registrar Reporte Campo (App P1) */}
        <button
          onClick={onOpenFieldReportModal}
          className="h-9 px-3.5 bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold rounded-lg transition-all shadow-2xs flex items-center gap-1.5 shrink-0"
        >
          <Plus className="w-4 h-4 text-[#E7FFFB]" />
          <span>Registrar Reporte Campo</span>
        </button>

        {/* 4. Perfil de Usuario */}
        <div className="flex items-center gap-2 pl-2 border-l border-[#E3E5E7]">
          <div className="w-8 h-8 rounded-full bg-[#E1EEE7] border border-[#C5DACF] flex items-center justify-center font-bold text-xs text-[#0A3426] shrink-0">
            JS
          </div>
          <div className="hidden xl:block">
            <p className="text-xs font-semibold text-[#111F1A] leading-tight">Ing. Juan Silva</p>
            <p className="text-[10px] text-[#5A605C] leading-tight">Gerencia de Operaciones</p>
          </div>
        </div>
      </div>

    </header>
  );
}
