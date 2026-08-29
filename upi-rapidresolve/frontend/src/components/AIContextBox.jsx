import React, { useState } from 'react';
import { Sparkles, Bot, ShieldCheck, Copy, Check, MessageSquare } from 'lucide-react';

export default function AIContextBox({ explanation, transaction }) {
  const [copied, setCopied] = useState(false);

  if (!explanation) {
    return (
      <div className="glass-panel rounded-2xl p-6 shadow-xl mb-8 border border-indigo-500/20 bg-gradient-to-r from-indigo-950/20 via-surface-card to-purple-950/20">
        <div className="flex items-center gap-3 text-slate-400">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h4 className="text-sm font-semibold text-slate-200">Gemini AI Reassurance Engine</h4>
            <p className="text-xs text-slate-500">
              When a transaction encounters a failure, Gemini 2.5 Flash automatically converts technical switch error codes into clear, plain-English explanations.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleCopy = () => {
    navigator.clipboard.writeText(explanation);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="relative p-[1px] rounded-2xl ai-sparkle-border shadow-2xl mb-8 overflow-hidden group">
      <div className="bg-[#0D1322] rounded-[15px] p-6 relative">
        
        {/* Header with Sparkle Badge */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-indigo-500/20">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-white shadow-md shadow-indigo-500/30">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold text-white font-['Outfit']">
                  AI Context & User Reassurance
                </h4>
                <span className="px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded-full flex items-center gap-1">
                  <Bot className="w-3 h-3" /> Gemini 2.5 Flash
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Automated non-technical incident briefing generated for the remitter
              </p>
            </div>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface/80 hover:bg-surface-hover border border-surface-border text-xs text-slate-300 transition-colors self-start sm:self-auto"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-medium">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Summary</span>
              </>
            )}
          </button>
        </div>

        {/* 2-Sentence Plain English Explanation */}
        <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-500/20 text-slate-100 leading-relaxed font-sans text-sm sm:text-base">
          <p className="font-normal text-slate-200">
            {explanation}
          </p>
        </div>

        {/* Footer reassurance badge */}
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 pt-2">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4" />
            <span>Guaranteed by NPCI UPI Reversal SLA & RapidResolve Engine</span>
          </div>
          {transaction?.failure_analysis?.error_code && (
            <div className="font-mono text-[11px] text-slate-500">
              Resolved from error: <span className="text-slate-400">{transaction.failure_analysis.error_code}</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
