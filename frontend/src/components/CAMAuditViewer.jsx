import React, { useState } from 'react';
import { FileText, ExternalLink, Info, Download } from 'lucide-react';

export default function CAMAuditViewer({ cxCitations, txtVal }) {
    const [activeCitation, setActiveCitation] = useState(null);

    const citations = cxCitations || {};
    const text = txtVal || "CAM Not Generated Yet. Please click Generate above.";

    const renderWithCitations = (content) => {
        if (!content) return null;

        // We expect the backend to have yielded citations like [1], [2] replacing footprints.
        // The prompt format requires: "Every factual claim must be followed by a source footnote in the format [N]."
        // The backend `cam_generator` map creates these on the backend.

        const parts = content.split(/(\[\d+\])/g);

        return parts.map((part, index) => {
            const match = part.match(/\[(\d+)\]/);
            if (match) {
                const citeId = match[1];
                const isHovered = activeCitation === citeId;

                return (
                    <span
                        key={index}
                        className={`inline-flex items-center justify-center w-5 h-5 mx-0.5 text-[10px] font-bold font-mono transition-colors duration-150 cursor-crosshair rounded-sm relative group
              ${isHovered ? 'bg-gold-500 text-navy-950 shadow-[0_0_10px_rgba(201,168,76,0.5)]' : 'text-gold-400 bg-gold-500/10 border border-gold-500/30'}
            `}
                        onMouseEnter={() => setActiveCitation(citeId)}
                        onMouseLeave={() => setActiveCitation(null)}
                    >
                        {citeId}

                        {isHovered && citations[citeId] && (
                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-64 p-3 bg-navy-800 text-slate-200 text-xs rounded border border-navy-600 shadow-2xl z-50 whitespace-normal text-left font-sans">
                                <div className="font-bold text-gold-400 mb-2 border-b border-navy-700 pb-1.5 flex items-center gap-1.5 uppercase tracking-wider text-[10px]">
                                    <FileText size={12} /> Source Extraction Map
                                </div>
                                <div className="leading-relaxed">
                                    <span className="text-white font-mono">{citations[citeId]}</span>
                                </div>
                                {/* Visual anchor arrow */}
                                <div className="absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-[6px] border-transparent border-t-navy-600"></div>
                            </div>
                        )}
                    </span>
                );
            }
            return <span key={index}>{part}</span>;
        });
    };

    return (
        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 mt-6">

            {/* CAM Render Area */}
            <div className="xl:col-span-3 bg-white text-[#111827] p-10 md:p-14 rounded shadow-2xl min-h-[800px] border border-navy-600">

                <div className="border-b-4 border-double border-[#111827] pb-6 mb-8 text-center relative">
                    <h2 className="text-3xl font-serif font-bold tracking-tight">CONFIDENTIAL CREDIT APPRAISAL MEMO</h2>
                    <p className="text-center font-mono text-slate-500 text-[10px] mt-2 uppercase tracking-widest">
                        Automated Assembly via Intelli-Credit Engine Engine
                    </p>
                </div>

                <div className="font-serif leading-loose text-[15px] prose max-w-none text-justify whitespace-pre-wrap docx-renderer">
                    {renderWithCitations(text)}
                </div>
            </div>

            {/* Audit Trail Sidebar */}
            <div className="hidden xl:block">
                <div className="bg-navy-900 border border-navy-800 rounded-lg p-6 sticky top-24 shadow-xl">
                    <h3 className="text-gold-400 font-serif font-bold mb-2 flex items-center gap-2 text-lg">
                        <Info size={20} /> Audit Trail
                    </h3>
                    <p className="text-slate-400 text-xs mb-6 leading-relaxed">
                        Every analytical claim in the CAM is deterministically mapped to extracted documentation. Hover over inline citations to trace facts.
                    </p>

                    <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                        {Object.keys(citations).length > 0 ? Object.entries(citations).map(([id, citeStr]) => (
                            <div
                                key={id}
                                className={`transition-all duration-200 p-3 rounded border text-xs leading-relaxed
                  ${activeCitation === id
                                        ? 'bg-navy-800 border-gold-500/50 shadow-[0_0_15px_rgba(201,168,76,0.1)] translate-x-1'
                                        : 'bg-navy-950 border-navy-800 hover:border-navy-700'
                                    }`}
                                onMouseEnter={() => setActiveCitation(id)}
                                onMouseLeave={() => setActiveCitation(null)}
                            >
                                <div className="font-bold text-slate-300 flex items-start gap-2.5">
                                    <span className={`flex-shrink-0 w-5 h-5 flex items-center justify-center rounded text-[10px] font-mono leading-none border
                    ${activeCitation === id ? 'bg-gold-500 text-navy-950 font-bold border-gold-400' : 'bg-gold-500/10 text-gold-500 border-gold-500/20'}`}>
                                        {id}
                                    </span>
                                    <span className={`${activeCitation === id ? 'text-white' : 'text-slate-400'} font-mono leading-relaxed mt-0.5`}>
                                        {citeStr}
                                    </span>
                                </div>
                            </div>
                        )) : (
                            <div className="text-center p-6 border border-dashed border-navy-700 rounded text-slate-500 text-xs">
                                No citations available yet.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile-only citation list for small screens */}
            <div className="xl:hidden bg-navy-900 p-6 rounded border border-navy-800 mt-8">
                <h3 className="text-gold-400 font-serif font-bold mb-4 flex items-center gap-2">Footnotes & Audit Map</h3>
                <div className="space-y-4">
                    {Object.entries(citations).map(([id, citeStr]) => (
                        <div key={id} className="text-slate-300 text-sm flex gap-3">
                            <span className="font-mono text-gold-400">[{id}]</span>
                            <span className="font-mono text-xs">{citeStr}</span>
                        </div>
                    ))}
                </div>
            </div>

        </div>
    );
}
