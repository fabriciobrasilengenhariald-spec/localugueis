import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Search, 
  Plus, 
  History, 
  Package, 
  ArrowRight,
  Loader2,
  AlertCircle,
  X,
  ChevronDown,
  MessageSquare,
  Download,
  CheckCircle2,
  Copy,
  Printer,
  Trash2,
  Box,
  Share2
} from 'lucide-react';
import { Asset } from './types';
import { parseAssetText } from './services/geminiService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function App() {
  const [inputText, setInputText] = useState('');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isInputVisible, setIsInputVisible] = useState(false);
  const [expandedAssets, setExpandedAssets] = useState<Record<string, boolean>>({});
  const [expandedObservations, setExpandedObservations] = useState<Record<string, boolean>>({});
  const [copySuccess, setCopySuccess] = useState(false);

  const INITIAL_DATA_TEXT = `15949 - BEBEDOURO INDUSTRIAL DE COLUNA EM AÇO INOX 25L
07/04/2026 - NFE / 42867 - SU - 7524 - GMF FABRICACAO E MANUTENCAO DE BEBEDOUROS LTDA
11/02/2026 - NFE / 8746 - SU - 6611 - CENTRAL DAS LIXEIRAS COMERCIO VAREJISTA DE COLETORES EIRELI

13843 - CARRINHO PLATAFORMA
07/04/2026 - NFE / 152526 - SU - 2625 - PARFEL PARAFUSO FERRAGENS LTDA

14215 - CINTO DE SEGURANÇA
08/04/2026 - NFE / 15105 - SU - 3555 - CARLOS ALBERTO VITORIA MARTINS

14346 - ESMERILHADEIRA ANGULAR
01/04/2026 - NFE / 437760 - SU - 3656 - FERIMPORT COMERCIO REPRESENTACAO E IMPORTACAO LTDA

333 - ESMERILHADEIRA ANGULAR ELETRICA, DIAMETRO DO DISCO
23/02/2026 - NFE / 116829 - SU - 3657 - FERIMPORT COMERCIO REPRESENTACAO E IMPORTACAO LTDA.

17774 - ESMERILHADEIRA ANGULAR ELETRICA, DIAMETRO DO DISCO 7 BOSCH GWS 2200 180 220V
31/03/2026 - NFE / 118905 - SU - 3657 - FERIMPORT COMERCIO REPRESENTACAO E IMPORTACAO LTDA.

17814 - GUINCHO ELETRICO 1500KG - 220V - MODELO CDH ALUMINUM ELECTRIC WINC
01/04/2026 - REC / 14329 - SU - 7949 - PLANTAO SERVICO DE TELECOMUNICACOES EIRELI

13456 - MARTELETE GBH 2-24D- BOSCH
23/02/2026 - NFE / 116829 - SU - 3657 - FERIMPORT COMERCIO REPRESENTACAO E IMPORTACAO LTDA..

17642 - SERRA CIRCULAR 1500W 220V - BOSCH
22/01/2026 - NFE / 61095 - SU - 1264 - FERRAGENS NEGRAO COM LTDA

17691 - SERRA CORTE RAPIDO 2300W 14" 220V
23/02/2026 - NFE / 64622 - SU - 1264 - FERRAGENS NEGRAO COM LTDA

13542 - TALABARTE Y ELASTICO ABS
08/04/2026 - NFE / 15105 - SU - 3555 - CARLOS ALBERTO VITORIA MARTINS

17786 - TRAVA QUEDAS P/CORDA 12 MM
08/04/2026 - NFE / 15105 - SU - 3555 - CARLOS ALBERTO VITORIA MARTINS`;

  useEffect(() => {
    const saved = localStorage.getItem('assetlog_data');
    if (saved && JSON.parse(saved).length > 0) {
      setAssets(JSON.parse(saved));
    } else {
      const initializeData = async () => {
        setIsLoading(true);
        try {
          const parsedAssets = await parseAssetText(INITIAL_DATA_TEXT);
          setAssets(parsedAssets);
        } catch (err) {
          console.error("Initial load failed", err);
        } finally {
          setIsLoading(false);
        }
      };
      initializeData();
    }
  }, []);

  useEffect(() => {
    if (assets.length > 0) {
      localStorage.setItem('assetlog_data', JSON.stringify(assets));
    }
  }, [assets]);

  const handleClearObservations = () => {
    if (window.confirm('Atenção: Deseja apagar todas as observações/localizações? Os equipamentos e datas serão mantidos.')) {
      const resetAssets = assets.map(asset => ({
        ...asset,
        history: asset.history.map(h => ({ ...h, observation: '' }))
      }));
      setAssets(resetAssets);
      // Force immediate save for robustness
      localStorage.setItem('assetlog_data', JSON.stringify(resetAssets));
    }
  };

  const stats = useMemo(() => {
    const totalTransactions = assets.reduce((acc, curr) => acc + curr.history.length, 0);
    const completedObservations = assets.reduce((acc, curr) => 
      acc + curr.history.filter(h => h.observation && h.observation.trim().length > 0).length, 0
    );
    const progress = totalTransactions > 0 ? (completedObservations / totalTransactions) * 100 : 0;
    return { totalTransactions, completedObservations, progress };
  }, [assets]);

  const updateObservation = (assetId: string, transactionIndex: number, text: string) => {
    setAssets(prev => prev.map(a => {
      if (a.id === assetId) {
        const newHistory = [...a.history];
        newHistory[transactionIndex] = { ...newHistory[transactionIndex], observation: text };
        return { ...a, history: newHistory };
      }
      return a;
    }));
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('Relatório de Gestão de Equipamentos - LD Locações', 14, 22);
    doc.setFontSize(10);
    doc.text(`Data: ${new Date().toLocaleString('pt-BR')}`, 14, 28);
    
    let currentY = 35;
    assets.forEach((asset) => {
      if (currentY > 260) { doc.addPage(); currentY = 20; }
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(`${asset.id} - ${asset.description}`, 14, currentY);
      currentY += 5;

      const tableData = asset.history.map(h => [
        h.date,
        `${h.type} / ${h.number}`,
        h.supplierName,
        h.observation || '--'
      ]);

      autoTable(doc, {
        startY: currentY,
        head: [['Data', 'Documento', 'Fornecedor', 'Observação']],
        body: tableData,
        theme: 'striped',
        styles: { fontSize: 8 },
      });
      currentY = (doc as any).lastAutoTable.finalY + 10;
    });
    doc.save(`relatorio_ld_locacoes_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  const copyMarkdown = () => {
    let md = "# RELATÓRIO LD LOCAÇÕES\n\n";
    assets.forEach(asset => {
      md += `## ${asset.description} (${asset.id})\n`;
      asset.history.forEach(h => {
        md += `* **DATA:** ${h.date} | **DOC:** ${h.type}/${h.number}\n`;
        md += `  **OBS:** ${h.observation || 'Sem observação'}\n\n`;
      });
    });
    navigator.clipboard.writeText(md);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const filteredAssets = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return assets.filter(asset => 
      asset.description.toLowerCase().includes(query) ||
      asset.id.toLowerCase().includes(query)
    );
  }, [assets, searchQuery]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-24 text-[#2D3436] font-sans overflow-x-hidden">
      {/* BRANDING HEADER */}
      <header className="max-w-5xl mx-auto px-6 py-12 flex items-center gap-6">
        <div className="w-16 h-16 bg-[#2563EB] rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/30">
          <Box className="text-white w-8 h-8" />
        </div>
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight text-[#1E293B]">LD Locações</h1>
          <p className="text-slate-500 font-medium text-lg">Gestão de Localização e Estado de Equipamentos</p>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 space-y-8">
        {/* PROGRESS CARD */}
        <section className="bg-white border border-[#E2E8F0] p-8 rounded-3xl shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#94A3B8]">Preenchimento de Observações</h2>
            <span className="text-xl font-black text-[#2563EB] font-mono">{Math.round(stats.progress)}%</span>
          </div>
          <div className="w-full h-4 bg-[#F1F5F9] rounded-full overflow-hidden p-1 shadow-inner">
            <motion.div 
              className="h-full bg-[#2563EB] rounded-full shadow-[0_0_15px_rgba(37,99,235,0.4)]"
              initial={{ width: 0 }}
              animate={{ width: `${stats.progress}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </div>
        </section>

        {/* ACTIONS BAR */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
             <button 
               onClick={copyMarkdown}
               className="flex items-center gap-3 px-6 py-3 bg-white border border-[#E2E8F0] rounded-xl text-sm font-bold text-[#475569] hover:bg-slate-50 transition-all hover:border-[#CBD5E1] shadow-sm"
             >
               {copySuccess ? <CheckCircle2 className="w-4 h-4 text-emerald-500" /> : <Share2 className="w-4 h-4" />}
               {copySuccess ? "Copiado!" : "Exportar Markdown"}
             </button>
             <button 
               onClick={exportToPDF}
               className="flex items-center gap-3 px-6 py-3 bg-white border border-[#E2E8F0] rounded-xl text-sm font-bold text-[#475569] hover:bg-slate-50 transition-all hover:border-[#CBD5E1] shadow-sm"
             >
               <Printer className="w-4 h-4" />
               Gerar PDF
             </button>
             <button 
               onClick={handleClearObservations}
               className="flex items-center gap-3 px-6 py-3 bg-white border border-red-100 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 transition-all hover:border-red-200 shadow-sm"
             >
               <Trash2 className="w-4 h-4" />
               Limpar Observações
             </button>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Pesquisar equipamento..."
                className="bg-white border border-[#E2E8F0] pl-12 pr-6 py-3 text-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition-all w-64 shadow-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <span className="flex items-center gap-2 text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
               <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
               Dados guardados no browser
            </span>
          </div>
        </div>

        {/* EQUIPMENT LIST */}
        <div className="space-y-4 pt-4">
          <AnimatePresence mode="popLayout">
            {filteredAssets.map((asset) => (
              <motion.div 
                layout
                key={asset.id}
                className="bg-white border border-[#E2E8F0] rounded-3xl overflow-hidden shadow-sm"
              >
                {/* LEVEL 1: EQUIPAMENTO */}
                <div 
                  onClick={() => setExpandedAssets(prev => ({...prev, [asset.id]: !prev[asset.id]}))}
                  className="p-6 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <motion.div 
                      animate={{ rotate: expandedAssets[asset.id] ? 180 : 0 }}
                      className="text-slate-300 group-hover:text-blue-500 transition-colors"
                    >
                      <ChevronDown className="w-5 h-5" />
                    </motion.div>
                    <div className="flex flex-col">
                      <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{asset.id}</span>
                      <h3 className="text-xl font-bold text-[#1E293B] group-hover:text-blue-600 transition-colors leading-tight">{asset.description}</h3>
                    </div>
                  </div>
                  <div className="bg-[#F8F9FA] px-3 py-1 rounded-full border border-[#E2E8F0] text-[10px] font-bold text-slate-500">
                    {asset.history.length} {asset.history.length === 1 ? 'REGISTRO' : 'REGISTROS'}
                  </div>
                </div>

                {/* LEVEL 2: DATAS */}
                <AnimatePresence>
                  {expandedAssets[asset.id] && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-6 pb-6 space-y-3"
                    >
                      {asset.history.map((record, idx) => {
                        const obsKey = `${asset.id}-${idx}`;
                        const isExpanded = expandedObservations[obsKey];
                        const hasObservation = record.observation && record.observation.trim().length > 0;

                        return (
                          <div key={idx} className="border border-slate-100 rounded-2xl overflow-hidden">
                            <div 
                              onClick={() => setExpandedObservations(prev => ({...prev, [obsKey]: !prev[obsKey]}))}
                              className="px-6 py-4 flex items-center justify-between cursor-pointer bg-[#FDFDFE] hover:bg-slate-50 transition-colors"
                            >
                              <div className="flex items-center gap-4">
                                <motion.div animate={{ rotate: isExpanded ? 90 : 0 }} className="text-slate-300">
                                   <ChevronDown className="w-4 h-4 -rotate-90" />
                                </motion.div>
                                <div className="flex items-center gap-2">
                                  <span className="text-slate-400">📅</span>
                                  <span className="text-sm font-bold text-[#475569]">{record.date}</span>
                                  <span className="text-slate-300 mx-2">—</span>
                                  <span className={`text-[10px] uppercase font-black ${hasObservation ? 'text-emerald-500' : 'text-slate-400'}`}>
                                    {hasObservation ? 'Observado' : 'Aguardando Notas'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <AnimatePresence>
                              {isExpanded && (
                                <motion.div 
                                  initial={{ height: 0 }}
                                  animate={{ height: "auto" }}
                                  exit={{ height: 0 }}
                                  className="bg-white border-t border-slate-50 p-6 space-y-6"
                                >
                                  <div>
                                    <h4 className="text-[10px] font-black text-[#94A3B8] uppercase tracking-widest mb-3">Documento de Origem:</h4>
                                    <div className="bg-[#F8F9FA] px-4 py-3 rounded-xl border border-[#E2E8F0] text-sm font-medium text-[#475569]">
                                       {record.type} / {record.number} - SU-{record.su} - {record.supplierName}
                                    </div>
                                  </div>

                                  <div className="space-y-3">
                                    <label className="text-[10px] font-black text-[#2563EB] uppercase tracking-widest flex items-center gap-2">
                                      <MessageSquare className="w-3 h-3" />
                                      Escrever Localização / Observação:
                                    </label>
                                    <textarea 
                                      value={record.observation || ''}
                                      onChange={(e) => updateObservation(asset.id, idx, e.target.value)}
                                      className="w-full h-32 bg-[#F8F9FA] border border-[#E2E8F0] rounded-2xl p-6 text-sm text-[#334155] focus:outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all resize-none placeholder:text-slate-300 shadow-inner"
                                      placeholder="Ex: Obra 5 - Setor manutenção..."
                                    />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
