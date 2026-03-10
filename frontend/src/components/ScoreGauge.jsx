import React, { useEffect, useState } from 'react';

export default function ScoreGauge({ score, title = "Intelli-Score", decision = "" }) {
    // SVG Arc Math
    const radius = 90;
    const strokeWidth = 14;
    const cx = 120;
    const cy = 110;

    // Angle calculated from -180 to 0 degrees for a semi-circle
    // Convert 0-1000 score into a ratio 0-1
    const ratio = Math.max(0, Math.min(1000, score)) / 1000;

    // Circumference of semi-circle = pi * r
    const pi = Math.PI;
    const arcLength = pi * radius;

    // The needle angle from -180 to 0
    const needleAngle = -180 + (ratio * 180);

    const getDecisionColorClass = () => {
        switch (decision) {
            case "APPROVE": return "bg-status-pass/20 text-status-pass border-status-pass/30";
            case "CONDITIONAL APPROVE": return "bg-gold-500/20 text-gold-400 border-gold-500/30";
            case "REFER TO CREDIT COMMITTEE": return "bg-status-warning/20 text-status-warning border-status-warning/30";
            case "DECLINE": return "bg-status-critical/20 text-status-critical border-status-critical/30";
            default: return "bg-navy-800 text-slate-400 border-navy-700";
        }
    };

    return (
        <div className="flex flex-col items-center justify-center py-6 bg-navy-900 border border-navy-800 rounded shadow-inner">
            <h3 className="text-slate-400 font-bold tracking-widest uppercase text-[10px] mb-2">{title}</h3>

            <div className="relative w-[240px] h-[130px] overflow-hidden">
                <svg width="240" height="130" viewBox="0 0 240 130" className="drop-shadow-lg">
                    {/* Gradient Definition */}
                    <defs>
                        <linearGradient id="score-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="#EF4444" />   {/* Critical Red */}
                            <stop offset="40%" stopColor="#F59E0B" />  {/* Warning Amber */}
                            <stop offset="70%" stopColor="#C9A84C" />  {/* Golden */}
                            <stop offset="100%" stopColor="#10B981" /> {/* Pass Green */}
                        </linearGradient>
                        <filter id="glow">
                            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                            <feMerge>
                                <feMergeNode in="coloredBlur" />
                                <feMergeNode in="SourceGraphic" />
                            </feMerge>
                        </filter>
                    </defs>

                    {/* Background Track Arc */}
                    <path
                        d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                        fill="none"
                        stroke="#0C1426"
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                    />

                    {/* Foreground Colored Arc */}
                    <path
                        d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                        fill="none"
                        stroke="url(#score-gradient)"
                        strokeWidth={strokeWidth}
                        strokeLinecap="round"
                        strokeDasharray={arcLength}
                        strokeDashoffset={arcLength - (arcLength * ratio)}
                        className="transition-all duration-1000 ease-out"
                    />

                    {/* Needle Center Pin */}
                    <circle cx={cx} cy={cy - 2} r="6" fill="#162035" stroke="#C9A84C" strokeWidth="2" />

                    {/* Animated Needle */}
                    <g style={{ transform: `rotate(${needleAngle}deg)`, transformOrigin: `${cx}px ${cy}px`, transition: 'transform 1s cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
                        <polygon points={`${cx - 3},${cy} ${cx + 3},${cy} ${cx},${cy - radius + 15}`} fill="#C9A84C" filter="url(#glow)" />
                    </g>
                </svg>

                {/* Numeric Display Overlay */}
                <div className="absolute bottom-0 left-0 right-0 text-center">
                    <div className="text-4xl font-serif font-bold text-white drop-shadow-md">
                        {score !== undefined ? score : "---"}
                    </div>
                    <div className="text-slate-500 text-[10px] font-mono mt-[-4px]">/ 1000</div>
                </div>
            </div>

            {decision && (
                <div className={`mt-4 px-3 py-1 rounded border text-[11px] font-bold tracking-wider uppercase ${getDecisionColorClass()}`}>
                    {decision}
                </div>
            )}
        </div>
    );
}
