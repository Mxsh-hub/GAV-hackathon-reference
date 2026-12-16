import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2DFD7] bg-[#FFFFFF] hover:bg-[#EFECE6] px-2.5 py-1.5 text-xs font-medium text-[#17191C] whitespace-nowrap cursor-pointer transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#1E3A5F]" />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#FFFFFF] border border-[#E2DFD7] p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-[#17191C]">
                  Install SakhiFlow on iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close iOS install instructions"
                  className="p-1 rounded-md text-[#5C6066] hover:bg-[#EFECE6] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[#5C6066] space-y-2 list-decimal pl-4">
                <li>
                  Tap the <strong className="text-[#17191C]">Share</strong> button in Safari’s
                  toolbar.
                </li>
                <li>
                  Scroll down and select{' '}
                  <strong className="text-[#17191C]">Add to Home Screen</strong>.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
