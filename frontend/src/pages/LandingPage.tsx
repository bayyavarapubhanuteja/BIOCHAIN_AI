import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Cpu,
  Factory,
  Leaf,
  Lock,
  MapPin,
  Route,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import { PageKey, UserRole } from '../types';

interface LandingPageProps {
  onEnterApp: (page?: PageKey) => void;
  userRole: UserRole;
  onChangeRole: (role: UserRole) => void;
}

export function LandingPage({ onEnterApp, userRole, onChangeRole }: LandingPageProps) {
  const [loginOpen, setLoginOpen] = useState(false);

  const workflowSteps = [
    {
      step: '01',
      title: 'PREDICT',
      desc: 'Random Forest crop residue estimation across 20 villages before harvest.',
      icon: <Sprout className="w-5 h-5" />,
    },
    {
      step: '02',
      title: 'AGGREGATE',
      desc: 'K-Means hub clustering balances farmer proximity and storage utilization.',
      icon: <Building2 className="w-5 h-5" />,
    },
    {
      step: '03',
      title: 'PROCURE',
      desc: 'LP optimizer weighs landed cost, moisture quality, and ML reliability.',
      icon: <ShieldCheck className="w-5 h-5" />,
    },
    {
      step: '04',
      title: 'OPTIMIZE',
      desc: 'Capacitated 2-Opt vehicle routing minimizes fleet fuel and empty miles.',
      icon: <Route className="w-5 h-5" />,
    },
    {
      step: '05',
      title: 'TRACK',
      desc: 'Batch QR traceability, quality inspection, and Digital Twin stress-testing.',
      icon: <Cpu className="w-5 h-5" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#f6f7f4] text-[#14231a]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#e3e7de]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#113826] text-[#a3e635] flex items-center justify-center shadow-xs">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-[#113826]">BioChain AI</div>
              <div className="text-[11px] text-slate-500">
                HP PowerLab 3.0 · HPCL Renewable & Green Energy Ltd. (HPRGE)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setLoginOpen(true)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#113826] border border-[#cdd6c4] hover:bg-[#edf2e7] transition-colors flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" /> Login
            </button>
            <button
              onClick={() => onEnterApp('dashboard')}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-[#113826] text-white hover:bg-[#184b33] transition-colors flex items-center gap-1.5 shadow-xs"
            >
              Explore Dashboard <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-[#113826] text-white relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-medium text-[#a3e635]">
              <span>Proposed for HP PowerLab 3.0</span>
              <span>·</span>
              <span>Compressed Biogas (CBG) Supply Chain</span>
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.12]">
              Intelligent Agricultural Biomass Procurement & Logistics for CBG Plants
            </h1>
            <p className="text-base sm:text-lg text-emerald-100/85 max-w-2xl leading-relaxed">
              BioChain AI unifies farmers, aggregators, transporters, and CBG plant managers on a
              single decision-support platform — replacing fragmented spot buying with ML residue
              forecasting, supplier risk scoring, MILP procurement optimization, and a live
              what-if Digital Twin.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => onEnterApp('dashboard')}
                className="px-6 py-3 rounded-xl text-sm font-bold bg-[#84cc16] text-[#0b2418] hover:bg-[#a3e635] transition-colors flex items-center gap-2 shadow-sm"
              >
                Explore Live Dashboard <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onEnterApp('digital-twin')}
                className="px-6 py-3 rounded-xl text-sm font-semibold bg-white/10 text-white border border-white/20 hover:bg-white/15 transition-colors flex items-center gap-2"
              >
                <Cpu className="w-4 h-4 text-[#a3e635]" /> Launch Digital Twin
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#0b2418]/90 border border-white/15 rounded-2xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#a3e635]">
                  Demonstration Catchment Blueprint
                </span>
                <span className="text-[11px] px-2 py-0.5 rounded bg-white/10 text-emerald-100">
                  Synthetic Demo
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'CBG Plant Demand', val: '100 TPD', sub: 'Karnal Demo Plant' },
                  { label: 'Catchment Villages', val: '20 Villages', sub: 'Paddy & Wheat Straw' },
                  { label: 'Suppliers Tracked', val: '50 FPOs/Farmers', sub: 'ML Risk Scored' },
                  { label: 'Logistics Network', val: '3 Hubs · 10 Trucks', sub: '2-Opt CVRP Routed' },
                ].map((stat) => (
                  <div key={stat.label} className="p-3.5 rounded-xl bg-white/5 border border-white/10">
                    <div className="text-[11px] text-emerald-200/75">{stat.label}</div>
                    <div className="mt-1 text-lg font-bold text-white">{stat.val}</div>
                    <div className="text-[11px] text-[#a3e635]/90">{stat.sub}</div>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-emerald-200/70 leading-relaxed">
                All KPIs, optimization outputs, and ML predictions are computed in real time by the
                FastAPI + Scikit-learn + SciPy HiGHS backend on a unified demonstration dataset.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#e3e7de] p-6 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-2">
              The Biomass Supply Challenge
            </div>
            <h2 className="text-xl font-bold text-[#112419] mb-4">
              Why CBG Plants Face Feedstock Shortages & Cost Overruns
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {[
                'Unpredictable seasonal crop residue availability across fragmented villages',
                'High transportation costs from uncoordinated, partial-load truck dispatches',
                'Lowest-price procurement traps leading to high moisture (>18%) and rejected bales',
                'Unreliable supplier delivery histories causing unscheduled digester slowdowns',
                'No simulation capability to test disruption impact before supply gaps hit',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-2 shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#cddbc0] p-6 shadow-xs">
            <div className="text-xs font-bold uppercase tracking-wider text-[#4b6b3c] mb-2">
              The BioChain AI Solution
            </div>
            <h2 className="text-xl font-bold text-[#112419] mb-4">
              Three Flagship AI & Optimization Modules Working in Concert
            </h2>
            <div className="space-y-3">
              {[
                {
                  title: '1. AI Crop Residue Prediction Engine',
                  desc: 'Random Forest regression + transparent agronomic formula estimates village & crop-wise collectible biomass.',
                },
                {
                  title: '2. Intelligent Supplier Reliability & Risk Prediction',
                  desc: 'Random Forest classifier scores on-time fulfilment, moisture consistency & delays to guard procurement.',
                },
                {
                  title: '3. Biomass Digital Twin – What-If Simulator',
                  desc: 'Interactive Leaflet network simulator stress-tests 20% supply drops, 15% freight hikes, and +30% demand surges.',
                },
              ].map((feat) => (
                <div key={feat.title} className="p-3 rounded-xl bg-[#f6f7f4] border border-[#e3e7de]">
                  <div className="text-sm font-semibold text-[#113826] flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#4b6b3c] shrink-0" />
                    {feat.title}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 pl-6">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Central Workflow */}
      <section className="bg-white border-y border-[#e3e7de] py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4b6b3c]">
              End-to-End Operational Flow
            </span>
            <h2 className="mt-1 text-2xl font-bold text-[#112419]">
              PREDICT → AGGREGATE → PROCURE → OPTIMIZE → TRACK
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {workflowSteps.map((w) => (
              <div
                key={w.step}
                className="p-5 rounded-xl bg-[#f6f7f4] border border-[#e3e7de] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-9 h-9 rounded-lg bg-[#113826] text-[#a3e635] flex items-center justify-center">
                      {w.icon}
                    </div>
                    <span className="text-xs font-bold text-slate-400">{w.step}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#113826]">{w.title}</h3>
                  <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{w.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stakeholders & Benefits */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-[#113826] text-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#a3e635] font-semibold text-sm">
              <Factory className="w-5 h-5" /> Benefits for CBG Plants (HPRGE)
            </div>
            <ul className="space-y-2 text-sm text-emerald-100/90">
              <li>• Continuous feedstock visibility preventing digester under-utilization</li>
              <li>• Lower landed procurement & transport cost per tonne via MILP + CVRP</li>
              <li>• Reduced moisture & contamination rejections via supplier risk gating</li>
              <li>• Contingency readiness through real-time Digital Twin disruption plans</li>
            </ul>
          </div>
          <div className="bg-[#4b6b3c] text-white rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-[#d9f99d] font-semibold text-sm">
              <Users className="w-5 h-5" /> Benefits for Farmers & Aggregators
            </div>
            <ul className="space-y-2 text-sm text-emerald-50/90">
              <li>• Predictable off-take schedules before harvesting windows close</li>
              <li>• Fair, transparent reliability scoring rewarding consistent bale quality</li>
              <li>• Optimized aggregation hubs cutting local tractor-trolley haulage distance</li>
              <li>• Digital batch QR traceability from farm gate to plant weighbridge</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#e3e7de] bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div>
            <strong className="text-[#113826]">BioChain AI</strong> · HP PowerLab 3.0 Prototype for
            HPCL Renewable and Green Energy Limited (HPRGE)
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" /> Karnal Synthetic Catchment
            </span>
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" /> 10-Vehicle Fleet Demo
            </span>
            <span className="flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Real-time Optimization
            </span>
          </div>
        </div>
      </footer>

      {/* Role Login Modal */}
      {loginOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-[#e3e7de] space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#112419]">Sign in to BioChain AI Demo</h3>
              <button
                onClick={() => setLoginOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-sm"
              >
                Close
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Select an operational role to enter the HP PowerLab 3.0 interactive demonstration
              workspace. No external credentials required.
            </p>
            <div className="space-y-2">
              {(
                [
                  'CBG Plant Manager',
                  'Biomass Aggregator',
                  'Logistics Coordinator',
                ] as UserRole[]
              ).map((role) => (
                <button
                  key={role}
                  onClick={() => onChangeRole(role)}
                  className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors ${
                    userRole === role
                      ? 'border-[#113826] bg-[#edf2e7] text-[#113826]'
                      : 'border-[#e3e7de] hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            <button
              onClick={() => {
                setLoginOpen(false);
                onEnterApp('dashboard');
              }}
              className="w-full py-2.5 rounded-xl bg-[#113826] text-white text-sm font-semibold hover:bg-[#184b33] transition-colors"
            >
              Continue as {userRole}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
