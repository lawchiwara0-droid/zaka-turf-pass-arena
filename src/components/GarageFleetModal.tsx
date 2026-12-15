import React from 'react';
import {
  Car,
  Check,
  Coins,
  Lock,
  Shield,
  Sparkles,
  UserCheck,
  X,
} from 'lucide-react';
import { GARAGE_FLEET } from '../data/fleet';
import { CHARACTER_TRACKS, PRIMARY_AVATARS } from '../data/territories';
import { AvatarGender, TrackId, VehicleId } from '../types/game';
import { getFleetVehicleSprite, usePhotorealFleet } from '../utils/photorealAssets';
import { soundEngine } from '../utils/soundEngine';

interface GarageFleetModalProps {
  isOpen: boolean;
  bankroll: number;
  selectedVehicle: VehicleId;
  unlockedVehicles: VehicleId[];
  selectedTrack: TrackId;
  primaryGender: AvatarGender;
  crewName: string;
  onSelectVehicle: (vehicleId: VehicleId) => void;
  onUnlockVehicle: (vehicleId: VehicleId, cost: number, title: string) => void;
  onSelectTrack: (track: TrackId) => void;
  onSelectPrimaryGender: (gender: AvatarGender) => void;
  onClose: () => void;
}

const RatingDots: React.FC<{ label: string; value: number; accentClass: string }> = ({
  label,
  value,
  accentClass,
}) => (
  <div className="flex items-center justify-between gap-2 text-[11px]">
    <span className="text-slate-400">{label}</span>
    <div className="flex items-center gap-1" aria-label={`${label}: ${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={`h-1.5 w-3.5 rounded-sm ${n <= value ? accentClass : 'bg-white/10'}`}
        />
      ))}
    </div>
  </div>
);

export const GarageFleetModal: React.FC<GarageFleetModalProps> = ({
  isOpen,
  bankroll,
  selectedVehicle,
  unlockedVehicles,
  selectedTrack,
  primaryGender,
  crewName,
  onSelectVehicle,
  onUnlockVehicle,
  onSelectTrack,
  onSelectPrimaryGender,
  onClose,
}) => {
  const fleetSprites = usePhotorealFleet();

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="garage-fleet-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-5 overflow-y-auto"
    >
      <div className="my-auto w-full max-w-5xl rounded-xl border border-white/15 bg-[#131823] text-[#F4F1EA] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0B0E14] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-400">
              <Car className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="garage-fleet-title"
                className="font-display text-2xl font-extrabold tracking-wide text-[#F4F1EA] leading-none"
              >
                Zaka Garage · Driver &amp; Vehicle Fleet
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                {crewName} · Preview, unlock with earned cash ($), and swap rides anytime
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-mono-num text-sm font-bold text-emerald-400">
              <Coins className="h-4 w-4" aria-hidden="true" />
              ${bankroll.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onClose();
              }}
              aria-label="Close Garage Modal"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#131823] text-slate-300 hover:border-white/40 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="max-h-[82vh] overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Quick Driver Track Selector */}
          <div className="rounded-xl border border-white/10 bg-[#0B0E14] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Active Driver &amp; Syllabus Track
              </span>
              {selectedTrack === 'primary' && (
                <div className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#131823] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectPrimaryGender('female');
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                      primaryGender === 'female'
                        ? 'bg-sky-500 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Tadiwa (Girl)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectPrimaryGender('male');
                    }}
                    className={`rounded px-2.5 py-1 text-[11px] font-bold transition ${
                      primaryGender === 'male'
                        ? 'bg-sky-500 text-black'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Anesu (Boy)
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {CHARACTER_TRACKS.map((trk) => {
                const isSelected = selectedTrack === trk.id;
                const avatar =
                  trk.id === 'primary' ? PRIMARY_AVATARS[primaryGender] : trk.avatar;
                return (
                  <button
                    key={trk.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onSelectTrack(trk.id);
                    }}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition ${
                      isSelected
                        ? 'border-amber-400 bg-amber-500/18 text-white'
                        : 'border-white/10 bg-[#131823] text-slate-300 hover:border-white/30'
                    }`}
                  >
                    <img
                      src={avatar.portrait}
                      alt={avatar.name}
                      referrerPolicy="no-referrer"
                      className="h-8 w-8 rounded object-cover object-top border border-white/20 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{avatar.name}</div>
                      <div className="truncate text-[10px] text-slate-400">
                        {trk.id === 'primary' ? 'Grade 7' : avatar.roleLabel}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5-Vehicle Fleet Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {GARAGE_FLEET.map((vehicle) => {
              const unlocked = unlockedVehicles.includes(vehicle.id);
              const isActive = selectedVehicle === vehicle.id;
              const canAfford = bankroll >= vehicle.unlockCost;
              const sprite = getFleetVehicleSprite(fleetSprites, vehicle.id);

              return (
                <div
                  key={vehicle.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                    isActive
                      ? 'border-amber-400 bg-[#182133] shadow-lg shadow-amber-500/15'
                      : unlocked
                      ? 'border-white/15 bg-[#0B0E14] hover:border-white/35'
                      : 'border-white/10 bg-[#0B0E14]/90'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                          {vehicle.badgeText}
                        </div>
                        <h3 className="mt-0.5 font-display text-xl font-bold tracking-wide text-[#F4F1EA] leading-tight">
                          {vehicle.name}
                        </h3>
                      </div>
                      {isActive ? (
                        <span className="inline-flex items-center gap-1 rounded bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-black shrink-0">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          ACTIVE
                        </span>
                      ) : unlocked ? (
                        <span className="text-[11px] font-semibold text-emerald-400 shrink-0">
                          Owned
                        </span>
                      ) : (
                        <span className="font-mono-num text-xs font-bold text-amber-300 shrink-0">
                          ${vehicle.unlockCost}
                        </span>
                      )}
                    </div>

                    {/* Photorealistic Rear-Chase Preview with Ground Contact Shadow */}
                    <div className="my-3 flex flex-col items-center justify-end rounded-lg border border-white/10 bg-gradient-to-b from-[#1a2232] via-[#131924] to-[#090c11] py-3 px-2 h-36">
                      {sprite ? (
                        <>
                          <img
                            src={sprite.dataUrl}
                            alt={vehicle.name}
                            className="relative z-10 max-h-24 w-auto object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.6)]"
                          />
                          <div className="h-2.5 w-32 rounded-[50%] bg-black/85 blur-[5px] -mt-2" />
                        </>
                      ) : (
                        <Car className="h-12 w-12 text-slate-600" aria-hidden="true" />
                      )}
                    </div>

                    <p className="text-xs leading-relaxed text-slate-300">{vehicle.perkSummary}</p>

                    <div className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5">
                      <RatingDots
                        label="Speed & Accel"
                        value={vehicle.ratings.speed}
                        accentClass="bg-amber-400"
                      />
                      <RatingDots
                        label="Lane Handling"
                        value={vehicle.ratings.handling}
                        accentClass="bg-sky-400"
                      />
                      <RatingDots
                        label="Cash / Payout $"
                        value={vehicle.ratings.cashBonus}
                        accentClass="bg-emerald-400"
                      />
                      <RatingDots
                        label="Shield / Grip"
                        value={vehicle.ratings.durability}
                        accentClass="bg-purple-400"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onClose();
                        }}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-amber-400/50 bg-amber-500/20 px-4 py-2 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/30"
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                        <span>Driving This Ride · Done</span>
                      </button>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onSelectVehicle(vehicle.id);
                        }}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold text-black transition hover:bg-emerald-400 active:scale-[0.98]"
                      >
                        <Car className="h-4 w-4" aria-hidden="true" />
                        <span>Select &amp; Drive</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          soundEngine.playCashPickup();
                          onUnlockVehicle(vehicle.id, vehicle.unlockCost, vehicle.name);
                        }}
                        className={`inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 font-mono-num text-xs font-extrabold transition ${
                          canAfford
                            ? 'bg-amber-500 text-black hover:bg-amber-400 active:scale-[0.98]'
                            : 'border border-white/10 bg-[#131823] text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? (
                          <Shield className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {canAfford
                            ? `Unlock & Drive ($${vehicle.unlockCost})`
                            : `Need $${vehicle.unlockCost - bankroll} more ($${vehicle.unlockCost})`}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
