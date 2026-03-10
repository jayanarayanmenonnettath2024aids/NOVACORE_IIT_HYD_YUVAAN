import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ShieldAlert, FileText, CheckCircle2 } from 'lucide-react';

export default function LandingPage() {
    return (
        <div className="relative min-h-[calc(100vh-64px)] overflow-hidden bg-navy-950">

            {/* Background Grid Pattern */}
            <div className="absolute inset-0 bg-grid-pattern opacity-40"></div>

            {/* Radial Gold Glow */}
            <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gold-500/10 rounded-full blur-[120px] pointer-events-none"></div>

            <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 text-center">

                {/* Badge */}
                <div className="animate-fade-up inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gold-500/10 border border-gold-500/30 text-gold-400 text-xs font-mono font-bold tracking-wider mb-8">
                    NATIONAL AIML HACKATHON · VIVRITI CAPITAL × IIT HYDERABAD
                </div>

                {/* Main H1 */}
                <h1 className="animate-fade-up delay-100 text-5xl md:text-7xl font-serif font-bold text-white tracking-tight mb-8">
                    AI-Powered Corporate <br />
                    <span className="text-gold-400 italic">Credit Intelligence</span>
                </h1>

                {/* Subheading */}
                <p className="animate-fade-up delay-200 max-w-2xl mx-auto text-lg text-slate-400 mb-12">
                    End-to-end automation of mid-market credit underwriting. Ingest multi-source financials, detect cross-document anomalies, run deep web due diligence, and generate comprehensive Credit Appraisal Memos instantly.
                </p>

                {/* CTA */}
                <div className="animate-fade-up delay-300 flex justify-center gap-4 mb-24">
                    <Link to="/cases" className="bg-gold-500 hover:bg-gold-400 text-navy-950 px-8 py-4 rounded font-bold text-lg shadow-[0_0_40px_rgba(201,168,76,0.3)] transition-all flex items-center gap-2 hover:scale-105">
                        Open Demo Case <ArrowRight size={20} />
                    </Link>
                    <a href="#features" className="bg-navy-800 hover:bg-navy-700 border border-navy-600 text-white px-8 py-4 rounded font-bold text-lg transition-colors">
                        View Architecture
                    </a>
                </div>

                {/* Features Grid */}
                <div id="features" className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="animate-fade-up delay-400 bg-navy-900 border border-navy-600 p-8 rounded text-left hover:bg-navy-800 hover:-translate-y-1 transition-all group">
                        <div className="w-12 h-12 rounded bg-status-critical/10 text-status-critical flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <ShieldAlert size={24} />
                        </div>
                        <h3 className="text-xl font-serif font-bold text-white mb-3">Contradiction Detector</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">Cross-validates 7 independent data vectors (e.g. GST-3B vs 2A, Bank Credits vs ITR) to automatically red-flag synthetic income and circular trading.</p>
                    </div>

                    <div className="animate-fade-up delay-500 bg-navy-900 border border-navy-600 p-8 rounded text-left hover:bg-navy-800 hover:-translate-y-1 transition-all group">
                        <div className="w-12 h-12 rounded bg-gold-400/10 text-gold-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <FileText size={24} />
                        </div>
                        <h3 className="text-xl font-serif font-bold text-white mb-3">Source-Cited Living CAM</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">Generates beautiful Word and PDF memorandums containing exact footnote trails linking every LLM sentence to original extraction points.</p>
                    </div>

                    <div className="animate-fade-up delay-[600ms] bg-navy-900 border border-navy-600 p-8 rounded text-left hover:bg-navy-800 hover:-translate-y-1 transition-all group">
                        <div className="w-12 h-12 rounded bg-status-info/10 text-status-info flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                            <CheckCircle2 size={24} />
                        </div>
                        <h3 className="text-xl font-serif font-bold text-white mb-3">Quantified Due Diligence</h3>
                        <p className="text-slate-400 text-sm leading-relaxed">Qualitative site visits immediately affect the 1000-point Five Cs scoring matrix, bypassing emotional human anchoring biases.</p>
                    </div>
                </div>

            </div>
        </div>
    )
}
