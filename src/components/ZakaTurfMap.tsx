import React from 'react';
import { Check, MapPin, ShieldAlert } from 'lucide-react';
import { ZAKA_TERRITORIES } from '../data/territories';
import { Territory } from '../types/game';

interface ZakaTurfMapProps {
  selectedTerritoryId: string;
  ownedTerritories: Record<string, string>;
  onSelectTerritory: (territory: Territory) => void;
}

export const ZakaTurfMap: React.FC<ZakaTurfMapProps> = ({
  selectedTerritoryId,
  ownedTerritories,
  onSelectTerritory,
}) => {
  const ownedCount = Object.keys(ownedTerritories).length;
  const selectedTerritory =
    ZAKA_TERRITORIES.find((t) => t.id === selectedTerritoryId) ?? ZAKA_TERRITORIES[0];

  return (
    <section
      aria-labelledby="turf-map-heading"
      className="rounded-xl border border-white/10 bg-[#131823] p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-white/10">
        <div>
          <h2
            id="turf-map-heading"
            className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA] sm:text-3xl"
          >
            Zaka District Turf Map
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select a territory to launch a 7-question solo takeover or a 2-player pass-and-play duel.
          </p>
        </div>
        <div className="font-mono-num text-sm font-semibold text-emerald-400 whitespace-nowrap">
          {ownedCount} / {ZAKA_TERRITORIES.length} Turfs Owned
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Interactive Tactical GTA District Map */}
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0D131D]">
            {/* Topographic Zaka SVG Canvas */}
            <svg
              viewBox="0 0 400 300"
              className="h-full w-full"
              role="img"
              aria-label="Interactive tactical map of Zaka District territories"
            >
              <defs>
                <pattern id="zakaGrid" width="25" height="25" patternUnits="userSpaceOnUse">
                  <path
                    d="M 25 0 L 0 0 0 25"
                    fill="none"
                    stroke="rgba(255,255,255,0.04)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="400" height="300" fill="url(#zakaGrid)" />

              {/* Granite Kopje Contours */}
              <ellipse cx="185" cy="60" rx="52" ry="26" fill="rgba(245,158,11,0.06)" stroke="rgba(245,158,11,0.16)" strokeDasharray="4 3" />
              <ellipse cx="292" cy="78" rx="45" ry="24" fill="rgba(245,158,11,0.06)" stroke="rgba(245,158,11,0.16)" strokeDasharray="4 3" />
              <ellipse cx="90" cy="195" rx="46" ry="28" fill="rgba(245,158,11,0.05)" stroke="rgba(245,158,11,0.12)" strokeDasharray="4 3" />

              {/* Chivaka / Runde Tributary River */}
              <path
                d="M 10 120 Q 110 155, 195 142 T 390 215"
                fill="none"
                stroke="rgba(56,189,248,0.28)"
                strokeWidth="5"
                strokeLinecap="round"
              />

              {/* District Roads connecting the 8 Zaka nodes */}
              <path
                d="M 100 96 L 192 138 L 292 78 M 192 138 L 88 192 L 152 249 M 192 138 L 272 174 L 320 234 M 184 60 L 192 138 M 272 174 L 152 249"
                fill="none"
                stroke="rgba(244,241,234,0.22)"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <path
                d="M 100 96 L 192 138 L 292 78 M 192 138 L 88 192 L 152 249 M 192 138 L 272 174 L 320 234"
                fill="none"
                stroke="rgba(245,158,11,0.35)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />

              {/* Compass Rose */}
              <text x="20" y="28" fill="rgba(244,241,234,0.45)" fontSize="10" fontWeight="700" fontFamily="monospace">
                ZAKA NORTH ↑
              </text>
              <text x="20" y="284" fill="rgba(244,241,234,0.35)" fontSize="9" fontFamily="monospace">
                MASVINGO · CHIREDZI CORRIDOR
              </text>
            </svg>

            {/* Interactive Territory Nodes */}
            {ZAKA_TERRITORIES.map((territory) => {
              const isSelected = territory.id === selectedTerritoryId;
              const ownerCrew = ownedTerritories[territory.id];
              const isOwned = Boolean(ownerCrew);

              return (
                <button
                  key={territory.id}
                  type="button"
                  onClick={() => onSelectTerritory(territory)}
                  style={{
                    left: `${territory.mapX}%`,
                    top: `${territory.mapY}%`,
                  }}
                  aria-label={`${territory.name}${isOwned ? `, Owned by ${ownerCrew}` : ''}`}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center focus-visible:outline-2 focus-visible:outline-amber-400`}
                >
                  <span
                    className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full border-2 transition-transform duration-150 ${
                      isSelected
                        ? 'scale-115 border-amber-300 bg-amber-500 text-black shadow-lg shadow-amber-500/30'
                        : isOwned
                        ? 'border-emerald-300 bg-emerald-500/90 text-black hover:scale-105'
                        : 'border-white/40 bg-[#1B2333] text-slate-200 hover:scale-105 hover:border-amber-400'
                    }`}
                  >
                    {isOwned ? (
                      <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />
                    ) : (
                      <MapPin className="h-4 w-4" aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={`mt-1 rounded bg-[#0B0E14]/90 px-1.5 py-0.5 text-[10px] font-semibold tracking-tight whitespace-nowrap border ${
                      isSelected
                        ? 'border-amber-400/60 text-amber-300'
                        : isOwned
                        ? 'border-emerald-500/40 text-emerald-300'
                        : 'border-white/10 text-slate-300'
                    }`}
                  >
                    {territory.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Territory Briefing Strip */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#0E131D] px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{selectedTerritory.zoneLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedTerritory.difficulty} Tier</span>
                {ownedTerritories[selectedTerritory.id] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-400">
                      OWNED ✓ ({ownedTerritories[selectedTerritory.id]})
                    </span>
                  </>
                )}
              </div>
              <p className="mt-0.5 text-sm font-semibold text-[#F4F1EA]">
                {selectedTerritory.name}
              </p>
              <p className="text-xs text-slate-400">{selectedTerritory.description}</p>
            </div>
            <div className="text-right font-mono-num shrink-0">
              <div className="text-sm font-bold text-emerald-400">
                +${selectedTerritory.bountyCash}
              </div>
              <div className="text-xs text-amber-300">+{selectedTerritory.bountyRep} REP</div>
            </div>
          </div>
        </div>

        {/* Right: 8-Territory Touch Grid for Fast Selection on Phones & Lab PCs */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-6">
          {ZAKA_TERRITORIES.map((territory) => {
            const isSelected = territory.id === selectedTerritoryId;
            const ownerCrew = ownedTerritories[territory.id];
            const isOwned = Boolean(ownerCrew);

            return (
              <button
                key={territory.id}
                type="button"
                onClick={() => onSelectTerritory(territory)}
                className={`min-h-[76px] w-full rounded-lg border p-3 text-left transition duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                  isSelected
                    ? 'border-amber-400 bg-amber-500/12'
                    : isOwned
                    ? 'border-emerald-500/35 bg-emerald-500/5 hover:border-emerald-400/60'
                    : 'border-white/10 bg-[#0E131D] hover:border-white/25 hover:bg-[#171E2E]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-semibold text-[#F4F1EA] leading-snug">
                    {territory.name}
                  </span>
                  <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0">
                    ${territory.bountyCash}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                  <span>{territory.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-amber-300/90">
                    +{territory.bountyRep} REP
                  </span>
                </div>

                <div className="mt-1.5 text-xs font-semibold">
                  {isOwned ? (
                    <span className="text-emerald-400">
                      OWNED ✓ · {ownerCrew}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <ShieldAlert className="h-3 w-3 text-amber-400" aria-hidden="true" />
                      Unclaimed Turf
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
