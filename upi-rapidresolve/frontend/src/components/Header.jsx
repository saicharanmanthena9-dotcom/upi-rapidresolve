import React from 'react';
import { ShieldCheck, Activity, Zap, RefreshCw } from 'lucide-react';

export default function Header({ isPolling, activeTxId, onReset }) {
  return (
    <header className="border-b border-surface-border/60 bg-surface/60 backdrop-blur-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-4">
        
        {/* Brand & Logo */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-emerald-500 p-0.5 shadow-lg shadow-indigo-500/20 flex items-center justify-center">
            <div className="w-full h-full bg-surface-card rounded-[10px] flex items-center justify-center">
              <Zap className="w-5 h-5 text-emerald-400 fill-emerald-400/20" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white font-['Outfit']">
                UPI <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">RapidResolve</span>
              </h1>
              <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded-full">
                v2.5 Engine
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Autonomous Transaction Failure Interceptor & AI Explainability Demo
            </p>
          </div>
        </div>

        {/* System Health & Status Indicators */}
        <div className="flex items-center gap-3 text-xs">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-surface-border text-slate-300">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="font-medium text-slate-200">NPCI Switch Node:</span>
            <span className="text-emerald-400 font-mono font-semibold">MUM-SWITCH-02</span>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-card border border-surface-border text-slate-300">
            <Activity className={`w-3.5 h-3.5 ${isPolling ? 'text-indigo-400 animate-spin' : 'text-slate-400'}`} />
            <span>Resolver Engine:</span>
            <span className={isPolling ? "text-indigo-400 font-semibold" : "text-slate-300"}>
              {isPolling ? "Resolving..." : "Standby"}
            </span>
          </div>
        </div>

      </div>
    </header>
  );
}
