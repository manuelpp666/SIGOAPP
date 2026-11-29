import React, { useState } from 'react';
import { 
  CheckSquare, 
  AlertTriangle, 
  ShieldCheck, 
  CheckCircle2, 
  FileCheck2, 
  Calendar, 
  UserCheck, 
  ArrowRight,
  TrendingDown,
  Sparkles,
  Search
} from 'lucide-react';
import { AUDIT_HISTORY } from '../data/mockData';

export default function VerificationQueueView({ projects, onApproveProject, onSelectProjectForValidation }) {
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [auditList, setAuditList] = useState(AUDIT_HISTORY);
  const [approvedNotification, setApprovedNotification] = useState(null);

  // Projects that have deviation > 15% or are pending
  const highDeviationProjects = projects.filter(p => p.deviation > 15);

  const handleQuickApprove = (proj) => {
    onApproveProject(
      proj.id, 
      proj.metaSafeConfirmed, 
      `Aprobación rápida de auditoría técnica por Gerencia de Operaciones. Meta segura fijada en ${proj.metaSafeConfirmed} ${proj.unit}.`
    );

    const newAuditEntry = {
      id: `AUD-${Math.floor(100 + Math.random() * 900)}`,
      projectId: proj.id,
      projectName: proj.name,
      originalDeclared: `${proj.metaDeclared} ${proj.unit}`,
      approvedSafe: `${proj.metaSafeConfirmed} ${proj.unit} (Meta Segura Confirmada)`,
      validator: 'Ing. Juan Silva (Gerente de Operaciones)',
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      status: 'Registrado en SISGEAP ERP y MPOWR Envision',
      note: 'Validado tras cotejo de riesgo agroclimático y almacén P1.'
    };

    setAuditList([newAuditEntry, ...auditList]);
    setApprovedNotification(proj.shortName);
    setTimeout(() => setApprovedNotification(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl p-5 shadow-2xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#B62F2C] bg-[#FFF4E6] px-2 py-0.5 rounded">
                REGLA DE CONTROL OETI 2 / COBIT MEA01
              </span>
              <span className="text-xs text-[#5A605C]">
                Bloqueo Preventivo ante Desvío &gt; 15%
              </span>
            </div>
            <h2 className="text-xl font-bold text-[#111F1A] mt-1">
              Cola de Verificación Técnica & MPOWR Envision
            </h2>
            <p className="text-xs text-[#5A605C] mt-0.5">
              Todo proyecto cuya promesa en campo exceda en más del 15% la proyección bio-climática de la IA queda bloqueado hasta confirmación del comité técnico.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="bg-[#FFF4E6] text-[#D77009] border border-[#F67901]/40 text-xs font-bold px-3 py-1.5 rounded-xl">
              {highDeviationProjects.filter(p => p.statusVerification !== 'APROBADO_MPOWR').length} Pendientes de Auditoría
            </span>
          </div>
        </div>

        {approvedNotification && (
          <div className="mt-4 p-3 bg-[#E1EEE7] border border-[#1B6B3A]/40 rounded-xl flex items-center justify-between text-xs text-[#0A3426] animate-in fade-in">
            <span className="font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1B6B3A]" />
              Proyecto "{approvedNotification}" auditado y aprobado exitosamente para MPOWR Envision.
            </span>
            <span className="text-[10px] font-mono bg-white px-2 py-0.5 rounded border border-[#C5DACF] font-bold">
              SINCRONIZADO SISGEAP
            </span>
          </div>
        )}
      </div>

      {/* Projects with High Deviation */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E5E7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#B62F2C]" />
            <h3 className="text-sm font-bold text-[#111F1A]">
              Proyectos en Cola de Revisión Obligatoria (Desvío Crítico)
            </h3>
          </div>
          <span className="text-xs text-[#5A605C]">
            Tolerancia institucional: Máx 15%
          </span>
        </div>

        <div className="divide-y divide-[#E3E5E7]">
          {highDeviationProjects.map((p) => {
            const isApproved = p.statusVerification === 'APROBADO_MPOWR';
            return (
              <div 
                key={p.id}
                className="p-4 sm:p-5 hover:bg-[#F0F1F3]/30 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#1A4D3E] bg-[#E1EEE7] px-2 py-0.5 rounded">
                      {p.id}
                    </span>
                    <h4 className="text-sm font-bold text-[#111F1A]">
                      {p.name}
                    </h4>
                    {isApproved ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#1B6B3A] bg-[#E1EEE7] px-2 py-0.5 rounded-full">
                        <CheckCircle2 className="w-3 h-3" /> Auditado MPOWR
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B62F2C] bg-[#FFF4E6] px-2 py-0.5 rounded-full">
                        <AlertTriangle className="w-3 h-3" /> Bloqueado por Desvío {p.deviation}%
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-[#5A605C]">
                    Distrito: <strong className="text-[#111F1A]">{p.district}</strong> · Base: <strong className="text-[#111F1A]">{p.baseName}</strong> · Beneficiarios: {p.beneficiaries}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs pt-1">
                    <span className="text-[#5A605C]">
                      Promesa campo: <strong className="text-[#111F1A]">{p.metaDeclared} {p.unit}</strong>
                    </span>
                    <span className="text-[#D77009]">
                      Estimado IA: <strong>{p.metaEstimatedIA} {p.unit}</strong>
                    </span>
                    <span className="text-[#1A4D3E]">
                      Capacidad Segura: <strong>{p.metaSafeConfirmed} {p.unit}</strong>
                    </span>
                  </div>

                  <p className="text-[11px] text-[#5A605C] bg-[#F0F1F3] p-2 rounded-lg italic">
                    "{p.recommendationDetail}"
                  </p>
                </div>

                {/* Action buttons */}
                <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full lg:w-auto shrink-0">
                  <button
                    onClick={() => onSelectProjectForValidation(p)}
                    className="w-full sm:w-auto px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E3E5E7] text-[#111F1A] hover:bg-[#F0F1F3] transition-colors"
                  >
                    Ajustar Parámetros
                  </button>

                  {!isApproved ? (
                    <button
                      onClick={() => handleQuickApprove(p)}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold bg-[#1A4D3E] hover:bg-[#0A3426] text-white shadow-sm transition-colors flex items-center justify-center gap-1.5"
                    >
                      <ShieldCheck className="w-4 h-4 text-[#E7FFFB]" />
                      Aprobar Meta Segura
                    </button>
                  ) : (
                    <span className="text-xs font-bold text-[#1B6B3A] bg-[#E1EEE7] px-3 py-2 rounded-xl border border-[#C5DACF] flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Compromiso Certificado
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Audit History Log */}
      <div className="bg-white border border-[#E3E5E7] rounded-xl shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-[#E3E5E7] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#1A4D3E]" />
            <h3 className="text-sm font-bold text-[#111F1A]">
              Historial de Auditorías Técnicas y Certificados MPOWR Envision
            </h3>
          </div>
          <span className="text-xs text-[#5A605C]">
            Registro Inmutable de Gobernanza
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F0F1F3]/50 text-[11px] font-bold uppercase tracking-wider text-[#5A605C] border-b border-[#E3E5E7]">
                <th className="py-3 px-4">Ticket Auditoría</th>
                <th className="py-3 px-4">Proyecto / Cartera</th>
                <th className="py-3 px-4">Meta Original</th>
                <th className="py-3 px-4">Meta Segura Aprobada</th>
                <th className="py-3 px-4">Auditor Técnico</th>
                <th className="py-3 px-4">Fecha y Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E5E7]">
              {auditList.map((aud) => (
                <tr key={aud.id} className="hover:bg-[#F0F1F3]/30 transition-colors">
                  <td className="py-3 px-4 font-mono font-bold text-[#1A4D3E]">
                    {aud.id}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#111F1A]">
                    {aud.projectName}
                  </td>
                  <td className="py-3 px-4 text-[#5A605C] line-through">
                    {aud.originalDeclared}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#1B6B3A]">
                    {aud.approvedSafe}
                  </td>
                  <td className="py-3 px-4 text-[#5A605C]">
                    {aud.validator}
                  </td>
                  <td className="py-3 px-4">
                    <div className="text-[11px]">
                      <span className="text-[#5A605C] block">{aud.date}</span>
                      <span className="text-[10px] text-[#1B6B3A] font-medium bg-[#E1EEE7] px-1.5 py-0.2 rounded inline-block mt-0.5">
                        {aud.status}
                      </span>
                    </div>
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
