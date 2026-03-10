import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import CaseDetail from './pages/CaseDetail';
import { FileSearch } from 'lucide-react';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-navy-950 text-slate-200 font-sans selection:bg-gold-500/30">

        {/* Global Navigation Hub */}
        <nav className="border-b border-navy-600 bg-navy-900 sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between h-16">
              <div className="flex">
                <Link to="/" className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded bg-gold-500/10 border border-gold-400/30 flex items-center justify-center">
                    <span className="text-gold-400 font-serif font-bold italic tracking-tighter">IC</span>
                  </div>
                  <span className="font-serif font-bold text-lg tracking-wider text-white">INTELLI-CREDIT</span>
                </Link>
              </div>
              <div className="flex items-center gap-4">
                <Link to="/cases" className="text-slate-400 hover:text-white text-sm font-semibold transition-colors">
                  Dashboard
                </Link>
                <Link to="/cases" className="bg-gold-500 hover:bg-gold-400 text-navy-950 px-4 py-2 rounded font-bold text-sm shadow-lg shadow-gold-500/20 transition-all flex items-center gap-2">
                  <FileSearch size={16} /> Open Demo Case
                </Link>
              </div>
            </div>
          </div>
        </nav>

        {/* Global Router */}
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/cases" element={<Dashboard />} />
            <Route path="/cases/:id" element={<CaseDetail />} />
          </Routes>
        </main>

      </div>
    </Router>
  );
}

export default App;
