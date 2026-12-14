import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { PWAInstallState, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  pwaInstall?: PWAInstallState;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ pwaInstall }) => {
  const localInstall = usePWAInstall();
  const { isInstallable, isInstalled, isIOS, install } = pwaInstall ?? localInstall;
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-black transition hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Install Offline</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-white/15 bg-[#131823] p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold tracking-wide text-[#F4F1EA]">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ol className="mt-3 space-y-2 text-sm text-slate-300">
                <li>1. Tap the Share button in your Safari toolbar.</li>
                <li>2. Scroll down and choose Add to Home Screen.</li>
                <li>3. Open anytime with zero mobile data.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-lg bg-amber-500 py-2.5 text-sm font-semibold text-black hover:bg-amber-400"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
