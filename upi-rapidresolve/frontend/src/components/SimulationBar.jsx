import React from 'react';
import { Clock, WifiOff, RefreshCw, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function SimulationBar({ onSimulate, loading, activeScenario }) {
  const scenarios = [
    {
      id: 'SCENARIO_RECEIVER_TIMEOUT',
      label: 'Simulate Receiver Timeout',
      subtitle: 'Beneficiary bank timeout (504)',
      icon: Clock,
      color: 'from-amber-500/20 to-orange-500/20 border-amber-500/30 hover:border-amber-500/60 text-amber-300',
      badge: 'Rule A Reversal',
      badgeColor: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
      desc: 'Sender debited, beneficiary gateway hangs > 5s. Triggers Rule A instant refund.',
    },
    {
      id: 'SCENARIO_NPCI_SWITCH_DROP',
      label: 'Simulate Switch Drop',
      subtitle: 'NPCI ISO-8583 Drop (Code 91)',
      icon: WifiOff,
      color: 'from-rose-500/20 to-red-500/20 border-rose-500/30 hover:border-rose-500/60 text-rose-300',
      badge: 'Switch Partition',
      badgeColor: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
      desc: 'Central switch packet drop during routing. Orphaned debit caught and refunded.',
    },
    {
      id: 'SCENARIO_DELAYED_CREDIT',
      label: 'Simulate Delayed Credit',
      subtitle: 'Rule B Pending -> 30s Fallback',
      icon: RefreshCw,
      color: 'from-blue-500/20 to-indigo-500/20 border-blue-500/30 hover:border-blue-500/60 text-blue-300',
      badge: 'Rule B + Fallback',
      badgeColor: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
      desc: 'Beneficiary pending status. Polls within 30s SLA, then automatically triggers Rule A refund.',
    },
    {
      id: 'SCENARIO_RECEIVER_SUCCESS',
      label: 'Simulate Normal Credit',
      subtitle: 'Instant successful transfer',
      icon: CheckCircle2,
      color: 'from-emerald-500/20 to-teal-500/20 border-emerald-500/30 hover:border-emerald-500/60 text-emerald-300',
      badge: 'Rule C Settled',
      badgeColor: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
      desc: 'Standard healthy transaction. Core banking acknowledges and settles credit.',
    },
  ];

  return (
    <div className="glass-panel rounded-2xl p-5 mb-8 shadow-xl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2 font-['Outfit']">
            <span>⚡ Failure Simulation Sandbox</span>
          </h2>
          <p className="text-xs text-slate-400">
            Inject synthetic UPI failure modes to test deterministic state transitions and Gemini AI explainability.
          </p>
        </div>
        <div className="text-[11px] text-slate-400 bg-surface/80 px-2.5 py-1 rounded-md border border-surface-border self-start md:self-auto">
          Deterministic Rules: <span className="text-indigo-400 font-semibold">Rule A / B / C Engine</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {scenarios.map((sc) => {
          const Icon = sc.icon;
          const isActive = activeScenario === sc.id;
          return (
            <button
              key={sc.id}
              disabled={loading}
              onClick={() => onSimulate(sc.id)}
              className={`group relative p-4 rounded-xl border text-left transition-all duration-200 flex flex-col justify-between overflow-hidden bg-gradient-to-b ${sc.color} ${
                isActive ? 'ring-2 ring-indigo-500 shadow-lg scale-[1.02]' : 'hover:scale-[1.01]'
              } ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="p-2 rounded-lg bg-surface/70 border border-white/5 group-hover:scale-110 transition-transform">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sc.badgeColor}`}>
                    {sc.badge}
                  </span>
                </div>
                <div className="font-semibold text-sm text-slate-100 group-hover:text-white transition-colors">
                  {sc.label}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {sc.subtitle}
                </div>
              </div>

              <div className="text-[11px] text-slate-300/80 mt-3 pt-2.5 border-t border-white/5 line-clamp-2">
                {sc.desc}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
