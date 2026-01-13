
import React, { useState, useCallback, useEffect } from 'react';
import { Package, History, Info, AlertTriangle, CheckCircle2, XCircle, Trash2, Keyboard, Camera, Search, ChevronLeft } from 'lucide-react';
import Scanner from './components/Scanner';
import { fetchProductData } from './services/api';
import { ScanResult, ApiError, HistoryItem } from './types';

const App: React.FC = () => {
  const [activeScan, setActiveScan] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [view, setView] = useState<'scanner' | 'history'>('scanner');
  const [inputMode, setInputMode] = useState<'camera' | 'manual'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [lastCode, setLastCode] = useState<string>('');

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('scan_history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const saveToHistory = useCallback((item: ScanResult) => {
    setHistory(prev => {
      const newItem = { ...item, id: `${item.tracking}-${Date.now()}` };
      const updated = [newItem, ...prev].slice(0, 50); // Keep last 50
      localStorage.setItem('scan_history', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const processBarcode = useCallback(async (code: string) => {
    if (isProcessing) return;
    
    const cleanCode = code.trim();
    if (!cleanCode) return;

    setLastCode(cleanCode);
    setIsProcessing(true);
    setError(null);

    // Provide haptic feedback if available
    if ('vibrate' in navigator) navigator.vibrate(200);

    const result = await fetchProductData(cleanCode);

    if ('error' in result) {
      setError(result.error);
      setActiveScan(null);
    } else {
      setActiveScan(result);
      saveToHistory(result);
      // If manual, clear the input after success
      if (inputMode === 'manual') setManualCode('');
    }

    // Cooldown period before allowing next automated scan
    setTimeout(() => {
      setIsProcessing(false);
      if (inputMode === 'camera') setLastCode('');
    }, 3000);
  }, [isProcessing, saveToHistory, inputMode]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    processBarcode(manualCode);
  };

  const clearHistory = () => {
    if (confirm('Clear all scan history?')) {
      setHistory([]);
      localStorage.removeItem('scan_history');
    }
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 max-w-md mx-auto relative overflow-hidden font-sans">
      {/* Header */}
      <header className="bg-[#2874f0] p-4 flex items-center justify-between shadow-lg z-10">
        <div className="flex items-center gap-3">
          <div className="bg-white p-1 rounded">
             <Package size={20} className="text-[#2874f0]" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white uppercase">Flipkart Logistics</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setView('scanner')}
            className={`p-2 rounded-full transition-all active:scale-90 ${view === 'scanner' ? 'bg-white/20' : 'opacity-60'}`}
          >
            <Package size={22} />
          </button>
          <button 
            onClick={() => setView('history')}
            className={`p-2 rounded-full transition-all active:scale-90 ${view === 'history' ? 'bg-white/20' : 'opacity-60'}`}
          >
            <History size={22} />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-4 pb-24">
        {view === 'scanner' ? (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Input Method</h2>
                <div className="flex gap-4 mt-1">
                  <button 
                    onClick={() => { setInputMode('camera'); setActiveScan(null); setError(null); }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${inputMode === 'camera' ? 'bg-[#2874f0] text-white' : 'bg-slate-900 text-slate-400'}`}
                  >
                    <Camera size={16} />
                    Auto
                  </button>
                  <button 
                    onClick={() => { setInputMode('manual'); setActiveScan(null); setError(null); }}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-bold transition-all ${inputMode === 'manual' ? 'bg-[#2874f0] text-white' : 'bg-slate-900 text-slate-400'}`}
                  >
                    <Keyboard size={16} />
                    Manual
                  </button>
                </div>
              </div>
            </div>

            {inputMode === 'camera' ? (
              <Scanner onDetected={processBarcode} isPaused={isProcessing} />
            ) : (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl animate-in fade-in slide-in-from-top-4">
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-slate-400 text-xs font-bold uppercase tracking-wider ml-1">Tracking Number</label>
                    <div className="relative">
                      <input 
                        type="text"
                        value={manualCode}
                        onChange={(e) => setManualCode(e.target.value.toUpperCase())}
                        placeholder="E.g. FMPC12345678"
                        className="w-full bg-slate-950 border-2 border-slate-800 rounded-xl px-4 py-4 text-xl font-mono text-white focus:outline-none focus:border-[#2874f0] transition-colors placeholder:text-slate-700"
                        autoFocus
                        disabled={isProcessing}
                      />
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600">
                        <Keyboard size={20} />
                      </div>
                    </div>
                  </div>
                  <button 
                    type="submit"
                    disabled={isProcessing || !manualCode.trim()}
                    className="w-full bg-[#2874f0] disabled:bg-slate-800 disabled:text-slate-600 text-white font-black py-4 rounded-xl flex items-center justify-center gap-3 active:scale-[0.98] transition-all shadow-lg"
                  >
                    {isProcessing ? (
                       <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Search size={20} />
                    )}
                    VERIFY PRODUCT
                  </button>
                </form>
              </div>
            )}

            {/* Status Card */}
            <div className="relative mt-2">
              {isProcessing && !activeScan && !error && (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col items-center gap-4 animate-pulse">
                  <div className="w-10 h-10 border-4 border-[#2874f0] border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-slate-300 font-bold text-lg">Locating Shipment...</p>
                  <p className="text-slate-500 text-xs font-mono">{lastCode}</p>
                </div>
              )}

              {activeScan && (
                <div className="bg-emerald-500/10 border-2 border-emerald-500/50 rounded-2xl p-6 shadow-[0_0_25px_rgba(16,185,129,0.2)] transition-all animate-in zoom-in-95">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="bg-emerald-500 rounded-full p-1">
                      <CheckCircle2 className="text-slate-950" size={24} />
                    </div>
                    <div>
                      <h3 className="text-emerald-500 font-black text-lg leading-none tracking-tight">VERIFIED</h3>
                      <p className="text-emerald-500/60 text-[10px] font-bold uppercase mt-1 tracking-widest">Shipment Matched</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <div className="bg-black/40 rounded-xl p-4 border border-white/5">
                      <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">SKU / Product Name</p>
                      <p className="text-white text-xl font-black leading-tight">{activeScan.product}</p>
                    </div>
                    <div className="flex gap-3">
                      <div className="flex-1 bg-black/40 rounded-xl p-4 border border-white/5">
                        <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Units</p>
                        <p className="text-[#2874f0] text-3xl font-black">{activeScan.qty}</p>
                      </div>
                      <div className="flex-1 bg-black/40 rounded-xl p-4 border border-white/5">
                        <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest mb-1">Logistics</p>
                        <p className="text-white text-xl font-bold italic">eKart</p>
                      </div>
                    </div>
                    <div className="pt-2 text-[10px] font-mono text-slate-600 text-center">
                      Ref: {activeScan.tracking}
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div className="bg-rose-500/10 border-2 border-rose-500/50 rounded-2xl p-6 animate-in shake">
                  <div className="flex items-center gap-3 mb-2">
                    <XCircle className="text-rose-500" size={28} />
                    <h3 className="text-rose-500 font-black text-lg tracking-tight uppercase">Lookup Failed</h3>
                  </div>
                  <p className="text-rose-200/80 text-sm font-medium leading-relaxed">{error}</p>
                  <button 
                    onClick={() => { setError(null); setLastCode(''); setIsProcessing(false); }}
                    className="mt-4 w-full bg-rose-500 text-white font-black py-3 rounded-xl active:scale-[0.98] transition-transform"
                  >
                    DISMISS
                  </button>
                </div>
              )}

              {!isProcessing && !activeScan && !error && inputMode === 'camera' && (
                <div className="bg-slate-900 border-2 border-slate-800 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center opacity-40">
                  <Package size={48} className="text-slate-600 mb-4" />
                  <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Awaiting Live Feed Input</p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-black tracking-tight">LOG HISTORY</h2>
              <button 
                onClick={clearHistory}
                className="text-slate-500 flex items-center gap-1.5 text-xs font-black uppercase tracking-widest hover:text-rose-500 transition-colors"
              >
                <Trash2 size={14} />
                Purge
              </button>
            </div>
            
            {history.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-16 text-center text-slate-600 flex flex-col items-center">
                <History size={64} className="mb-6 opacity-10" />
                <p className="font-bold uppercase tracking-widest text-sm">No Local Records</p>
              </div>
            ) : (
              <div className="space-y-3 pb-12">
                {history.map((item) => (
                  <div key={item.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex gap-4 items-center active:bg-slate-800 transition-colors">
                    <div className="w-14 h-14 bg-[#2874f0] rounded-xl flex flex-col items-center justify-center text-white shadow-lg">
                      <span className="text-[10px] font-black uppercase leading-none opacity-60">Qty</span>
                      <span className="text-xl font-black">{item.qty}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-white truncate text-lg leading-tight">{item.product}</h4>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-[10px] font-mono text-slate-500 font-bold">{item.tracking}</span>
                        <span className="text-[10px] font-black text-[#2874f0] uppercase">{new Date(item.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer Branding */}
      <footer className="bg-slate-900 border-t border-slate-800 p-4 absolute bottom-0 w-full flex items-center justify-between z-10">
        <div className="flex items-center gap-2">
           <Info size={14} className="text-slate-600" />
           <span className="text-slate-600 text-[10px] font-black uppercase tracking-tighter">Automated Dispatch v2.5</span>
        </div>
        <div className="bg-[#2874f0]/10 border border-[#2874f0]/30 px-3 py-1 rounded-md">
           <span className="text-[#2874f0] text-[9px] font-black uppercase tracking-widest">Secure Handshake</span>
        </div>
      </footer>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .shake {
          animation: shake 0.2s cubic-bezier(.36,.07,.19,.97) both;
        }
      `}</style>
    </div>
  );
};

export default App;
