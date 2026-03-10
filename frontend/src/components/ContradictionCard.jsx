import React from 'react';
import { ShieldAlert, AlertTriangle, CheckCircle, ExternalLink } from 'lucide-react';

export default function ContradictionCard({ flag }) {
    const isCritical = flag.level === 'CRITICAL';
    const isWarning = flag.level === 'WARNING';

    const borderColor = isCritical ? 'border-status-critical' : isWarning ? 'border-status-warning' : 'border-status-pass';
    const textColor = isCritical ? 'text-status-critical' : isWarning ? 'text-status-warning' : 'text-status-pass';
    const bgColor = isCritical ? 'bg-status-critical/10' : isWarning ? 'bg-status-warning/10' : 'bg-status-pass/10';

    const Icon = isCritical ? ShieldAlert : isWarning ? AlertTriangle : CheckCircle;

    return (
        <div className={`mb-4 bg-navy-900 border-l-[3px] ${borderColor} border-y border-r border-navy-800 rounded`}>
            {/* Header (Always Visible) */}
            <div className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <div className="font-mono text-slate-500 font-bold bg-navy-950 px-2.5 py-1 rounded text-xs border border-navy-700">
                        {flag.check_id}
                    </div>
                    <h4 className="font-serif font-bold text-white tracking-wide">{flag.label}</h4>
                </div>
                <div className="flex items-center gap-6">
                    <div className={`flex items-center gap-1.5 text-xs font-bold tracking-widest ${textColor} uppercase`}>
                        <Icon size={14} /> {flag.level}
                    </div>
                    {flag.score_impact < 0 ? (
                        <div className="flex items-center gap-1 px-2.5 py-1 bg-status-critical/10 text-status-critical font-mono font-bold text-xs rounded border border-status-critical/30">
                            {flag.score_impact} PTS
                        </div>
                    ) : (
                        <div className="w-16"></div>
                    )}
                </div>
            </div>

            {/* Body */}
            <div className="px-4 pb-4 border-t border-navy-800/50 pt-4 bg-navy-900/40">
                <p className="text-slate-300 text-sm leading-relaxed mb-4">
                    {flag.explanation}
                </p>

                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-navy-950 border border-navy-800 p-3 rounded">
                        <h5 className="uppercase text-[10px] font-bold tracking-widest text-slate-500 mb-2">Primary Source (A)</h5>
                        <p className="text-md text-slate-200 font-mono text-sm break-all">{flag.src_a_description}</p>
                    </div>
                    <div className="bg-navy-950 border border-navy-800 p-3 rounded">
                        <h5 className="uppercase text-[10px] font-bold tracking-widest text-slate-500 mb-2">Secondary Source (B)</h5>
                        <p className="text-md text-slate-200 font-mono text-sm break-all">{flag.src_b_description}</p>
                    </div>
                </div>

                {flag.divergence_value && flag.level !== 'PASS' && (
                    <div className="mt-4 flex items-center gap-2">
                        <div className="text-xs uppercase font-bold text-slate-500 tracking-wider">Registered Divergence:</div>
                        <div className={`font-mono text-sm font-bold ${textColor} bg-navy-950 px-2 py-0.5 rounded border border-navy-800`}>
                            {flag.divergence_value}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
