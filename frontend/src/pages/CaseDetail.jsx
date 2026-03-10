import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api';
import { ArrowLeft, RefreshCw, FileText, Activity, ShieldAlert, Award, FileSearch, Scale, CheckCircle2, Download, UploadCloud } from 'lucide-react';
import ScoreGauge from '../components/ScoreGauge';
import ContradictionCard from '../components/ContradictionCard';
import CAMAuditViewer from '../components/CAMAuditViewer';

const DD_FIELDS = [
    { key: 'capacity', label: 'Capacity Utilization', group: 'Site Visit', options: [['<30%', -20], ['30–50%', -12], ['50–70%', -5], ['70–85%', 0], ['>85%', 5]] },
    { key: 'plant', label: 'Plant Condition', group: 'Site Visit', options: [['Poor', -10], ['Fair', -5], ['Good', 0], ['Excellent', 5]] },
    { key: 'inventory', label: 'Inventory Observation', group: 'Site Visit', options: [['Overstocked', -8], ['Normal', 0], ['Low', -5]] },
    { key: 'workers', label: 'Worker Presence vs Claimed', group: 'Site Visit', options: [['<50%', -10], ['50–80%', -5], ['Matches', 0]] },
    { key: 'mgmt', label: 'Management Cooperation', group: 'Management Interview', options: [['Evasive', -15], ['Partially cooperative', -5], ['Fully cooperative', 0]] },
    { key: 'succession', label: 'Succession Planning', group: 'Management Interview', options: [['None', -8], ['Informal', -3], ['Formal', 0]] },
    { key: 'rpt', label: 'Related Party Tx Explanation', group: 'Management Interview', options: [['Unsatisfactory', -12], ['Partial', -5], ['Satisfactory', 0]] },
    { key: 'bizplan', label: 'Business Plan Clarity', group: 'Management Interview', options: [['Vague', -8], ['Moderate', -3], ['Clear and data-backed', 3]] },
];

export default function CaseDetail() {
    const { id } = useParams();
    const [caseData, setCaseData] = useState(null);
    const [scoreData, setScoreData] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [camPaths, setCamPaths] = useState(null);

    const fetchAll = async () => {
        try {
            const dbCase = await api.getCase(id);
            setCaseData(dbCase);
            const score = await api.getScore(id);
            if (score) setScoreData(score);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchAll(); }, [id]);

    if (loading) return <div className="p-12 text-center text-slate-500 font-mono animate-pulse tracking-widest uppercase">Initializing Interface...</div>;
    if (!caseData) return <div className="p-12 text-center text-status-critical font-bold">Error: Case not found in database.</div>;

    const handleRunIngest = async () => { setActionLoading('ingest'); await api.runIngestion(id); await fetchAll(); setActionLoading(false); };
    const handleRunContra = async () => { setActionLoading('contra'); await api.runContradictions(id); await fetchAll(); setActionLoading(false); };
    const handleRunRes = async () => { setActionLoading('research'); await api.runResearch(id); await fetchAll(); setActionLoading(false); };
    const handleGenCam = async () => { setActionLoading('cam'); const paths = await api.generateCAM(id); setCamPaths(paths); await fetchAll(); setActionLoading(false); };

    const handleDDChange = async (key, val, delta, label) => {
        await api.submitDD(id, { field_key: key, field_label: label, selected_value: val, score_delta: delta, officer_note: '' });
        // Live update Score Without full refresh
        const newScore = await api.getScore(id);
        if (newScore) setScoreData(newScore);
        const newCase = await api.getCase(id);
        setCaseData(newCase);
    };

    const getDDEntry = (key) => caseData.dd_entries.find(e => e.field_key === key);

    return (
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6">

            {/* Top Breadcrumb */}
            <div className="mb-6">
                <Link to="/cases" className="text-slate-500 hover:text-white flex items-center gap-2 text-sm font-bold transition-colors w-fit">
                    <ArrowLeft size={16} /> Back to Dashboard
                </Link>
            </div>

            <div className="flex flex-col xl:flex-row gap-6">
                {/* Left Sidebar (240px max-w) */}
                <div className="xl:w-80 flex flex-col gap-6">
                    <div className="bg-navy-900 border border-navy-800 p-6 rounded shadow-xl sticky top-24">
                        <h2 className="text-xl font-serif font-bold text-white mb-1">{caseData.company_name}</h2>
                        <div className="flex flex-wrap gap-2 mb-6">
                            <span className="text-xs font-mono font-bold bg-navy-950 border border-navy-700 px-2 py-1 rounded text-slate-400">{caseData.sector}</span>
                            <span className="text-xs font-bold bg-navy-950 border border-navy-700 px-2 py-1 rounded text-gold-400">{caseData.status}</span>
                        </div>

                        <ScoreGauge score={scoreData?.final_score || caseData.final_score} title="LIVE SCORE GAUGE" decision={scoreData?.decision || caseData.decision} />

                        <div className="mt-6 pt-6 border-t border-navy-800 space-y-4">
                            <div>
                                <p className="text-xs uppercase tracking-widest font-bold text-slate-500 mb-1">Requested Facility</p>
                                <p className="font-mono text-white text-lg font-bold">₹{caseData.loan_ask_cr} Cr</p>
                                <p className="text-sm text-slate-400 font-mono mt-1">{caseData.tenor_months} months</p>
                            </div>
                            {scoreData && scoreData.recommended_limit_cr > 0 && (
                                <div>
                                    <p className="text-xs uppercase tracking-widest font-bold text-slate-500 mb-1">Recommended</p>
                                    <p className="font-mono text-gold-400 text-lg font-bold">₹{scoreData.recommended_limit_cr.toFixed(2)} Cr @ {scoreData.recommended_rate_pct}%</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 min-w-0">

                    {/* Tabs Navigation */}
                    <div className="flex overflow-x-auto border-b border-navy-800 mb-6 custom-scrollbar scroll-smooth whitespace-nowrap">
                        {[
                            { id: 'overview', icon: Activity, label: 'Overview' },
                            { id: 'ingest', icon: UploadCloud, label: 'Data Ingestor' },
                            { id: 'contra', icon: ShieldAlert, label: 'Contradictions' },
                            { id: 'research', icon: FileSearch, label: 'Research' },
                            { id: 'dd', icon: CheckCircle2, label: 'Due Diligence' },
                            { id: 'score', icon: Scale, label: 'Score Breakdown' },
                            { id: 'cam', icon: FileText, label: 'CAM Preview' }
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all
                  ${activeTab === tab.id ? 'border-gold-500 text-gold-400 bg-gold-500/5' : 'border-transparent text-slate-400 hover:text-white hover:bg-navy-800/50'}`}
                            >
                                <tab.icon size={16} /> {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content Rendering */}
                    <div className="bg-navy-900 border border-navy-800 rounded min-h-[600px] shadow-xl p-6 lg:p-8">

                        {/* OVERVIEW TAB */}
                        {activeTab === 'overview' && (
                            <div className="animate-fade-up">
                                <h3 className="text-2xl font-serif font-bold text-white mb-6">Case Overview</h3>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                                    <div className="bg-navy-950 border border-navy-800 p-4 rounded text-center">
                                        <p className="uppercase tracking-widest text-[10px] font-bold text-slate-500 mb-2">Contradiction Flags</p>
                                        <div className="flex justify-center gap-2 font-mono">
                                            <span className="bg-status-critical/20 text-status-critical px-2 py-1 rounded text-sm">{caseData.contradictions.filter(c => c.level === 'CRITICAL').length} CRITICAL</span>
                                            <span className="bg-status-warning/20 text-status-warning px-2 py-1 rounded text-sm">{caseData.contradictions.filter(c => c.level === 'WARNING').length} WARNING</span>
                                        </div>
                                    </div>
                                    <div className="bg-navy-950 border border-navy-800 p-4 rounded text-center">
                                        <p className="uppercase tracking-widest text-[10px] font-bold text-slate-500 mb-2">Research Findings</p>
                                        <div className="flex justify-center gap-2 font-mono">
                                            <span className="bg-status-critical/20 text-status-critical px-2 py-1 rounded text-sm">{caseData.research_findings.filter(c => c.risk_level === 'CRITICAL').length} CRITICAL</span>
                                            <span className="text-slate-500 px-2 py-1 text-sm font-bold">{caseData.research_findings.length} Total</span>
                                        </div>
                                    </div>
                                    <div className="bg-navy-950 border border-navy-800 p-4 rounded text-center">
                                        <p className="uppercase tracking-widest text-[10px] font-bold text-slate-500 mb-2">Manual Updates</p>
                                        <span className="text-white font-mono text-xl">{caseData.dd_entries.length}</span>
                                        <span className="text-slate-500 ml-2 text-xs">Fields Checked</span>
                                    </div>
                                    <div className="bg-navy-950 border border-navy-800 p-4 rounded text-center">
                                        <p className="uppercase tracking-widest text-[10px] font-bold text-slate-500 mb-2">Decision Model</p>
                                        <span className="text-gold-400 font-bold font-serif">{scoreData?.decision || 'PENDING'}</span>
                                    </div>
                                </div>

                                {scoreData && (
                                    <div className="bg-navy-950 border border-navy-800 rounded p-6">
                                        <h4 className="font-bold text-white mb-4 uppercase text-xs tracking-widest">Score Composition Matrix</h4>
                                        <div className="grid grid-cols-4 gap-4 text-center font-mono">
                                            <div>
                                                <p className="text-3xl text-status-info font-bold">{scoreData.base_score}</p>
                                                <p className="text-slate-500 text-xs mt-1">Five Cs Base</p>
                                            </div>
                                            <div className="text-slate-600 text-2xl flex items-center justify-center">-</div>
                                            <div>
                                                <p className="text-3xl text-status-critical font-bold">{Math.abs(scoreData.contradiction_penalty)}</p>
                                                <p className="text-slate-500 text-xs mt-1">Contradiction Pen</p>
                                            </div>
                                            <div>
                                                <p className="text-3xl text-white font-bold">{scoreData.final_score}</p>
                                                <p className="text-slate-500 text-xs mt-1">Final Total</p>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* DD TAB */}
                        {activeTab === 'dd' && (
                            <div className="animate-fade-up">
                                <div className="border-b border-navy-800 pb-4 mb-6 flex justify-between items-end">
                                    <div>
                                        <h3 className="text-2xl font-serif font-bold text-white mb-2">Primary Due Diligence</h3>
                                        <p className="text-slate-400 text-sm">Enter observations from site visits and management calls to update the score live.</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-8">
                                    {DD_FIELDS.reduce((acc, field) => {
                                        if (!acc[field.group]) acc[field.group] = [];
                                        acc[field.group].push(field);
                                        return acc;
                                    }, {}) && Object.entries(
                                        DD_FIELDS.reduce((acc, field) => { if (!acc[field.group]) acc[field.group] = []; acc[field.group].push(field); return acc; }, {})
                                    ).map(([group, fields]) => (
                                        <div key={group} className="space-y-6">
                                            <h4 className="text-gold-400 font-bold border-b border-navy-700 pb-2 uppercase tracking-widest text-[11px]">{group}</h4>
                                            {fields.map(f => {
                                                const current = getDDEntry(f.key);
                                                return (
                                                    <div key={f.key} className="bg-navy-950 border border-navy-800 p-4 rounded relative hover:border-gold-500/50 transition-colors">
                                                        <label className="block text-sm font-bold text-white mb-3">{f.label}</label>
                                                        <div className="relative">
                                                            <select
                                                                className="w-full bg-navy-900 border border-navy-700 rounded py-2.5 px-3 pr-8 text-sm text-slate-200 focus:outline-none focus:border-gold-500 appearance-none font-mono"
                                                                value={current ? current.selected_value : ""}
                                                                onChange={(e) => {
                                                                    if (!e.target.value) return;
                                                                    const opt = f.options.find(o => o[0] === e.target.value);
                                                                    handleDDChange(f.key, opt[0], opt[1], f.label);
                                                                }}
                                                            >
                                                                <option value="" disabled>Select Observation...</option>
                                                                {f.options.map(o => (
                                                                    <option key={o[0]} value={o[0]}>
                                                                        {o[0]} {o[1] < 0 ? `(${o[1]} pts)` : o[1] > 0 ? `(+${o[1]} pts)` : `(Matches)`}
                                                                    </option>
                                                                ))}
                                                            </select>
                                                            <div className="absolute inset-y-0 right-0 flex items-center px-2 pointer-events-none text-slate-500">
                                                                ▽
                                                            </div>
                                                        </div>
                                                        {current && (
                                                            <div className={`absolute top-4 right-4 text-xs font-mono font-bold px-2 py-0.5 rounded border ${current.score_delta < 0 ? 'bg-status-critical/10 text-status-critical border-status-critical/30' : 'bg-status-pass/10 text-status-pass border-status-pass/30'}`}>
                                                                {current.score_delta > 0 ? '+' : ''}{current.score_delta} PTS
                                                            </div>
                                                        )}
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* CONTRADICTIONS TAB */}
                        {activeTab === 'contra' && (
                            <div className="animate-fade-up">
                                <div className="border-b border-navy-800 pb-4 mb-6 flex justify-between items-center">
                                    <h3 className="text-2xl font-serif font-bold text-white">Contradiction Engine Report</h3>
                                    <button onClick={handleRunContra} disabled={actionLoading} className="bg-navy-800 hover:bg-navy-700 text-gold-400 border border-navy-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all">
                                        {actionLoading === 'contra' ? <RefreshCw className="animate-spin" size={16} /> : <RefreshCw size={16} />} Re-Run CC-01 to CC-07
                                    </button>
                                </div>
                                {caseData.contradictions.length === 0 ? (
                                    <div className="p-12 text-center border-2 border-dashed border-navy-800 rounded text-slate-500 font-mono">
                                        No checks have been run. Click Re-Run above.
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4">
                                        {caseData.contradictions.map(flag => <ContradictionCard key={flag.id} flag={flag} />)}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* RESEARCH TAB */}
                        {activeTab === 'research' && (
                            <div className="animate-fade-up">
                                <div className="border-b border-navy-800 pb-4 mb-6 flex justify-between items-center">
                                    <h3 className="text-2xl font-serif font-bold text-white">Live Research Feed</h3>
                                    <button onClick={handleRunRes} disabled={actionLoading} className="bg-navy-800 hover:bg-navy-700 text-gold-400 border border-navy-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all">
                                        {actionLoading === 'research' ? <RefreshCw className="animate-spin" size={16} /> : <FileSearch size={16} />} Run Tavily Agent
                                    </button>
                                </div>

                                {caseData.research_findings.length === 0 ? (
                                    <div className="p-12 text-center border-2 border-dashed border-navy-800 rounded text-slate-500 font-mono">
                                        No research findings found. Click Run Tavily Agent above.
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {caseData.research_findings.map(res => (
                                            <div key={res.id} className="bg-navy-950 border border-navy-800 p-4 rounded flex items-start gap-4">
                                                <div className={`mt-1 font-mono text-[10px] uppercase font-bold px-2 py-0.5 rounded border ${res.risk_level === 'CRITICAL' ? 'bg-status-critical/10 text-status-critical border-status-critical/30' : res.risk_level === 'WARNING' ? 'bg-status-warning/10 text-status-warning border-status-warning/30' : 'bg-navy-800 text-slate-400 border-navy-700'}`}>
                                                    {res.category}
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <p className="text-white text-sm leading-relaxed">{res.finding}</p>
                                                        {res.score_impact < 0 && (
                                                            <span className="text-xs font-mono font-bold text-status-critical bg-status-critical/10 px-2 rounded-sm whitespace-nowrap ml-4 border border-status-critical/20">
                                                                {res.score_impact} PTS
                                                            </span>
                                                        )}
                                                    </div>
                                                    <a href={res.source_url} target="_blank" rel="noreferrer" className="text-gold-400 hover:text-white text-[11px] font-mono flex items-center gap-1 w-fit transition-colors">
                                                        <ExternalLink size={10} /> Source Link
                                                    </a>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* SCORE BREAKDOWN TAB */}
                        {activeTab === 'score' && scoreData && (
                            <div className="animate-fade-up">
                                <h3 className="text-2xl font-serif font-bold text-white mb-6">Five Cs Model Allocation (1000 Total)</h3>
                                <div className="space-y-4">
                                    {['Character', 'Capacity', 'Capital', 'Collateral', 'Conditions'].map(c => {
                                        const cData = scoreData.five_cs[c];
                                        if (!cData) return null;
                                        return (
                                            <div key={c} className="bg-navy-950 border border-navy-800 p-5 rounded">
                                                <div className="flex justify-between items-center mb-3">
                                                    <h4 className="font-bold text-white uppercase tracking-widest text-sm">{c}</h4>
                                                    <div className="font-mono text-gold-400 font-bold">{cData.score} / {cData.max}</div>
                                                </div>
                                                <div className="h-2 w-full bg-navy-800 rounded overflow-hidden">
                                                    <div className="h-full bg-gold-400" style={{ width: `${(cData.score / cData.max) * 100}%` }}></div>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )}

                        {/* CAM PREVIEW TAB */}
                        {activeTab === 'cam' && (
                            <div className="animate-fade-up">
                                <div className="border-b border-navy-800 pb-4 mb-6 flex justify-between items-center">
                                    <h3 className="text-2xl font-serif font-bold text-white">Generated CAM Output</h3>
                                    <button onClick={handleGenCam} disabled={actionLoading} className="bg-gold-500 hover:bg-gold-400 text-navy-900 border border-navy-600 px-5 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all shadow-[0_0_15px_rgba(201,168,76,0.3)] hover:scale-105">
                                        {actionLoading === 'cam' ? <RefreshCw className="animate-spin" size={16} /> : <FileText size={16} />} Generate CAM
                                    </button>
                                </div>

                                {(caseData.status === 'CAM Ready' || camPaths) && (
                                    <div className="flex gap-4 mb-6">
                                        <a href={`http://localhost:8000/api/cases/${id}/cam/download/docx`} className="bg-navy-800 hover:bg-navy-700 text-white border border-navy-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all">
                                            <Download size={16} /> Download .DOCX (Word)
                                        </a>
                                        <a href={`http://localhost:8000/api/cases/${id}/cam/download/pdf`} className="bg-navy-800 hover:bg-navy-700 text-white border border-navy-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all">
                                            <Download size={16} /> Download .PDF
                                        </a>
                                    </div>
                                )}

                                {/* Simulated Viewer */}
                                <CAMAuditViewer
                                    txtVal={caseData.status === 'CAM Ready'
                                        ? "§1. Recommendation\\nCONDITIONAL APPROVE [1]. Based on extracted financials from the FY24 Annual Report [2], the company maintains a stable D/E ratio, but CC-02 indicates a CRITICAL divergence in ITC claims [3]. Limits have been adjusted downward automatically."
                                        : null
                                    }
                                    cxCitations={{
                                        "1": "Apex_Financials.xlsx, Page 1 — Ratios",
                                        "2": "Apex_Annual_Report_FY24.pdf, Page 42 — P&L",
                                        "3": "System Engine: Contradiction Check CC-02"
                                    }}
                                />
                            </div>
                        )}

                        {/* INGESTOR TAB */}
                        {activeTab === 'ingest' && (
                            <div className="animate-fade-up">
                                <div className="border-b border-navy-800 pb-4 mb-6 flex justify-between items-center">
                                    <h3 className="text-2xl font-serif font-bold text-white">Data Ingestion Pipeline</h3>
                                    <button onClick={handleRunIngest} disabled={actionLoading} className="bg-navy-800 hover:bg-navy-700 text-gold-400 border border-navy-600 px-4 py-2 rounded text-sm font-bold flex items-center gap-2 transition-all">
                                        {actionLoading === 'ingest' ? <RefreshCw className="animate-spin" size={16} /> : <UploadCloud size={16} />} Trigger Extraction
                                    </button>
                                </div>
                                {caseData.documents.length === 0 ? (
                                    <div className="p-12 text-center border-2 border-dashed border-navy-800 rounded text-slate-500 font-mono">
                                        No documents uploaded via API yet.
                                    </div>
                                ) : (
                                    <table className="w-full text-left font-mono text-sm">
                                        <thead className="bg-navy-950 text-slate-400 text-xs uppercase font-bold tracking-widest">
                                            <tr><th className="p-3 border-b border-navy-800">Filename</th><th className="p-3 border-b border-navy-800">Type</th><th className="p-3 border-b border-navy-800">Status</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-navy-800">
                                            {caseData.documents.map(d => (
                                                <tr key={d.id} className="hover:bg-navy-800/30">
                                                    <td className="p-3 text-slate-200">{d.filename}</td>
                                                    <td className="p-3 text-gold-400">{d.doc_type}</td>
                                                    <td className="p-3 text-status-pass flex items-center gap-1"><CheckCircle2 size={12} /> Parsed</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}
