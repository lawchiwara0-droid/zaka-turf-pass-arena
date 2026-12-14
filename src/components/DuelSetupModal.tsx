import React, { useState } from 'react';
import { Swords, X } from 'lucide-react';
import { CHARACTER_TRACKS, getTrackAvatar } from '../data/territories';
import { AvatarGender, Territory, TrackId } from '../types/game';

export interface DuelSetupConfig {
  p1Name: string;
  p1Track: TrackId;
  p2Name: string;
  p2Track: TrackId;
}

interface DuelSetupModalProps {
  isOpen: boolean;
  territory: Territory;
  defaultTrack: TrackId;
  primaryGender: AvatarGender;
  defaultCrew: string;
  onClose: () => void;
  onStartDuel: (config: DuelSetupConfig) => void;
}

const QUICK_MATCHUPS = [
  {
    label: 'Tadiwa vs Anesu (Grade 7)',
    p1Name: 'Tadiwa (Grade 7)',
    p1Track: 'primary' as TrackId,
    p2Name: 'Anesu (Grade 7)',
    p2Track: 'primary' as TrackId,
  },
  {
    label: 'Chipo vs Sir Ncube',
    p1Name: 'Chipo (O-Level)',
    p1Track: 'olevel' as TrackId,
    p2Name: 'Sir Ncube (Educator)',
    p2Track: 'educator' as TrackId,
  },
  {
    label: 'Rumbi vs Baba Farai',
    p1Name: 'Rumbi (Agri-Hustler)',
    p1Track: 'hustler' as TrackId,
    p2Name: 'Baba Farai (Elder)',
    p2Track: 'elder' as TrackId,
  },
  {
    label: 'Chipo vs Rumbi',
    p1Name: 'Chipo (Girls STEM)',
    p1Track: 'olevel' as TrackId,
    p2Name: 'Rumbi (Solar & Agri)',
    p2Track: 'hustler' as TrackId,
  },
];

export const DuelSetupModal: React.FC<DuelSetupModalProps> = ({
  isOpen,
  territory,
  defaultTrack,
  primaryGender,
  defaultCrew,
  onClose,
  onStartDuel,
}) => {
  const [p1Name, setP1Name] = useState(defaultCrew || getTrackAvatar(defaultTrack, primaryGender).name);
  const [p1Track, setP1Track] = useState<TrackId>(defaultTrack);
  const [p2Name, setP2Name] = useState('Sir Ncube');
  const [p2Track, setP2Track] = useState<TrackId>('educator');

  if (!isOpen) return null;

  const applyPreset = (preset: (typeof QUICK_MATCHUPS)[number]) => {
    setP1Name(preset.p1Name);
    setP1Track(preset.p1Track);
    setP2Name(preset.p2Name);
    setP2Track(preset.p2Track);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartDuel({
      p1Name: p1Name.trim() || getTrackAvatar(p1Track, primaryGender).name,
      p1Track,
      p2Name: p2Name.trim() || getTrackAvatar(p2Track, primaryGender).name,
      p2Track,
    });
  };

  const p1Avatar = getTrackAvatar(p1Track, primaryGender);
  const p2Avatar = getTrackAvatar(p2Track, primaryGender === 'female' ? 'male' : 'female');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="duel-setup-title"
    >
      <div className="w-full max-w-xl rounded-xl border border-white/15 bg-[#131823] p-5 sm:p-6 shadow-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h2
              id="duel-setup-title"
              className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA]"
            >
              2-Player Pass &amp; Play Turf Duel
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Battle for {territory.name} on one phone or lab PC · 5 questions each
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close duel setup"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Rivalry Presets */}
        <div className="mt-4">
          <span className="text-xs font-semibold text-slate-400">Quick Matchups</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {QUICK_MATCHUPS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => applyPreset(preset)}
                className="min-h-[36px] rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:border-amber-400 hover:bg-amber-500/10"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Player 1 */}
            <div className="rounded-lg border border-amber-500/30 bg-[#0B0E14] p-3.5 space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={p1Avatar.portrait}
                  alt={p1Avatar.name}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-lg object-cover object-top border border-amber-400/50"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    Player 1
                  </div>
                  <div className="text-xs text-slate-300">
                    {p1Avatar.name} · {p1Avatar.roleLabel}
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="text-xs text-slate-400">Name or School Crew</span>
                <input
                  type="text"
                  value={p1Name}
                  onChange={(e) => setP1Name(e.target.value)}
                  maxLength={24}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#131823] px-3 py-2 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-slate-400">Driver &amp; Question Track</span>
                <select
                  value={p1Track}
                  onChange={(e) => setP1Track(e.target.value as TrackId)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#131823] px-3 py-2 text-sm text-[#F4F1EA] focus:border-amber-400 focus:outline-none"
                >
                  {CHARACTER_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.avatar.name} — {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Player 2 */}
            <div className="rounded-lg border border-emerald-500/30 bg-[#0B0E14] p-3.5 space-y-3">
              <div className="flex items-center gap-2.5">
                <img
                  src={p2Avatar.portrait}
                  alt={p2Avatar.name}
                  referrerPolicy="no-referrer"
                  className="h-10 w-10 rounded-lg object-cover object-top border border-emerald-400/50"
                />
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                    Player 2
                  </div>
                  <div className="text-xs text-slate-300">
                    {p2Avatar.name} · {p2Avatar.roleLabel}
                  </div>
                </div>
              </div>

              <label className="block">
                <span className="text-xs text-slate-400">Name or School Crew</span>
                <input
                  type="text"
                  value={p2Name}
                  onChange={(e) => setP2Name(e.target.value)}
                  maxLength={24}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#131823] px-3 py-2 text-sm text-[#F4F1EA] focus:border-emerald-400 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs text-slate-400">Driver &amp; Question Track</span>
                <select
                  value={p2Track}
                  onChange={(e) => setP2Track(e.target.value as TrackId)}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#131823] px-3 py-2 text-sm text-[#F4F1EA] focus:border-emerald-400 focus:outline-none"
                >
                  {CHARACTER_TRACKS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.avatar.name} — {t.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400 active:scale-[0.99]"
          >
            <Swords className="h-4 w-4" aria-hidden="true" />
            Launch Pass &amp; Play Duel
          </button>
        </form>
      </div>
    </div>
  );
};
