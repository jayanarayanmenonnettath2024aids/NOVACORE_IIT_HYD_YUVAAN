import { useState, useEffect } from 'react'
import { Plus, Loader2, ArrowRight } from 'lucide-react'

export default function Dashboard({ onSelectCase }) {
    const [cases, setCases] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetch('http://localhost:8000/api/ingest/cases')
            .then(res => res.json())
            .then(data => {
                setCases(data)
                setLoading(false)
            })
            .catch(err => {
                console.error("Error fetching cases", err)
                setLoading(false)
            })
    }, [])

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-semibold text-white">Active Credit Cases</h2>
                    <p className="text-slate-400 text-sm mt-1">Manage and evaluate corporate lending applications</p>
                </div>
                <button
                    className="bg-gold-500 hover:bg-gold-600 text-navy-950 px-4 py-2 rounded-md font-medium flex items-center gap-2 transition-colors"
                    onClick={() => onSelectCase('new')} // We can handle 'new' creation or demo seed
                >
                    <Plus size={18} /> New Case Upload
                </button>
            </div>

            {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="animate-spin text-gold-500" size={32} /></div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {cases.map(c => (
                        <div
                            key={c.id}
                            className="bg-navy-900 border border-navy-800 rounded-lg p-6 hover:border-gold-500/50 transition-colors cursor-pointer group"
                            onClick={() => onSelectCase(c.id)}
                        >
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="font-medium text-lg text-white">{c.borrower_name}</h3>
                                <span className={`px-2 py-1 text-xs font-semibold rounded ${c.risk_rating === 'A' ? 'bg-green-900/50 text-green-400' :
                                        c.risk_rating === 'B' ? 'bg-amber-900/50 text-amber-400' :
                                            c.risk_rating === 'C' ? 'bg-orange-900/50 text-orange-400' :
                                                c.risk_rating === 'D' ? 'bg-red-900/50 text-red-400' :
                                                    'bg-slate-800 text-slate-400'
                                    }`}>
                                    Rating: {c.risk_rating}
                                </span>
                            </div>

                            <div className="space-y-2 text-sm text-slate-300">
                                <div className="flex justify-between">
                                    <span>Sector</span>
                                    <span className="text-white">{c.sector || 'N/A'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Loan Ask</span>
                                    <span className="text-white">₹{c.loan_ask} Cr</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Score</span>
                                    <span className="text-white font-medium">{c.total_score || '--'}/1000</span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Status</span>
                                    <span className="text-gold-400">{c.status}</span>
                                </div>
                            </div>

                            <div className="mt-6 pt-4 border-t border-navy-800 flex justify-between items-center text-sm font-medium text-slate-400 group-hover:text-gold-400 transition-colors">
                                <span>View Case File</span>
                                <ArrowRight size={16} />
                            </div>
                        </div>
                    ))}
                    {cases.length === 0 && (
                        <div className="col-span-full py-12 text-center text-slate-500">
                            No cases found. Run the seed script to load mock data.
                        </div>
                    )}
                </div>
            )}
        </div>
    )
}
