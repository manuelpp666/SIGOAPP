import React, { useState } from 'react';
import { 
  Warehouse, 
  Package, 
  AlertTriangle, 
  ArrowRightLeft, 
  QrCode, 
  Plus, 
  Search, 
  Filter, 
  CheckCircle2, 
  Truck, 
  Clock,
  Layers,
  FileText
} from 'lucide-react';
import { WAREHOUSES } from '../data/mockData';

export default function WarehouseView({ onOpenQRModal }) {
  const [activeTab, setActiveTab] = useState('inventario'); // 'inventario' | 'ordenes'
  const [selectedWarehouseId, setSelectedWarehouseId] = useState('lavasen');
  const [filterCategory, setFilterCategory] = useState('todas');
  const [searchTerm, setSearchTerm] = useState('');
  const [movementSuccess, setMovementSuccess] = useState(false);

  // Insumos inventario data
  const inventoryItems = [
    {
      id: 'INS-01',
      code: 'FER-NPK-2020',
      name: 'Fertilizante Compuesto NPK 20-20-20',
      category: 'agricola',
      warehouse: 'lavasen',
      warehouseName: 'Almacén Lavasen',
      stockActual: 450,
      stockMinimo: 300,
      unit: 'sacos 50kg',
      status: 'optimo',
      statusLabel: 'Stock Óptimo',
      projectsAllocated: 'Siembra Papa Nativa Chugay',
      lastMovement: 'Ingreso hace 2 días (Guía P1-889)'
    },
    {
      id: 'INS-02',
      code: 'SEM-PAP-TUM',
      name: 'Semilla Certificada Papa Amarilla Tumbay',
      category: 'agricola',
      warehouse: 'lavasen',
      warehouseName: 'Almacén Lavasen',
      stockActual: 12000,
      stockMinimo: 8000,
      unit: 'kg',
      status: 'optimo',
      statusLabel: 'Stock Óptimo',
      projectsAllocated: 'Siembra Papa Nativa Chugay',
      lastMovement: 'Recepcionado de INIA Huamachuco'
    },
    {
      id: 'INS-03',
      code: 'TUB-HDP-02',
      name: 'Tubería 2" HDPE Clase 10 (Rollo 100m)',
      category: 'riego',
      warehouse: 'maranon',
      warehouseName: 'Almacén Marañón',
      stockActual: 38,
      stockMinimo: 20,
      unit: 'rollos (3,800m)',
      status: 'excedente',
      statusLabel: 'Excedente (+15%)',
      projectsAllocated: 'Riego Palta Hass Chuquitambo',
      lastMovement: 'Despacho parcial a sector El Molino'
    },
    {
      id: 'INS-04',
      code: 'VAL-SEC-02',
      name: 'Válvula de Paso Esférica PVC 2"',
      category: 'riego',
      warehouse: 'maranon',
      warehouseName: 'Almacén Marañón',
      stockActual: 65,
      stockMinimo: 40,
      unit: 'unidades',
      status: 'optimo',
      statusLabel: 'Stock Óptimo',
      projectsAllocated: 'Riego Palta Hass Chuquitambo',
      lastMovement: 'Stock consolidado en Marañón'
    },
    {
      id: 'INS-05',
      code: 'CEM-MS-425',
      name: 'Cemento Portland Tipo MS (Resistente a Sulfatos)',
      category: 'construccion',
      warehouse: 'pataz',
      warehouseName: 'Almacén Pataz',
      stockActual: 45,
      stockMinimo: 125,
      unit: 'bolsas 42.5kg',
      status: 'deficit',
      statusLabel: 'Déficit Crítico (-80 bolsas)',
      projectsAllocated: 'Mejoramiento Canal JASS Pías',
      lastMovement: 'Consumo acelerado en cuadrilla'
    },
    {
      id: 'INS-06',
      code: 'BIO-INS-ECO',
      name: 'Bioinsecticida Orgánico Certificado (Bacillus)',
      category: 'agricola',
      warehouse: 'maranon',
      warehouseName: 'Almacén Marañón',
      stockActual: 15,
      stockMinimo: 60,
      unit: 'litros',
      status: 'deficit',
      statusLabel: 'Quiebre de Stock (-55%)',
      projectsAllocated: 'Quinua Andina Tayabamba',
      lastMovement: 'Lote retenido en Trujillo por control'
    },
    {
      id: 'INS-07',
      code: 'KIT-CLO-DRP',
      name: 'Kit de Cloración por Goteo Drip-Chlor JASS',
      category: 'agua',
      warehouse: 'pataz',
      warehouseName: 'Almacén Pataz',
      stockActual: 18,
      stockMinimo: 10,
      unit: 'sistemas',
      status: 'optimo',
      statusLabel: 'Stock Óptimo',
      projectsAllocated: 'Saneamiento Huaylillas',
      lastMovement: 'Calibración técnica completada'
    }
  ];

  // Filtered by warehouse card or search
  const displayedItems = inventoryItems.filter(item => {
    const matchesWarehouse = selectedWarehouseId === 'all' || item.warehouse === selectedWarehouseId;
    const matchesCategory = filterCategory === 'todas' || item.category === filterCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.code.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesWarehouse && matchesCategory && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Header section with exact palette tokens */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#0A3426] bg-[#E1EEE7] px-2 py-0.5 rounded">
                CONTROL LOGÍSTICO
              </span>
              <span className="text-xs text-[#5A605C]">
                Sincronización P1 Almacenes Offline
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#111F1A] mt-1">
              Inventario de Insumos y Materiales de Cartera
            </h2>
            <p className="text-xs text-[#5A605C] mt-0.5">
              Control de existencias físicas en tiempo real cruzado con la demanda de los 27 proyectos POA 2026.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={onOpenQRModal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E3E5E7] text-[#0A3426] text-xs font-bold hover:bg-[#E8EDE9] transition-colors"
            >
              <QrCode className="w-4 h-4 text-[#0A3426]" />
              Escanear QR
            </button>

            <button
              onClick={() => {
                setMovementSuccess(true);
                setTimeout(() => setMovementSuccess(false), 3000);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1A4D3E] hover:bg-[#0A3426] text-white text-xs font-bold shadow-sm transition-colors active:scale-98"
            >
              <Plus className="w-4 h-4 text-[#E7FFFB]" />
              Registrar movimiento
            </button>
          </div>
        </div>

        {movementSuccess && (
          <div className="mt-4 p-3 bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-xl flex items-center justify-between text-xs text-[#0A3426]">
            <span className="font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
              Movimiento registrado con éxito en App Offline P1 y sincronizado con SISGEAP.
            </span>
            <span className="font-mono text-[10px] bg-white px-2 py-0.5 rounded border border-[#C5DACF]">
              MOV-P1-2026-904
            </span>
          </div>
        )}
      </div>

      {/* 3 Warehouse Cards (Card seleccionada: Verde primario #1A4D3E con texto blanco y subtítulos #E7FFFB) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {WAREHOUSES.map((wh) => {
          const isSelected = selectedWarehouseId === wh.id;
          return (
            <div
              key={wh.id}
              onClick={() => setSelectedWarehouseId(wh.id)}
              className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden ${
                isSelected
                  ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] shadow-sm'
                  : 'bg-white text-[#111F1A] border-[#E3E5E7] hover:border-[#1A4D3E]/40'
              }`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className={`text-[10px] uppercase font-bold tracking-wider ${
                    isSelected ? 'text-[#E7FFFB]' : 'text-[#5A605C]'
                  }`}>
                    Base logística · {wh.base.split(' ')[1]}
                  </span>
                  <h3 className={`text-base font-bold mt-0.5 ${isSelected ? 'text-white' : 'text-[#111F1A]'}`}>
                    {wh.name}
                  </h3>
                  <p className={`text-xs mt-0.5 ${isSelected ? 'text-[#E7FFFB]' : 'text-[#5A605C]'}`}>
                    {wh.location}
                  </p>
                </div>

                {wh.deficitCount > 0 ? (
                  <span className="bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/40 text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                    {wh.deficitCount} déficits
                  </span>
                ) : (
                  <span className="bg-[#E1EEE7] text-[#1B6B3A] text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0">
                    Balance OK
                  </span>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-white/10 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className={isSelected ? 'text-[#E7FFFB]' : 'text-[#5A605C]'}>Ítems activos:</span>
                  <span className="font-bold">{wh.stockItemsCount} insumos</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className={isSelected ? 'text-[#E7FFFB]' : 'text-[#5A605C]'}>Ocupación:</span>
                  <span className="font-bold">{wh.storageCapacityUsed}% de m²</span>
                </div>
              </div>

              {/* Progress bar */}
              <div className={`mt-3 w-full h-1.5 rounded-full overflow-hidden ${isSelected ? 'bg-white/20' : 'bg-[#F0F1F3]'}`}>
                <div 
                  className={`h-full rounded-full ${isSelected ? 'bg-[#E7FFFB]' : 'bg-[#1A4D3E]'}`}
                  style={{ width: `${wh.storageCapacityUsed}%` }}
                ></div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs Container: Verde grisáceo claro #E8EDE9 */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
        {/* Contenedor pestañas #E8EDE9 */}
        <div className="bg-[#E8EDE9] p-2 flex items-center justify-between border-b border-[#E3E5E7]">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('inventario')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'inventario'
                  ? 'bg-[#1A4D3E] text-white shadow-2xs'
                  : 'text-[#0A3426] hover:bg-white/50'
              }`}
            >
              Inventario de Insumos
            </button>
            <button
              onClick={() => setActiveTab('ordenes')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${
                activeTab === 'ordenes'
                  ? 'bg-[#1A4D3E] text-white shadow-2xs'
                  : 'text-[#0A3426] hover:bg-white/50'
              }`}
            >
              Órdenes de Compra y Despacho
              <span className="bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/40 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                2
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Chip "3 insumos" menta suave #E1EEE7 con texto verde oscuro #0A3426 */}
            <span className="bg-[#E1EEE7] text-[#0A3426] text-xs font-bold px-2.5 py-1 rounded-full border border-[#C5DACF]">
              {displayedItems.length} insumos en vista
            </span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="p-4 bg-white border-b border-[#E3E5E7] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#5A605C]">Filtrar rubro:</span>
            {[
              { id: 'todas', label: 'Todas' },
              { id: 'agricola', label: 'Agrícola' },
              { id: 'riego', label: 'Riego' },
              { id: 'construccion', label: 'Construcción' },
              { id: 'agua', label: 'Agua / JASS' }
            ].map(cat => (
              <button
                key={cat.id}
                onClick={() => setFilterCategory(cat.id)}
                className={`px-2.5 py-1 text-xs rounded-lg border transition-all ${
                  filterCategory === cat.id
                    ? 'bg-[#1A4D3E] text-white border-[#1A4D3E] font-semibold'
                    : 'bg-white text-[#5A605C] border-[#E3E5E7] hover:bg-[#F0F1F3]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-[#5A605C] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por código o insumo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#E3E5E7] rounded-lg text-xs text-[#111F1A] placeholder-[#5A605C] focus:outline-none focus:border-[#1A4D3E]"
            />
          </div>
        </div>

        {/* Inventory List Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F0F1F3]/50 text-[11px] font-bold uppercase tracking-wider text-[#5A605C] border-b border-[#E3E5E7]">
                <th className="py-3 px-4">Código / Insumo</th>
                <th className="py-3 px-4">Almacén P1</th>
                <th className="py-3 px-4">Stock Físico Actual</th>
                <th className="py-3 px-4">Estado de Cobertura</th>
                <th className="py-3 px-4">Proyecto Asignado</th>
                <th className="py-3 px-4">Último Movimiento P1</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E5E7]">
              {displayedItems.map((item) => (
                <tr key={item.id} className="hover:bg-[#F0F1F3]/30 transition-colors">
                  <td className="py-3 px-4">
                    <span className="font-mono text-[10px] text-[#5A605C] block">{item.code}</span>
                    <span className="font-bold text-[#111F1A] text-xs">{item.name}</span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-medium text-[#0A3426] bg-[#E8EDE9] px-2 py-0.5 rounded text-[11px]">
                      {item.warehouseName}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-bold text-sm text-[#111F1A]">
                      {item.stockActual.toLocaleString('es-PE')}
                    </span>{' '}
                    <span className="text-[11px] text-[#5A605C]">{item.unit}</span>
                  </td>
                  <td className="py-3 px-4">
                    {item.status === 'optimo' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E1EEE7] text-[#1B6B3A]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1B6B3A]"></span>
                        {item.statusLabel}
                      </span>
                    )}
                    {item.status === 'excedente' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#E1EEE7] text-[#1A4D3E]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#1A4D3E]"></span>
                        {item.statusLabel}
                      </span>
                    )}
                    {item.status === 'deficit' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#FFF4E6] text-[#B62F2C] border border-[#B62F2C]/30 animate-pulse">
                        <AlertTriangle className="w-3 h-3 text-[#B62F2C]" />
                        {item.statusLabel}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-[#5A605C] font-medium">
                    {item.projectsAllocated}
                  </td>
                  <td className="py-3 px-4 text-[#68706C] text-[11px]">
                    {item.lastMovement}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
