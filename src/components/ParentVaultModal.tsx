import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Delete,
  KeyRound,
  Lock,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Tv,
  X,
} from 'lucide-react';
import { ParentVaultState } from '../types/game';
import { soundEngine } from '../utils/soundEngine';
import { hashParentPin } from '../utils/storage';
import { TV_REWARD_TIERS } from './SaveOrSpendHub';

interface ParentVaultModalProps {
  isOpen: boolean;
  bankroll: number;
  driverName: string;
  parentVault: ParentVaultState;
  preselectedTierId?: string;
  onClose: () => void;
  onRedeemTvMinutes: (minutes: number, coinCost: number, label: string) => void;
  onUpdateVaultTimer: (secondsLeft: number) => void;
  onChangeParentPin: (newPinHash: string) => void;
}

export const ParentVaultModal: React.FC<ParentVaultModalProps> = ({
  isOpen,
  bankroll,
  driverName,
  parentVault,
  preselectedTierId,
  onClose,
  onRedeemTvMinutes,
  onUpdateVaultTimer,
  onChangeParentPin,
}) => {
  const [pinEntry, setPinEntry] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [selectedTierId, setSelectedTierId] = useState<string>(
    preselectedTierId ?? TV_REWARD_TIERS[0].id
  );
  const [timerRunning, setTimerRunning] = useState(false);
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinNotice, setPinNotice] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPinEntry('');
      setUnlocked(false);
      setPinError(null);
      setPinNotice(null);
      if (preselectedTierId) setSelectedTierId(preselectedTierId);
    } else {
      setTimerRunning(false);
    }
  }, [isOpen, preselectedTierId]);

  // Live countdown timer while Parent Screen-Time session is active
  useEffect(() => {
    if (!timerRunning || parentVault.tvTimerSecondsLeft <= 0) {
      if (parentVault.tvTimerSecondsLeft <= 0 && timerRunning) {
        setTimerRunning(false);
      }
      return;
    }
    const id = window.setInterval(() => {
      const next = Math.max(0, parentVault.tvTimerSecondsLeft - 1);
      onUpdateVaultTimer(next);
      if (next === 0) {
        setTimerRunning(false);
        soundEngine.playMissionPassed();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, parentVault.tvTimerSecondsLeft, onUpdateVaultTimer]);

  // Keyboard digits for fast PIN entry on PCs/TVs
  useEffect(() => {
    if (!isOpen || unlocked) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        setPinEntry((p) => p.slice(0, -1));
        setPinError(null);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, unlocked, pinEntry, parentVault.pinHash]);

  if (!isOpen) return null;

  const verifyPin = (candidate: string) => {
    if (hashParentPin(candidate) === parentVault.pinHash) {
      soundEngine.playMissionPassed();
      setUnlocked(true);
      setPinError(null);
    } else {
      soundEngine.playWrongSiren();
      setPinError('Incorrect 4-digit Parent PIN. Try again.');
      setPinEntry('');
    }
  };

  const handleDigitPress = (digit: string) => {
    if (pinEntry.length >= 4) return;
    soundEngine.playClick();
    const next = pinEntry + digit;
    setPinEntry(next);
    setPinError(null);
    if (next.length === 4) {
      window.setTimeout(() => verifyPin(next), 120);
    }
  };

  const selectedTier =
    TV_REWARD_TIERS.find((t) => t.id === selectedTierId) ?? TV_REWARD_TIERS[0];

  const handleSaveNewPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(newPin)) {
      setPinNotice('Enter exactly 4 numeric digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setPinNotice('PIN confirmation does not match.');
      return;
    }
    onChangeParentPin(hashParentPin(newPin));
    setNewPin('');
    setConfirmPin('');
    setPinNotice('New 4-digit Parent PIN saved!');
    soundEngine.playCorrect(false);
  };

  const mins = Math.floor(parentVault.tvTimerSecondsLeft / 60);
  const secs = parentVault.tvTimerSecondsLeft % 60;
  const formattedTimer = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-vault-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-amber-400/40 bg-[#131823] p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-3.5">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              {unlocked ? (
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
              ) : (
                <Lock className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{unlocked ? 'Parent Verified · Vault Open' : '4-Digit Parent PIN Required'}</span>
            </div>
            <h2
              id="parent-vault-title"
              className="mt-0.5 font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#F4F1EA]"
            >
              Parent Screen-Time Reward Vault
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Parent Vault"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!unlocked ? (
          /* 4-DIGIT PIN KEYPAD GATE */
          <div className="space-y-4">
            <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-4 text-center space-y-3">
              <p className="text-xs text-slate-300">
                Enter the 4-digit Parent PIN to approve redeeming{' '}
                <strong className="text-emerald-400 font-mono-num">
                  ${bankroll.toLocaleString()}
                </strong>{' '}
                Gold Coins for TV/YouTube minutes.
              </p>

              <div className="flex justify-center gap-3 py-1" aria-label="PIN digits">
                {[0, 1, 2, 3].map((slot) => {
                  const filled = slot < pinEntry.length;
                  return (
                    <div
                      key={slot}
                      className={`flex h-12 w-12 items-center justify-center rounded-lg border font-mono-num text-xl font-bold transition ${
                        filled
                          ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                          : 'border-white/15 bg-[#131823] text-slate-600'
                      }`}
                    >
                      {filled ? '•' : ''}
                    </div>
                  );
                })}
              </div>

              {pinError && (
                <p role="alert" className="text-xs font-semibold text-red-400">
                  {pinError}
                </p>
              )}

              <p className="text-[11px] text-slate-400">
                Default Parent PIN is <span className="font-mono-num text-amber-300">0000</span>{' '}
                (you can change it once unlocked).
              </p>
            </div>

            {/* Touch & TV-Remote Friendly Keypad */}
            <div className="mx-auto grid max-w-xs grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handleDigitPress(d)}
                  className="min-h-[50px] rounded-lg border border-white/15 bg-[#0B0E14] font-mono-num text-lg font-bold text-[#F4F1EA] transition hover:border-amber-400/60 hover:bg-[#192030] active:scale-95"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setPinEntry('');
                  setPinError(null);
                }}
                className="min-h-[50px] rounded-lg border border-white/10 bg-[#0B0E14] text-xs font-semibold text-slate-400 hover:text-white"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => handleDigitPress('0')}
                className="min-h-[50px] rounded-lg border border-white/15 bg-[#0B0E14] font-mono-num text-lg font-bold text-[#F4F1EA] transition hover:border-amber-400/60 hover:bg-[#192030] active:scale-95"
              >
                0
              </button>
              <button
                type="button"
                aria-label="Backspace digit"
                onClick={() => setPinEntry((p) => p.slice(0, -1))}
                className="flex min-h-[50px] items-center justify-center rounded-lg border border-white/10 bg-[#0B0E14] text-slate-300 hover:text-white"
              >
                <Delete className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          /* UNLOCKED PARENT REWARD CONTROL ROOM */
          <div className="space-y-5">
            {/* Balance & Live TV Timer */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-white/10 bg-[#0B0E14] p-3.5">
                <div className="text-xs text-slate-400">Available Gold Coins</div>
                <div className="mt-0.5 font-mono-num text-2xl font-bold text-emerald-400">
                  ${bankroll.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Earned by {driverName} on highway &amp; ward runs
                </div>
              </div>

              <div className="rounded-lg border border-sky-400/35 bg-[#0B0E14] p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs text-sky-300">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    TV / YouTube Timer
                  </span>
                  <span className="font-mono-num text-xl font-bold text-white">
                    {formattedTimer}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={parentVault.tvTimerSecondsLeft <= 0}
                    onClick={() => setTimerRunning((r) => !r)}
                    className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-md bg-sky-500 px-3 text-xs font-bold text-black disabled:opacity-40"
                  >
                    {timerRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Start TV</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={parentVault.tvTimerSecondsLeft <= 0}
                    onClick={() => {
                      setTimerRunning(false);
                      onUpdateVaultTimer(0);
                    }}
                    aria-label="Reset TV timer"
                    className="inline-flex min-h-[36px] items-center justify-center rounded-md border border-white/15 px-2.5 text-xs text-slate-300 hover:text-white disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Redeem Gold Coins for Parent-Approved TV/YouTube Minutes */}
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-slate-300">
                Select Screen-Time Voucher to Approve
              </div>
              <div className="space-y-2">
                {TV_REWARD_TIERS.map((tier) => {
                  const selected = tier.id === selectedTierId;
                  const canAfford = bankroll >= tier.coinCost;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setSelectedTierId(tier.id)}
                      className={`flex w-full min-h-[46px] items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left transition ${
                        selected
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-white/10 bg-[#0B0E14] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Tv className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                        <span className="text-sm font-semibold text-[#F4F1EA]">{tier.label}</span>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          canAfford ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        ${tier.coinCost} Coins
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={bankroll < selectedTier.coinCost}
                onClick={() => {
                  soundEngine.playMissionPassed();
                  onRedeemTvMinutes(
                    selectedTier.minutes,
                    selectedTier.coinCost,
                    selectedTier.label
                  );
                }}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-black transition hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400"
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {bankroll >= selectedTier.coinCost
                    ? `Approve & Redeem ${selectedTier.minutes} Mins (-$${selectedTier.coinCost})`
                    : `Need $${selectedTier.coinCost - bankroll} more Gold Coins`}
                </span>
              </button>
            </div>

            {/* Update 4-Digit Parent PIN */}
            <form
              onSubmit={handleSaveNewPin}
              className="rounded-lg border border-white/10 bg-[#0B0E14] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Change 4-Digit Parent PIN</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="New 4-digit PIN"
                  className="rounded-lg border border-white/15 bg-[#131823] px-3 py-2 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Confirm PIN"
                  className="rounded-lg border border-white/15 bg-[#131823] px-3 py-2 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="min-h-[38px] rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  Save New PIN
                </button>
              </div>
              {pinNotice && <p className="text-xs text-emerald-300">{pinNotice}</p>}
            </form>

            {/* Vault & Investment History */}
            {parentVault.logs.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-400">Recent Vault Ledger</div>
                <div className="max-h-32 overflow-y-auto divide-y divide-white/10 rounded-lg border border-white/10 bg-[#0B0E14] px-3">
                  {parentVault.logs.slice(0, 8).map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-[#F4F1EA]">{entry.label}</span>
                        <span className="ml-2 text-slate-400">
                          · {entry.driverName} · {entry.timestamp}
                        </span>
                      </div>
                      <span className="font-mono-num font-bold text-amber-300 shrink-0">
                        -${entry.coinCost}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
