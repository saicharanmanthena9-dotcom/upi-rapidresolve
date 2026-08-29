import React, { useState } from 'react';
import { Terminal, ChevronDown, ChevronUp, Clock, ArrowRight, Shield } from 'lucide-react';

export default function AuditTrail({ auditEvents }) {
  const [expanded, setExpanded] = useState(true);

  if (!auditEvents || auditEvents.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-6 shadow-xl border border-surface-border text-center text-slate-500 text-xs">
        <Terminal className="w-8 h-8 text-slate-600 mx-auto mb-2" />
        No audit events recorded yet.
      </div>
    );
  }

  const formatTimestamp = (isoString) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString('en-US', {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        fractionalSecondDigits: 3,
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-6 shadow-xl border border-surface-border">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-surface-border/60 cursor-pointer" onClick={() => setExpanded(!expanded)}>
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-surface-card border border-surface-border text-slate-300">
            <Terminal className="w-4 h-4 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-['Outfit'] flex items-center gap-2">
              <span>Immutable Ledger & Audit Trail</span>
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-full">
                {auditEvents.length} Events
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Timestamped cryptographic log of state machine transitions and banking callbacks
            </p>
          </div>
        </div>

        <button className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover text-slate-400 hover:text-white transition-colors">
          {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>

      {/* Terminal Log View */}
      {expanded && (
        <div className="mt-4 max-h-[380px] overflow-y-auto space-y-3 font-mono text-xs pr-1">
          {auditEvents.map((event, idx) => {
            const isTerminal = event.to_state === 'RESOLVED_REFUNDED' || event.to_state === 'RESOLVED_CREDITED';
            const isFailed = event.to_state === 'FAILED_DEBITED';
            const isReversal = event.to_state === 'REVERSAL_INITIATED';

            let tagColor = 'bg-slate-800 text-slate-300 border-slate-700';
            if (isTerminal) tagColor = 'bg-emerald-950/60 text-emerald-400 border-emerald-500/30';
            else if (isFailed) tagColor = 'bg-rose-950/60 text-rose-400 border-rose-500/30';
            else if (isReversal) tagColor = 'bg-purple-950/60 text-purple-400 border-purple-500/30';

            return (
              <div 
                key={idx}
                className="p-3.5 rounded-xl bg-[#0C121E] border border-surface-border/70 hover:border-indigo-500/40 transition-colors"
              >
                {/* Event header line */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-indigo-400 font-bold">#{String(idx + 1).padStart(2, '0')}</span>
                    
                    {event.from_state ? (
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-slate-400">{event.from_state}</span>
                        <ArrowRight className="w-3 h-3 text-slate-500" />
                        <span className={`px-2 py-0.5 rounded border font-semibold ${tagColor}`}>
                          {event.to_state}
                        </span>
                      </div>
                    ) : (
                      <span className={`px-2 py-0.5 rounded border text-[11px] font-semibold ${tagColor}`}>
                        {event.to_state}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 text-slate-500 text-[11px]">
                    <Clock className="w-3 h-3" />
                    <span>{formatTimestamp(event.timestamp)}</span>
                  </div>
                </div>

                {/* Reason description */}
                <p className="text-slate-300 text-xs font-sans mt-1">
                  {event.reason}
                </p>

                {/* Event details payload (if any) */}
                {event.details && Object.keys(event.details).length > 0 && (
                  <div className="mt-2 p-2 rounded bg-surface/50 border border-white/5 text-[11px] text-slate-400 overflow-x-auto">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      {Object.entries(event.details).map(([k, v]) => (
                        <div key={k} className="flex items-center gap-1">
                          <span className="text-slate-500">{k}:</span>
                          <span className="text-slate-200 font-semibold">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
