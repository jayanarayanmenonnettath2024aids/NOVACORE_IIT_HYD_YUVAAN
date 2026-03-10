import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, ShieldAlert, AlertTriangle } from 'lucide-react';
import { api } from '../api';

export default function Dashboard() {
    const [cases, setCases] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getCases()
            .then(data => { setCases(data); setLoading(false); })
            .catch(console.error);
    }, []);

    const getScoreColor = (score) => {
        if (score >= 700) return 'bg-status-pass';
        if (score >= 550) return 'bg-gold-500';
        if (score >= 400) return 'bg-status-warning';
        return 'bg-status-critical';
    };

    return (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

            {/* Header */}
            <div className="flex justify-between items-center border-b border-navy-800 pb-6 mb-8">
                <div>
                    <h1 className="text-3xl font-serif font-bold text-white tracking-tight">Case Management</h1>
                    <p className="text-slate-400 text-sm mt-1 flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-status-pass"></span>
                        {cases.length} active credit applications in queue
                    </p>
                </div>
                <button className="bg-gold-500 hover:bg-gold-400 text-navy-950 px-5 py-2.5 rounded font-bold text-sm shadow-lg flex items-center gap-2 transition-all">
                    <PlusCircle size={18} /> New Appraisal
                </button>
            </div>

            {/* Main Table Card */}
            <div className="bg-navy-900 border border-navy-800 rounded shadow-xl overflow-hidden">

                {/* Table Toolbar */}
                <div className="p-4 border-b border-navy-800 flex justify-between bg-navy-900/50">
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                        <input
                            type="text"
                            placeholder="Search by company..."
                            className="bg-navy-950 border border-navy-800 rounded pl-10 pr-4 py-1.5 text-sm text-white focus:border-gold-500 focus:outline-none w-64 transition-colors"
                        />
                    </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-navy-950 text-slate-400 text-xs uppercase tracking-wider font-bold">
                                <th className="p-4 border-b border-navy-800 w-1/4">Borrower Entity</th>
                                <th className="p-4 border-b border-navy-800">Sector</th>
                                <th className="p-4 border-b border-navy-800">Loan Ask</th>
                                <th className="p-4 border-b border-navy-800 w-48">Score (Base)</th>
                                <th className="p-4 border-b border-navy-800 text-center">Status</th>
                                <th className="p-4 border-b border-navy-800 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-navy-800">

                            {loading && Array(3).fill(0).map((_, i) => (
                                <tr key={i} className="animate-pulse">
                                    <td className="p-4"><div className="h-4 bg-navy-800 rounded w-3/4"></div></td>
                                    <td className="p-4"><div className="h-4 bg-navy-800 rounded w-1/2"></div></td>
                                    <td className="p-4"><div className="h-4 bg-navy-800 rounded w-16"></div></td>
                                    <td className="p-4"><div className="h-4 bg-navy-800 rounded w-full"></div></td>
                                    <td className="p-4"><div className="h-6 bg-navy-800 rounded w-24 mx-auto"></div></td>
                                    <td className="p-4 flex justify-end"><div className="h-8 bg-navy-800 rounded w-20"></div></td>
                                </tr>
                            ))}

                            {!loading && cases.map((c) => (
                                <tr key={c.id} className="hover:bg-navy-800/50 transition-colors group">
                                    <td className="p-4">
                                        <div className="flex items-center gap-3">
                                            <div>
                                                <Link to={`/cases/${c.id}`} className="font-serif font-bold text-white group-hover:text-gold-400 transition-colors">{c.company_name}</Link>
                                                {c.id.includes('demo') && (
                                                    <span className="ml-2 inline-block px-1.5 py-0.5 bg-gold-500/10 border border-gold-500/30 text-gold-400 text-[10px] uppercase font-bold tracking-widest rounded-sm">DEMO</span>
                                                )}
                                                <div className="text-slate-500 text-xs font-mono mt-1">ID: {c.id.split('-').pop()}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 text-slate-300 text-sm">{c.sector}</td>
                                    <td className="p-4">
                                        <div className="text-white font-mono font-bold">₹{c.loan_ask_cr}Cr</div>
                                        <div className="text-slate-500 text-xs">{c.tenor_months} months</div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-white font-mono font-bold w-10">{c.final_score}</span>
                                            <div className="flex-1 h-1.5 bg-navy-950 rounded-full overflow-hidden">
                                                <div className={`h-full ${getScoreColor(c.final_score)}`} style={{ width: `${Math.max(0, (c.final_score / 1000) * 100)}%` }}></div>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 text-center">
                                        <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-navy-950 border border-navy-700 text-slate-300">
                                            {c.status}
                                        </div>
                                    </td>
                                    <td className="p-4 text-right">
                                        <Link to={`/cases/${c.id}`} className="text-gold-400 hover:text-white font-bold text-sm bg-gold-400/10 hover:bg-gold-400/20 px-4 py-2 rounded transition-colors inline-block">
                                            View →
                                        </Link>
                                    </td>
                                </tr>
                            ))}

                            {!loading && cases.length === 0 && (
                                <tr>
                                    <td colSpan="6" className="p-12 text-center text-slate-500">
                                        No cases available. Please seed the database or create a new case.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    )
}
