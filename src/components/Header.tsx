import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { NavView } from '../types.ts';

interface HeaderProps {
  activeView: NavView;
  onNavigate: (view: NavView) => void;
  userEmail: string | null;
  userName: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: NavView; label: string }> = [
  { id: 'dashboard', label: 'ડેશબોર્ડ' },
  { id: 'syllabus', label: 'પ્રિલિમ્સ અભ્યાસક્રમ' },
  { id: 'mocks', label: 'મોક ટેસ્ટ' },
  { id: 'current-affairs', label: 'સાંપ્રત પ્રવાહો' },
  { id: 'knowledge-base', label: 'NCERT / GCERT' },
];

export function Header({
  activeView,
  onNavigate,
  userEmail,
  userName,
  onSignIn,
  onSignOut,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (view: NavView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          onClick={() => handleNav('dashboard')}
          className="text-lg font-bold tracking-tight text-blue-950 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          C.C.E.2.0 AI
        </button>

        {/* Zone 2: 5 concise single-line nav links (Prelims Only) */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600">
          {NAV_ITEMS.map((item) => {
            const isActive =
              activeView === item.id || (item.id === 'syllabus' && activeView === 'topic');
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  isActive
                    ? 'text-blue-900 border-blue-900 font-semibold'
                    : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {userEmail ? (
            <button
              onClick={onSignOut}
              title={`${userName || userEmail} — સાઇન આઉટ`}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-blue-950 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[180px] truncate"
            >
              {userName || 'વિદ્યાર્થી'} · બહાર
            </button>
          ) : (
            <button
              onClick={onSignIn}
              className="hidden sm:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-blue-900 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Google લોગિન
            </button>
          )}

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="મેનુ ખોલો"
            className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`block w-full text-left px-3 py-2.5 text-sm rounded-lg cursor-pointer ${
                activeView === item.id
                  ? 'bg-blue-50 text-blue-900 font-semibold'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            onClick={() => handleNav('planner')}
            className="block w-full text-left px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50 rounded-lg cursor-pointer"
          >
            સ્ટડી પ્લાનર
          </button>
          <div className="pt-2 border-t border-slate-100">
            {userEmail ? (
              <button
                onClick={() => {
                  onSignOut();
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 text-sm font-semibold text-blue-950 bg-slate-100 rounded-lg cursor-pointer"
              >
                સાઇન આઉટ ({userName || userEmail})
              </button>
            ) : (
              <button
                onClick={() => {
                  onSignIn();
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-900 rounded-lg cursor-pointer"
              >
                Google લોગિન
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
