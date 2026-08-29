import React, { useState, useEffect, useRef } from 'react';
import Header from './components/Header';
import SimulationBar from './components/SimulationBar';
import TransactionCard from './components/TransactionCard';
import ResolutionTimeline from './components/ResolutionTimeline';
import AIContextBox from './components/AIContextBox';
import AuditTrail from './components/AuditTrail';
import { 
  RefreshCw, 
  Settings2, 
  History, 
  Play, 
  CheckCircle2, 
  AlertCircle,
  HelpCircle,
  ExternalLink
} from 'lucide-react';

const API_BASE = 'http://localhost:8000';

export default function App() {
  const [transaction, setTransaction] = useState(null);
  const [activeScenario, setActiveScenario] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isPolling, setIsPolling] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  
  // Custom transaction fields
  const [amount, setAmount] = useState('1499.00');
  const [senderVpa, setSenderVpa] = useState('aarav.sharma@okhdfcbank');
  const [receiverVpa, setReceiverVpa] = useState('store.merchant@paytm');
  const [showConfig, setShowConfig] = useState(false);

  const pollIntervalRef = useRef(null);

  // Clear polling interval on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  // Fetch recent transaction list on load
  const fetchRecentTransactions = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/transactions`);
      if (res.ok) {
        const data = await res.json();
        setRecentTransactions(data);
      }
    } catch {
      // Backend might still be starting up
    }
  };

  useEffect(() => {
    fetchRecentTransactions();
  }, []);

  // Stop polling helper
  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setIsPolling(false);
  };

  // Main Simulation Trigger & Auto-Resolution Polling Loop
  const handleSimulate = async (scenarioId) => {
    stopPolling();
    setLoading(true);
    setErrorMsg(null);
    setActiveScenario(scenarioId);

    try {
      const parsedAmount = parseFloat(amount) || 1499.00;
      
      // 1. POST /api/v1/simulate/trigger
      const triggerRes = await fetch(`${API_BASE}/api/v1/simulate/trigger`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scenario: scenarioId,
          amount: parsedAmount,
          sender_vpa: senderVpa || 'aarav.sharma@okhdfcbank',
          receiver_vpa: receiverVpa || 'store.merchant@paytm',
        }),
      });

      if (!triggerRes.ok) {
        throw new Error(`Trigger failed with HTTP ${triggerRes.status}`);
      }

      const initialTx = await triggerRes.json();
      setTransaction(initialTx);
      setLoading(false);

      const txId = initialTx.tx_id;
      let currentState = initialTx.state;

      // 2. If state is FAILED_DEBITED or RECEIVER_PENDING, immediately POST /resolve once
      if (currentState === 'FAILED_DEBITED' || currentState === 'RECEIVER_PENDING') {
        try {
          const resolveRes = await fetch(`${API_BASE}/api/v1/transaction/${txId}/resolve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({}),
          });
          if (resolveRes.ok) {
            const resolveData = await resolveRes.json();
            setTransaction(resolveData.transaction);
            currentState = resolveData.transaction.state;
          }
        } catch (err) {
          console.error("Initial resolve error:", err);
        }
      }

      // If already reached terminal state, fetch history and finish
      if (currentState === 'RESOLVED_REFUNDED' || currentState === 'RESOLVED_CREDITED') {
        fetchRecentTransactions();
        return;
      }

      // 3. Start polling interval every 2 seconds (setInterval)
      setIsPolling(true);
      let pollCount = 0;

      pollIntervalRef.current = setInterval(async () => {
        pollCount += 1;
        try {
          // If still pending/failed after some polls, trigger resolve with force_timeout simulation if delayed
          const forceTimeout = (scenarioId === 'SCENARIO_DELAYED_CREDIT' && pollCount >= 2);
          
          if (currentState === 'FAILED_DEBITED' || currentState === 'RECEIVER_PENDING') {
            const resolveRes = await fetch(`${API_BASE}/api/v1/transaction/${txId}/resolve`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ force_timeout: forceTimeout }),
            });
            if (resolveRes.ok) {
              const resolveData = await resolveRes.json();
              setTransaction(resolveData.transaction);
              currentState = resolveData.transaction.state;
            }
          } else {
            const txRes = await fetch(`${API_BASE}/api/v1/transaction/${txId}`);
            if (txRes.ok) {
              const txData = await txRes.json();
              setTransaction(txData);
              currentState = txData.state;
            }
          }

          // 4. Stop interval once state is RESOLVED_REFUNDED or RESOLVED_CREDITED
          if (currentState === 'RESOLVED_REFUNDED' || currentState === 'RESOLVED_CREDITED') {
            stopPolling();
            fetchRecentTransactions();
          }
        } catch (pollErr) {
          console.error("Polling error:", pollErr);
        }
      }, 2000);

    } catch (err) {
      console.error(err);
      setErrorMsg(`Connection error: Make sure FastAPI backend is running on ${API_BASE}. Details: ${err.message}`);
      setLoading(false);
      stopPolling();
    }
  };

  const handleManualResolve = async () => {
    if (!transaction) return;
    try {
      const resolveRes = await fetch(`${API_BASE}/api/v1/transaction/${transaction.tx_id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force_timeout: true }),
      });
      if (resolveRes.ok) {
        const resolveData = await resolveRes.json();
        setTransaction(resolveData.transaction);
        fetchRecentTransactions();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F19] text-slate-100">
      
      {/* Top Header */}
      <Header 
        isPolling={isPolling} 
        activeTxId={transaction?.tx_id} 
        onReset={() => {
          stopPolling();
          setTransaction(null);
          setActiveScenario(null);
        }}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        
        {/* Error Alert if backend unreachable */}
        {errorMsg && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
            <button 
              onClick={() => setErrorMsg(null)}
              className="text-xs px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Failure Simulation Selector Bar */}
        <SimulationBar 
          onSimulate={handleSimulate} 
          loading={loading || isPolling}
          activeScenario={activeScenario}
        />

        {/* Transaction Configuration Drawer (Collapsible) */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white px-3 py-1.5 rounded-lg bg-surface-card border border-surface-border transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5" />
              <span>{showConfig ? 'Hide Custom Payload Settings' : 'Customize Amount & VPAs'}</span>
            </button>

            {transaction && transaction.state !== 'RESOLVED_REFUNDED' && transaction.state !== 'RESOLVED_CREDITED' && (
              <button
                onClick={handleManualResolve}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400 hover:text-emerald-300 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Force Instant Auto-Reversal</span>
              </button>
            )}
          </div>

          {showConfig && (
            <div className="mt-3 p-4 rounded-xl bg-surface-card border border-surface-border text-xs grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Transaction Amount (₹)</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-[#0B0F19] border border-surface-border rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="1499.00"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Remitter VPA (Sender)</label>
                <input
                  type="text"
                  value={senderVpa}
                  onChange={(e) => setSenderVpa(e.target.value)}
                  className="w-full bg-[#0B0F19] border border-surface-border rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="aarav.sharma@okhdfcbank"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Beneficiary VPA (Receiver)</label>
                <input
                  type="text"
                  value={receiverVpa}
                  onChange={(e) => setReceiverVpa(e.target.value)}
                  className="w-full bg-[#0B0F19] border border-surface-border rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                  placeholder="store.merchant@paytm"
                />
              </div>
            </div>
          )}
        </div>

        {/* Live Execution Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Left Column (Timeline & AI Explanation) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* 5-Step Resolution Pipeline */}
            <ResolutionTimeline transaction={transaction} />

            {/* AI Reassurance Box */}
            <AIContextBox 
              explanation={transaction?.ai_explanation} 
              transaction={transaction} 
            />

            {/* Monospace Audit Trail */}
            <AuditTrail auditEvents={transaction?.audit_trail || []} />

          </div>

          {/* Right Column (Transaction Card & History) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Live Transaction Card */}
            <TransactionCard transaction={transaction} />

            {/* Recent Simulated Runs */}
            {recentTransactions.length > 0 && (
              <div className="glass-panel rounded-2xl p-5 shadow-xl border border-surface-border">
                <div className="flex items-center justify-between mb-3 pb-2 border-b border-surface-border/60">
                  <h4 className="text-sm font-bold text-slate-200 flex items-center gap-2 font-['Outfit']">
                    <History className="w-4 h-4 text-indigo-400" />
                    <span>Recent Simulation History</span>
                  </h4>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {recentTransactions.length} Runs
                  </span>
                </div>

                <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1 text-xs">
                  {recentTransactions.slice(0, 6).map((tx) => (
                    <button
                      key={tx.tx_id}
                      onClick={() => {
                        stopPolling();
                        setTransaction(tx);
                        setActiveScenario(tx.scenario);
                      }}
                      className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-colors ${
                        transaction?.tx_id === tx.tx_id 
                          ? 'bg-indigo-500/10 border-indigo-500/40 text-white' 
                          : 'bg-surface-card/60 hover:bg-surface-card border-surface-border/40 text-slate-300'
                      }`}
                    >
                      <div>
                        <div className="font-mono font-semibold flex items-center gap-1.5">
                          <span>{tx.tx_id}</span>
                          <span className="text-slate-500">•</span>
                          <span className="text-indigo-400 font-sans font-bold">₹{tx.amount.toLocaleString('en-IN')}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate max-w-[200px]">
                          {tx.scenario}
                        </div>
                      </div>

                      <div className="text-right">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          tx.state.includes('REFUNDED') ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          tx.state.includes('CREDITED') ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                          tx.state.includes('FAILED') ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                          'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        }`}>
                          {tx.state}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Architecture Overview Card */}
            <div className="glass-panel rounded-2xl p-5 shadow-xl border border-surface-border text-xs text-slate-400 space-y-2.5">
              <div className="flex items-center gap-2 text-slate-200 font-semibold font-['Outfit'] text-sm">
                <HelpCircle className="w-4 h-4 text-emerald-400" />
                <span>How UPI RapidResolve Works</span>
              </div>
              <p className="leading-relaxed">
                In real-world UPI, if a sender's bank is debited but the beneficiary switch drops or times out, the funds remain in an orphaned state until batch reconciliation (T+1 to T+5 days).
              </p>
              <p className="leading-relaxed">
                <strong>RapidResolve</strong> introduces an automated event-driven state machine that intercepts orphaned debits in real time, applies deterministic NPCI dispute rules (Rules A, B, C), and issues instant reversals with AI-powered clear explanations to the user.
              </p>
            </div>

          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-surface-border/40 py-4 mt-8 bg-surface/30 text-center text-xs text-slate-500">
        UPI RapidResolve Prototype • Built with FastAPI, React, Tailwind CSS & Google Gemini
      </footer>

    </div>
  );
}
