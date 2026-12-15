import React from 'react';
import { Car, Check, Coins, Lock, ShieldCheck, Sun, Tv, Wrench, Zap } from 'lucide-react';
import { GARAGE_FLEET, getVehicleSpec } from '../data/fleet';
import { ParentVaultState, RigUpgrades, VehicleId } from '../types/game';
import { getFleetVehicleSprite, usePhotorealFleet, usePhotorealSprites } from '../utils/photorealAssets';
import { soundEngine } from '../utils/soundEngine';

export type UpgradeKey = keyof RigUpgrades;

export const RIG_UPGRADE_SPECS: {
  key: UpgradeKey;
  title: string;
  effect: string;
  costs: [number, number]; // cost for Lv 2, cost for Lv 3
}[] = [
  {
    key: 'engineLevel',
    title: 'Turbo Diesel Engine',
    effect: '+4.5 m/s top speed & faster Nitro recharge + hood scoop',
    costs: [150, 280],
  },
  {
    key: 'suspensionLevel',
    title: 'Kalahari Suspension',
    effect: 'Snappier 3-lane handling, longer trap shield & roof spotlights',
    costs: [140, 260],
  },
  {
    key: 'solarBoosterLevel',
    title: 'Solar Roof Booster',
    effect: '+$10 Gold Coins & +8 REP per pickup + 15% Tollgate bounty',
    costs: [160, 300],
  },
];

export const TV_REWARD_TIERS = [
  { id: 'tv-10', minutes: 10, coinCost: 100, label: '10 Mins Educational YouTube' },
  { id: 'tv-25', minutes: 25, coinCost: 220, label: '25 Mins Family TV / Sports' },
  { id: 'tv-45', minutes: 45, coinCost: 380, label: '45 Mins Weekend Movie' },
];

interface SaveOrSpendHubProps {
  bankroll: number;
  investedCoins: number;
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  rigUpgrades: RigUpgrades;
  parentVault: ParentVaultState;
  unlockedStage: number;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onUnlockVehicle: (vehicleId: VehicleId, cost: number, title: string) => void;
  onOpenGarageModal: () => void;
  onBuyUpgrade: (key: UpgradeKey, cost: number, title: string) => void;
  onOpenParentVault: (preselectedTierId?: string) => void;
}

export const SaveOrSpendHub: React.FC<SaveOrSpendHubProps> = ({
  bankroll,
  investedCoins,
  selectedVehicle,
  unlockedVehicles,
  rigUpgrades,
  parentVault,
  unlockedStage,
  onSelectVehicle,
  onUnlockVehicle,
  onOpenGarageModal,
  onBuyUpgrade,
  onOpenParentVault,
}) => {
  const photoreal = usePhotorealSprites();
  const fleetSprites = usePhotorealFleet();
  const activeVehicleSpec = getVehicleSpec(selectedVehicle);

  const renderUpgradeIcon = (key: UpgradeKey) => {
    if (key === 'engineLevel') return <Zap className="h-4 w-4 text-amber-400 shrink-0" aria-hidden="true" />;
    if (key === 'suspensionLevel') return <Wrench className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />;
    return <Sun className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />;
  };

  return (
    <section aria-labelledby="economy-heading" className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="economy-heading"
            className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA] sm:text-3xl"
          >
            Save or Spend · Rig Upgrades &amp; Parent Reward Vault
          </h2>
          <p className="text-sm text-slate-400">
            Invest Gold Coins into your double-cab pickup to conquer higher Zaka wards, or redeem
            parent-approved TV/YouTube minutes inside the 4-digit PIN Vault.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-num">
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-bold">
            <Coins className="h-4 w-4" aria-hidden="true" />
            ${bankroll.toLocaleString()} Gold Coins
          </span>
          <span className="text-white/20" aria-hidden="true">
            ·
          </span>
          <span className="text-slate-300">
            Invested: <strong className="text-amber-300">${investedCoins.toLocaleString()}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Column 1: Bank & Invest into Pickup Rig */}
        <div className="lg:col-span-7 flex flex-col justify-between rounded-xl border border-white/10 bg-[#131823] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h3 className="font-display text-xl font-bold tracking-wide text-[#F4F1EA]">
                Bank &amp; Invest · Garage Fleet &amp; Pickup Workshop
              </h3>
              <p className="text-xs text-slate-400">
                Active Ride: <strong className="text-amber-300">{activeVehicleSpec.name}</strong> · Stage {unlockedStage}/8
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xs font-semibold text-amber-300">
                Lv {rigUpgrades.engineLevel + rigUpgrades.suspensionLevel + rigUpgrades.solarBoosterLevel}/9
              </span>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenGarageModal();
                }}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap"
              >
                <Car className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Full Garage ({unlockedVehicles.length}/5)</span>
              </button>
            </div>
          </div>

          {/* 5-Vehicle Fleet Strip */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {GARAGE_FLEET.map((v) => {
              const unlocked = unlockedVehicles.includes(v.id);
              const isSelected = selectedVehicle === v.id;
              const canAfford = bankroll >= v.unlockCost;
              const sprite = getFleetVehicleSprite(fleetSprites, v.id);

              return (
                <button
                  key={v.id}
                  type="button"
                  disabled={!unlocked && !canAfford}
                  onClick={() => {
                    if (unlocked) {
                      soundEngine.playClick();
                      onSelectVehicle(v.id);
                    } else if (canAfford) {
                      soundEngine.playCashPickup();
                      onUnlockVehicle(v.id, v.unlockCost, v.name);
                    }
                  }}
                  className={`flex flex-col items-center justify-between rounded-lg border p-2 text-center transition ${
                    isSelected
                      ? 'border-amber-400 bg-amber-500/18'
                      : unlocked
                      ? 'border-white/15 bg-[#0B0E14] hover:border-white/35'
                      : canAfford
                      ? 'border-emerald-400/50 bg-[#0B0E14] hover:border-emerald-400'
                      : 'border-white/5 bg-[#0B0E14]/60 opacity-65 cursor-not-allowed'
                  }`}
                >
                  <div className="flex flex-col items-center justify-end h-12 w-full">
                    {sprite ? (
                      <>
                        <img
                          src={sprite.dataUrl}
                          alt={v.name}
                          className="relative z-10 max-h-10 w-auto object-contain"
                        />
                        <span className="h-1 w-12 rounded-[50%] bg-black/80 blur-[2px] -mt-1" />
                      </>
                    ) : (
                      <Car className="h-6 w-6 text-slate-500" aria-hidden="true" />
                    )}
                  </div>
                  <div className="mt-1.5 w-full">
                    <div className="truncate text-[10px] font-bold text-[#F4F1EA]">
                      {v.id === 'pickup'
                        ? '4x4 Pickup'
                        : v.id === 'sedan'
                        ? 'Mushikashika'
                        : v.id === 'kombi'
                        ? 'Zaka Kombi'
                        : v.id === 'suv'
                        ? 'Exec 4x4 SUV'
                        : 'Cargo Lorry'}
                    </div>
                    <div className="font-mono-num text-[10px] font-semibold mt-0.5">
                      {isSelected ? (
                        <span className="inline-flex items-center gap-0.5 text-amber-300">
                          <Check className="h-2.5 w-2.5" aria-hidden="true" />
                          Active
                        </span>
                      ) : unlocked ? (
                        <span className="text-emerald-400">Drive</span>
                      ) : (
                        <span className={canAfford ? 'text-amber-300' : 'text-slate-500'}>
                          Unlock ${v.unlockCost}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {photoreal && (
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-white/10 bg-gradient-to-b from-[#171e2b] via-[#121722] to-[#0a0d12] p-3">
              <div className="flex flex-col items-center justify-end">
                <div className="relative flex flex-col items-center pt-1 pb-1">
                  <img
                    src={photoreal.front34.dataUrl}
                    alt="Zaka 4x4 Double-Cab Front 3/4"
                    className="relative z-10 h-24 sm:h-28 w-auto object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.6)]"
                  />
                  <div className="h-2.5 w-36 rounded-[50%] bg-black/80 blur-[5px] -mt-2.5" />
                </div>
                <span className="mt-1 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Front 3/4 · Turbo Lv {rigUpgrades.engineLevel}
                </span>
              </div>
              <div className="flex flex-col items-center justify-end">
                <div className="relative flex flex-col items-center pt-1 pb-1">
                  <img
                    src={photoreal.rear34.dataUrl}
                    alt="Zaka 4x4 Double-Cab Rear 3/4"
                    className="relative z-10 h-24 sm:h-28 w-auto object-contain drop-shadow-[0_6px_8px_rgba(0,0,0,0.6)]"
                  />
                  <div className="h-2.5 w-36 rounded-[50%] bg-black/80 blur-[5px] -mt-2.5" />
                </div>
                <span className="mt-1 font-mono-num text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Rear 3/4 · Susp Lv {rigUpgrades.suspensionLevel}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {RIG_UPGRADE_SPECS.map((spec) => {
              const level = rigUpgrades[spec.key];
              const isMax = level >= 3;
              const nextCost = isMax ? 0 : spec.costs[level - 1];
              const canAfford = !isMax && bankroll >= nextCost;

              return (
                <div
                  key={spec.key}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0E14] p-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      {renderUpgradeIcon(spec.key)}
                      <span className="text-sm font-bold text-[#F4F1EA]">{spec.title}</span>
                      <span className="font-mono-num text-xs text-amber-300">
                        · Lv {level}/3
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{spec.effect}</p>
                  </div>

                  <button
                    type="button"
                    disabled={isMax || !canAfford}
                    onClick={() => {
                      soundEngine.playCashPickup();
                      onBuyUpgrade(spec.key, nextCost, `${spec.title} Lv ${level + 1}`);
                    }}
                    className={`min-h-[40px] shrink-0 rounded-lg px-4 py-2 font-mono-num text-xs font-bold transition whitespace-nowrap ${
                      isMax
                        ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 cursor-default'
                        : canAfford
                        ? 'bg-amber-500 text-black hover:bg-amber-400 active:scale-[0.98]'
                        : 'border border-white/10 bg-[#131823] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {isMax ? 'MAXED' : `Invest $${nextCost}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Column 2: 4-Digit PIN-Protected Parent Reward Vault */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-xl border border-amber-500/30 bg-[#131823] p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>4-Digit Parent PIN Protected</span>
              </div>
              <h3 className="mt-0.5 font-display text-xl font-bold tracking-wide text-[#F4F1EA]">
                Parent Screen-Time Vault
              </h3>
            </div>
            <div className="text-right font-mono-num">
              <div className="text-[11px] text-slate-400">Approved TV Balance</div>
              <div className="text-lg font-bold text-emerald-400">
                {parentVault.tvMinutesBanked} mins
              </div>
            </div>
          </div>

          <div className="space-y-2">
            {TV_REWARD_TIERS.map((tier) => {
              const affordable = bankroll >= tier.coinCost;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenParentVault(tier.id);
                  }}
                  className="flex w-full min-h-[46px] items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0B0E14] px-3.5 py-2.5 text-left transition hover:border-amber-400/60 hover:bg-[#171E2E]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Tv className="h-4 w-4 text-sky-400 shrink-0" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-semibold text-[#F4F1EA] truncate">
                      {tier.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono-num text-xs font-bold shrink-0 ${
                      affordable ? 'text-amber-300' : 'text-slate-500'
                    }`}
                  >
                    ${tier.coinCost}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenParentVault();
            }}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-xs sm:text-sm font-bold text-amber-300 transition hover:bg-amber-500/25 whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span>Open Parent Vault &amp; Screen Timer</span>
          </button>
        </div>
      </div>
    </section>
  );
};
