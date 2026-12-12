import React from 'react';
import { Info } from 'lucide-react';

export function RiskBadge({ risk }: { risk: string }) {
  const styles: Record<string, string> = {
    'Highly Reliable': 'bg-emerald-50 text-emerald-800 border-emerald-200',
    'Moderately Reliable': 'bg-amber-50 text-amber-800 border-amber-200',
    'High Risk': 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[risk] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {risk}
    </span>
  );
}

export function QualityBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    Approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    Conditional: 'bg-amber-50 text-amber-800 border-amber-200',
    Rejected: 'bg-rose-50 text-rose-800 border-rose-200',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

export function DemoBanner({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg bg-[#edf2e7] border border-[#cddbc0] text-[#274129] text-xs leading-relaxed">
      <Info className="w-4 h-4 text-[#4b6b3c] shrink-0 mt-0.5" />
      <span>{text}</span>
    </div>
  );
}

interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: 'forest' | 'olive' | 'amber' | 'rose';
}

export function KpiCard({ title, value, subtitle, icon, accent = 'forest' }: KpiCardProps) {
  const iconBg: Record<string, string> = {
    forest: 'bg-[#113826]/10 text-[#113826]',
    olive: 'bg-[#4b6b3c]/15 text-[#4b6b3c]',
    amber: 'bg-amber-50 text-amber-700',
    rose: 'bg-rose-50 text-rose-700',
  };
  return (
    <div className="bg-white rounded-xl border border-[#e3e7de] p-4 shadow-xs hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wide leading-tight">{title}</p>
          <p className="mt-1.5 text-2xl font-bold text-[#112419] tracking-tight">{value}</p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 leading-snug">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-lg shrink-0 ${iconBg[accent]}`}>{icon}</div>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
}: {
  title: string;
  description: string;
  badge?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#e3e7de]">
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="text-xl sm:text-2xl font-bold text-[#112419] tracking-tight">{title}</h1>
          {badge && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#113826] text-[#a3e635]">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}

export function LoadingPanel({ label = 'Computing live supply-chain data...' }: { label?: string }) {
  return (
    <div className="bg-white rounded-xl border border-[#e3e7de] p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
      <div className="w-7 h-7 border-2 border-[#113826] border-t-transparent rounded-full animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
