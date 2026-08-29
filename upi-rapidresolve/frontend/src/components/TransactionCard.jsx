import React, { useState } from 'react';
import { 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Copy, 
  Check, 
  AlertCircle, 
  ShieldCheck, 
  RefreshCcw,
  Layers,
  FileCode
} from 'lucide-react';

const STATE_CONFIG = {
  INITIATED: {
    label: 'Initiated',
    bg: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    dot: 'bg-blue-400',
    pulse: true,
  },
  SENDER_DEBITED: {
    label: 'Sender Debited',
    bg: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    dot: 'bg-amber-400',
    pulse: true,
  },
  NPCI_PROCESSING: {
    label: 'NPCI Switch Processing',
    bg: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    dot: 'bg-indigo-400',
    pulse: true,
  },
  RECEIVER_PENDING: {
    label: 'Receiver Pending (Rule B)',
    bg: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    dot: 'bg-yellow-400',
    pulse: true,
  },
  FAILED_DEBITED: {
    label: 'Failed Debited (Discrepancy)',
    bg: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    dot: 'bg-rose-400',
    pulse: true,
  },
  REVERSAL_INITIATED: {
    label: 'Reversal In Flight',
    bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    dot: 'bg-purple-400',
    pulse: true,
  },
  RESOLVED_REFUNDED: {
    label: 'Resolved & 100% Refunded',
    bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-400',
    pulse: false,
  },
  RESOLVED_CREDITED: {
    label: 'Resolved & Credited',
    bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-400',
    pulse: false,
  },
};

export default function TransactionCard({ transaction }) {
  const [copiedId, setCopiedId] = useState(false);
  const [copiedRrn, setCopiedRrn] = useState(false);

  if (!transaction) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center flex flex-col items-center justify-center min-h-[300px] border border-dashed border-surface-border">
        <CreditCard className="w-12 h-12 text-slate-600 mb-3" />
        <h3 className="text-base font-semibold text-slate-300">No Active Transaction</h3>
        <p className="text-xs text-slate-500 max-w-sm mt-1">
          Select any failure scenario above to initialize a live UPI transaction and trace real-time recovery.
        </p>
      </div>
    );
  }

  const stateCfg = STATE_CONFIG[transaction.state] || {
    label: transaction.state,
    bg: 'bg-slate-500/10 text-slate-400 border-slate-500/20',
    dot: 'bg-slate-400',
    pulse: false,
  };

  const copyToClipboard = (text, setFn) => {
    navigator.clipboard.writeText(text);
    setFn(true);
    setTimeout(() => setFn(false), 2000);
  };

  return (
    <div className="glass-panel rounded-2xl p-6 shadow-xl border border-surface-border relative overflow-hidden">
      {/* Glow gradient accent at top */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-500 opacity-80" />

      {/* Top row: Amount and Live Status Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-surface-border/60">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Transaction Amount
          </span>
          <div className="text-3xl font-extrabold text-white tracking-tight flex items-baseline gap-1 mt-0.5 font-['Outfit']">
            <span className="text-indigo-400 text-2xl font-bold">₹</span>
            <span>{transaction.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span>
            <span className="text-xs font-medium text-slate-400 ml-1">INR</span>
          </div>
        </div>

        {/* Live Status Badge */}
        <div className="flex flex-col sm:items-end gap-1.5">
          <span className="text-[11px] text-slate-400">Current Ledger State</span>
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold ${stateCfg.bg}`}>
            <span className="relative flex h-2 w-2">
              {stateCfg.pulse && (
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${stateCfg.dot}`} />
              )}
              <span className={`relative inline-flex rounded-full h-2 w-2 ${stateCfg.dot}`} />
            </span>
            <span>{stateCfg.label}</span>
          </div>
        </div>
      </div>

      {/* VPA Routing Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-5 border-b border-surface-border/60">
        
        {/* Remitter / Sender */}
        <div className="p-3.5 rounded-xl bg-surface-card/70 border border-surface-border/50">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-1.5">
            <div className="p-1 rounded bg-amber-500/10 text-amber-400">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </div>
            <span>Remitter (Sender VPA)</span>
          </div>
          <div className="font-mono text-sm font-semibold text-slate-200 truncate">
            {transaction.sender_vpa}
          </div>
          <div className="text-[11px] text-emerald-400 flex items-center gap-1 mt-1 font-medium">
            <Check className="w-3 h-3" /> Account debited successfully
          </div>
        </div>

        {/* Beneficiary / Receiver */}
        <div className="p-3.5 rounded-xl bg-surface-card/70 border border-surface-border/50">
          <div className="flex items-center gap-2 text-xs font-medium text-slate-400 mb-1.5">
            <div className="p-1 rounded bg-indigo-500/10 text-indigo-400">
              <ArrowDownLeft className="w-3.5 h-3.5" />
            </div>
            <span>Beneficiary (Receiver VPA)</span>
          </div>
          <div className="font-mono text-sm font-semibold text-slate-200 truncate">
            {transaction.receiver_vpa}
          </div>
          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-1">
            Status: <span className={`font-semibold ${
              transaction.receiver_status === 'CONFIRMED' ? 'text-emerald-400' :
              transaction.receiver_status === 'FAILED' ? 'text-rose-400' : 'text-amber-400'
            }`}>{transaction.receiver_status}</span>
          </div>
        </div>

      </div>

      {/* Meta Identifiers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 text-xs">
        <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface/50 border border-surface-border/40">
          <span className="text-slate-400 font-medium">Transaction ID:</span>
          <div className="flex items-center gap-1.5 font-mono text-slate-200 font-semibold">
            <span>{transaction.tx_id}</span>
            <button 
              onClick={() => copyToClipboard(transaction.tx_id, setCopiedId)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between p-2.5 rounded-lg bg-surface/50 border border-surface-border/40">
          <span className="text-slate-400 font-medium">UPI RRN (Ref ID):</span>
          <div className="flex items-center gap-1.5 font-mono text-slate-200 font-semibold">
            <span>{transaction.upi_ref_id}</span>
            <button 
              onClick={() => copyToClipboard(transaction.upi_ref_id, setCopiedRrn)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              {copiedRrn ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Technical Diagnostics Box (if failure occurred) */}
      {transaction.failure_analysis && (
        <div className="mt-4 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <span className="font-semibold text-rose-300 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" />
              Technical Error Diagnostic:
            </span>
            <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-rose-950/60 border border-rose-500/30 text-rose-300 font-bold">
              {transaction.failure_analysis.error_code}
            </span>
          </div>
          <p className="text-slate-300">
            {transaction.failure_analysis.details}
          </p>
          <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
            <Layers className="w-3 h-3 text-indigo-400" />
            <span>Layer: <strong className="text-slate-200">{transaction.failure_analysis.layer}</strong></span>
            <span className="text-slate-600">•</span>
            <span>Recommended: <strong className="text-indigo-300">{transaction.failure_analysis.suggested_action}</strong></span>
          </div>
        </div>
      )}

    </div>
  );
}
