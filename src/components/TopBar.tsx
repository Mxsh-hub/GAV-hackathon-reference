import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useSutra } from '../context/SutraContext';
import { PageRoute } from '../types/sutra';

import { PWAInstallButton } from './pwa/PWAInstallButton';

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'home', label: 'Overview' },
  { id: 'pwa', label: 'Leader PWA' },
  { id: 'sandboxes', label: 'WhatsApp Sandboxes' },
  { id: 'orchestration', label: 'Agent Orchestration' },
  { id: 'storefront', label: 'ONDC Seller Bridge' },
];

export const TopBar: React.FC = () => {
  const { page, setPage } = useSutra();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (target: PageRoute) => {
    setPage(target);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F7F6F2]/95 backdrop-blur-sm border-b border-[#E2DFD7]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-bold tracking-tight text-[#17191C] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F]"
        >
          SakhiFlow
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A5F] ${
                  active ? 'text-[#1E3A5F]' : 'text-[#5C6066] hover:text-[#17191C]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[17px] h-[2px] bg-[#1E3A5F]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary CTA + PWA Install + Mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          {page === 'home' && (
            <button
              type="button"
              onClick={() => handleNav('pwa')}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Launch Leader PWA
            </button>
          )}
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#17191C] hover:bg-[#EFECE6] cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E2DFD7] bg-[#FFFFFF] px-4 py-2 flex flex-col gap-1"
        >
          {NAV_ITEMS.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active ? 'bg-[#EFECE6] text-[#1E3A5F]' : 'text-[#5C6066]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
};
