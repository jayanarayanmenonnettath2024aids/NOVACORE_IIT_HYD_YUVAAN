import React, { useState, useEffect } from 'react';
import { ArrowLeft, RefreshCw, FileText, Activity, ShieldAlert, Award, FileSearch, Scale } from 'lucide-react';
import ScoreGauge from './ScoreGauge';
import ContradictionCard from './ContradictionCard';
import CAMAuditViewer from './CAMAuditViewer';

export default function CaseDetail({ caseId, onBack }) {
    const [activeTab, setActiveTab] = useState('overview');
    const [caseData, setCaseData] = useState(null);
    const [loading, setLoading] = useState(true);

    // We normally fetch from backend, mapping the demo JSON state for MVP
    // Assume state is injected fully by backend or we mock for demo presentation speed
    const mockDemoData = {
        id: 'demo-apex-123',
        borrower_name: 'Apex Textiles Pvt. Ltd.',
        sector: 'Textile Manufacturing',
        loan_ask: 8.5,
        status: 'Pending DD',
        risk_rating: 'B',
        total_score: 620,
        contradictions: [
            { id: 1, flag_label: "ITC Overclaim / Circular Trading Signal", risk_level: "CRITICAL", divergence_value: "18.0%", score_impact: -30, explanation: "ITC claimed in GSTR-3B exceeds available per GSTR-2A by > 10%", source_a: "GSTR-3B Outward", source_b: "GSTR-2A Auto" },
            { id: 2, flag_label: "Undisclosed Income / Tax Evasion Risk", risk_level: "WARNING", divergence_value: "26.3%", score_impact: -10, explanation: "Bank inflows diverge significantly from declared ITR", source_a: "Bank Statement", source_b: "ITR Schedule BP" }
        ],
        research_findings: [
            { id: 1, category: "Legal", risk_level: "CRITICAL", finding: "Active litigation by Osho Chemicals for unpaid dues of ₹1.8Cr in Tirupur Commercial Court.", source_url: "eCourts.gov.in" },
            { id: 2, category: "Regulatory", risk_level: "WARNING", finding: "Ministry of Textiles tightened export subsidy claims; 15% reduction in margins expected.", source_url: "Economic Times" }
        ]
    };

    useEffect(() => {
        // In real app: fetch(\`/api/cases/\${caseId}\`).then(...)
        setTimeout(() => {
            setCaseData(mockDemoData);
            setLoading(false);
        }, 500);
    }, [caseId]);

    if (loading) return <div className="flex justify-center p-20"><RefreshCw className="animate-spin text-gold-500" size={32} /></div>;

    const tabs = [
        { id: 'overview', label: 'Overview', icon: <Activity size={16} /> },
        { id: 'ingestor', label: 'Data Ingestor', icon: <FileText size={16} /> },
        { id: 'research', label: 'Research Feed', icon: <FileSearch size={16} /> },
        { id: 'dd', label: 'Due Diligence', icon: <Scale size={16} /> },
        { id: 'cam', label: 'CAM Preview', icon: <Award size={16} /> }
    ];

    return (
        <div className="space-y-6 animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-navy-800">
                <div className="flex items-center gap-4">
                    <button onClick={onBack} className="p-2 hover:bg-navy-800 rounded-full transition text-slate-400 hover:text-white">
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h2 className="text-2xl font-bold text-white">{caseData.borrower_name}</h2>
                        <div className="flex items-center gap-3 text-sm text-slate-400 mt-1">
                            <span>{caseData.sector}</span>
                            <span>•</span>
                            <span>Req: ₹{caseData.loan_ask} Cr</span>
                            <span>•</span>
                            <span className="text-gold-400 font-medium">Status: {caseData.status}</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-4">
                    <div className="text-right">
                        <div className="text-xs text-slate-500 font-bold uppercase tracking-wider mb-1">Total Score</div>
                        <div className="text-3xl font-bold text-amber-400">{caseData.total_score}</div>
                    </div>
                </div>
            </div>

            {/* Tabs Menu */}
            <div className="flex gap-2 border-b border-navy-800 pb-px">
                {tabs.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors \${
              activeTab === tab.id 
                ? 'border-gold-500 text-gold-400 bg-navy-900/50' 
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-navy-800/50'
            }`}
                    >
                        {tab.icon} {tab.label}
                    </button>
                ))}
            </div>

            {/* Tab Content Areas */}
            <div className="pt-2">
                {activeTab === 'overview' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-navy-900 border border-navy-800 rounded-lg p-6">
                            <h3 className="font-semibold text-white mb-4">Five Cs Assessment</h3>
                            <ScoreGauge score={caseData.total_score} />
                        </div>

                        <div className="bg-navy-900 border border-navy-800 rounded-lg p-6">
                            <h3 className="font-semibold text-white mb-4 flex items-center justify-between">
                                Contradiction Report
                                <span className="bg-red-950 text-red-400 text-xs px-2 py-1 rounded font-bold">
                                    {caseData.contradictions.filter(c => c.risk_level === 'CRITICAL').length} CRITICAL
                                </span>
                            </h3>
                            <div className="space-y-4">
                                {caseData.contradictions.map(c => <ContradictionCard key={c.id} flag={c} />)}
                            </div>
                        </div>
                    </div>
                )}

                {activeTab === 'cam' && (
                    <CAMAuditViewer />
                )}

                {activeTab === 'research' && (
                    <div className="bg-navy-900 border border-navy-800 rounded-lg p-6">
                        <h3 className="font-semibold text-white mb-4">Live Secondary Research Feed</h3>
                        <div className="space-y-3">
                            {caseData.research_findings.map(f => (
                                <div key={f.id} className="p-4 border border-navy-800 bg-navy-950 rounded flex gap-4">
                                    <span className={`px-2 py-1 h-fit text-xs font-bold rounded \${f.risk_level === 'CRITICAL' ? 'bg-red-900/50 text-red-400' : 'bg-orange-900/50 text-orange-400'}`}>{f.category}</span>
                                    <div>
                                        <p className="text-slate-200 text-sm">{f.finding}</p>
                                        <p className="text-xs text-gold-500/80 mt-2 font-mono">{f.source_url}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeTab === 'dd' && (
                    <div className="bg-navy-900 border border-navy-800 rounded-lg p-6">
                        <h3 className="font-semibold text-white mb-4">Primary Due Diligence Portal</h3>
                        <div className="text-slate-400 text-sm mb-6">Enter observations from site visit and management interview to dynamically adjust the score.</div>
                        <div className="grid grid-cols-2 gap-6">
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Capacity Utilization</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="<30%">{"<30% (-20 pts)"}</option>
                                    <option value="30-50%">{"30-50% (-12 pts)"}</option>
                                    <option value="50-70%">{"50-70% (-5 pts)"}</option>
                                    <option value="70-85%">{"70-85% (0 pts)"}</option>
                                    <option value=">85%">{">85% (+5 pts)"}</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Plant Condition</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="Poor">Poor (-10 pts)</option>
                                    <option value="Fair">Fair (-5 pts)</option>
                                    <option value="Good">Good (0 pts)</option>
                                    <option value="Excellent">Excellent (+5 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Inventory Observation</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="Overstocked">Overstocked (-8 pts)</option>
                                    <option value="Normal">Normal (0 pts)</option>
                                    <option value="Low">Low (-5 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Worker Presence vs Claimed Headcount</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="<50%">{"<50% (-10 pts)"}</option>
                                    <option value="50-80%">{"50-80% (-5 pts)"}</option>
                                    <option value="Matches">Matches (0 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Management Cooperation</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="Evasive">Evasive (-15 pts)</option>
                                    <option value="Partially cooperative">Partially cooperative (-5 pts)</option>
                                    <option value="Fully cooperative">Fully cooperative (0 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Succession Planning</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="None">None (-8 pts)</option>
                                    <option value="Informal">Informal (-3 pts)</option>
                                    <option value="Formal">Formal (0 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Related Party Transaction Explanation</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="Unsatisfactory">Unsatisfactory (-12 pts)</option>
                                    <option value="Partial">Partial (-5 pts)</option>
                                    <option value="Satisfactory">Satisfactory (0 pts)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Business Plan Clarity</label>
                                <select className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white focus:border-gold-500 focus:outline-none">
                                    <option value="">Select...</option>
                                    <option value="Vague">Vague (-8 pts)</option>
                                    <option value="Moderate">Moderate (-3 pts)</option>
                                    <option value="Clear and data-backed">Clear and data-backed (+3 pts)</option>
                                </select>
                            </div>
                        </div>
                        <div className="col-span-2 mt-4">
                            <label className="block text-xs uppercase text-slate-500 font-bold mb-2">Additional Qualitative Notes (max 500 chars)</label>
                            <textarea className="w-full bg-navy-950 border border-navy-800 rounded p-2 text-sm text-white h-24 focus:border-gold-500 focus:outline-none" maxLength="500"></textarea>
                        </div>

                        <button className="mt-6 bg-gold-500 text-navy-900 font-bold px-4 py-2 rounded">Submit Observations</button>
                    </div>
                )}
            </div>
        </div>
    );
}
