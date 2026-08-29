import React from 'react';
import { 
  Check, 
  Clock, 
  X, 
  RefreshCw, 
  ArrowRight, 
  ShieldCheck, 
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';

export default function ResolutionTimeline({ transaction }) {
  if (!transaction) return null;

  const state = transaction.state;
  const isCredited = state === 'RESOLVED_CREDITED';
  const isRefunded = state === 'RESOLVED_REFUNDED';
  const isReversing = state === 'REVERSAL_INITIATED';
  const isFailedDebited = state === 'FAILED_DEBITED';
  const isReceiverPending = state === 'RECEIVER_PENDING';
  const isNpci = state === 'NPCI_PROCESSING';
  const isSenderDebited = state === 'SENDER_DEBITED';

  // Define the 5 resolution stages
  const steps = [
    {
      id: 'step_1',
      title: 'Sender Debited',
      description: 'Account funds debited by remitter core banking',
      status: 'completed', // In our flows, sender is always debited
      icon: Check,
      tag: 'Leg 1 Done',
    },
    {
      id: 'step_2',
      title: 'NPCI Switch Check',
      description: 'Central switch routing & validation',
      status: (isSenderDebited && !isNpci) ? 'active' : 'completed',
      icon: (isSenderDebited && !isNpci) ? Clock : Check,
      tag: 'Switch Layer',
    },
    {
      id: 'step_3',
      title: 'Receiver Audit',
      description: isCredited ? 'Beneficiary credit confirmed' :
                   isReceiverPending ? 'Sync inquiry in progress (Rule B)' :
                   (isFailedDebited || isReversing || isRefunded) ? 'Beneficiary leg failed (Timeout/Drop)' :
                   'Awaiting beneficiary response',
      status: isCredited ? 'completed' :
              isReceiverPending ? 'warning' :
              (isFailedDebited || isReversing || isRefunded) ? 'failed' :
              (isNpci ? 'active' : 'pending'),
      icon: isCredited ? Check :
            isReceiverPending ? RefreshCw :
            (isFailedDebited || isReversing || isRefunded) ? X : Clock,
      tag: isCredited ? 'Confirmed' : isReceiverPending ? 'Rule B 30s SLA' : 'Discrepancy Caught',
    },
    {
      id: 'step_4',
      title: 'Reversal Triggered',
      description: isCredited ? 'Not required (Credit completed)' :
                   isReversing ? 'Rule A reversal dispatched to remitter bank' :
                   isRefunded ? 'Rule A reversal settlement acknowledged' :
                   isFailedDebited ? 'Auto-reversal queued by RapidResolve' :
                   'Standby for discrepancy',
      status: isCredited ? 'skipped' :
              isRefunded ? 'completed' :
              isReversing ? 'active' :
              isFailedDebited ? 'active' : 'pending',
      icon: isCredited ? Check :
            isRefunded ? Check :
            (isReversing || isFailedDebited) ? RotateCcw : Clock,
      tag: isCredited ? 'Bypassed' : 'Auto-Resolver',
    },
    {
      id: 'step_5',
      title: isCredited ? 'Credited to Receiver' : 'Refunded to Sender',
      description: isCredited ? 'End-to-end UPI transfer resolved & credited' :
                   isRefunded ? 'Full refund safely restored to sender account' :
                   'Final settlement in progress...',
      status: (isRefunded || isCredited) ? 'completed' : 'pending',
      icon: (isRefunded || isCredited) ? ShieldCheck : Clock,
      tag: (isRefunded || isCredited) ? 'Terminal Settled' : 'Final Step',
    },
  ];

  return (
    <div className="glass-panel rounded-2xl p-6 shadow-xl mb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-surface-border/60">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2 font-['Outfit']">
            <span>🔄 5-Stage RapidResolve Workflow Tracker</span>
          </h3>
          <p className="text-xs text-slate-400">
            Real-time visual state machine pipeline verifying multi-bank legs and autonomous recovery.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-md bg-surface-card border border-surface-border text-slate-300 font-mono">
            State: <strong className="text-indigo-400">{state}</strong>
          </span>
        </div>
      </div>

      {/* 5-Step Timeline Grid */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-3 relative">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          let statusStyle = '';
          let iconBg = '';
          let borderAccent = '';

          if (step.status === 'completed') {
            statusStyle = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300';
            iconBg = 'bg-emerald-500/20 text-emerald-400';
            borderAccent = 'border-emerald-500/40';
          } else if (step.status === 'failed') {
            statusStyle = 'bg-rose-500/10 border-rose-500/30 text-rose-300';
            iconBg = 'bg-rose-500/20 text-rose-400';
            borderAccent = 'border-rose-500/40';
          } else if (step.status === 'warning') {
            statusStyle = 'bg-amber-500/10 border-amber-500/30 text-amber-300';
            iconBg = 'bg-amber-500/20 text-amber-400 animate-spin';
            borderAccent = 'border-amber-500/40';
          } else if (step.status === 'active') {
            statusStyle = 'bg-indigo-500/10 border-indigo-500/30 text-indigo-300 ring-1 ring-indigo-500/50';
            iconBg = 'bg-indigo-500/20 text-indigo-400 animate-pulse';
            borderAccent = 'border-indigo-500/40';
          } else if (step.status === 'skipped') {
            statusStyle = 'bg-slate-800/30 border-slate-700/40 text-slate-500 opacity-60';
            iconBg = 'bg-slate-800 text-slate-500';
            borderAccent = 'border-slate-800';
          } else {
            statusStyle = 'bg-surface-card/40 border-surface-border/40 text-slate-500';
            iconBg = 'bg-surface text-slate-600';
            borderAccent = 'border-surface-border/40';
          }

          return (
            <div
              key={step.id}
              className={`p-4 rounded-xl border transition-all duration-300 flex flex-col justify-between relative ${statusStyle}`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className={`p-2 rounded-lg ${iconBg}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider font-mono opacity-80">
                    Step 0{idx + 1}
                  </span>
                </div>

                <div className="font-semibold text-sm text-slate-100 mb-1">
                  {step.title}
                </div>
                <div className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {step.description}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px]">
                <span className="font-medium opacity-80">{step.tag}</span>
                {step.status === 'completed' && <span className="text-emerald-400 font-bold">DONE</span>}
                {step.status === 'failed' && <span className="text-rose-400 font-bold">FAILED</span>}
                {step.status === 'active' && <span className="text-indigo-400 font-bold animate-pulse">ACTIVE</span>}
                {step.status === 'warning' && <span className="text-amber-400 font-bold">RETRYING</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
