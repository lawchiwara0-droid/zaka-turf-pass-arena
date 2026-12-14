import React, { useMemo, useState } from 'react';
import { Check, Edit3, GraduationCap, School, Search, X } from 'lucide-react';
import { ZAKA_PRIMARY_SCHOOLS, ZAKA_SECONDARY_AND_WARD_CREWS } from '../data/schools';
import { SchoolTier } from '../types/game';
import { soundEngine } from '../utils/soundEngine';

interface ZakaSchoolSelectorProps {
  schoolTier: SchoolTier;
  crewName: string;
  onChangeTier: (tier: SchoolTier) => void;
  onSelectSchool: (name: string) => void;
}

export const ZakaSchoolSelector: React.FC<ZakaSchoolSelectorProps> = ({
  schoolTier,
  crewName,
  onChangeTier,
  onSelectSchool,
}) => {
  const [query, setQuery] = useState('');
  const [customMode, setCustomMode] = useState(false);
  const [customInput, setCustomInput] = useState('');

  const directory =
    schoolTier === 'primary' ? ZAKA_PRIMARY_SCHOOLS : ZAKA_SECONDARY_AND_WARD_CREWS;

  const filteredSchools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directory;
    return directory.filter((name) => name.toLowerCase().includes(q));
  }, [directory, query]);

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customInput.trim();
    if (!cleaned) return;
    soundEngine.playClick();
    onSelectSchool(cleaned);
    setCustomMode(false);
    setCustomInput('');
  };

  return (
    <div className="space-y-2.5">
      {/* Two-Tier Toggle: Primary Schools vs Secondary / Ward Crews */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-300">
          Zaka School / Ward Directory
        </span>
        <span className="truncate max-w-[175px] text-[11px] font-bold text-amber-300" title={crewName}>
          {crewName}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#131823] p-1 border border-white/10">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeTier('primary');
            setCustomMode(false);
          }}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition whitespace-nowrap ${
            schoolTier === 'primary'
              ? 'bg-sky-500 text-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <School className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Primary ({ZAKA_PRIMARY_SCHOOLS.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onChangeTier('secondary');
            setCustomMode(false);
          }}
          className={`inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-md px-2 py-1 text-xs font-bold transition whitespace-nowrap ${
            schoolTier === 'secondary'
              ? 'bg-amber-500 text-black'
              : 'text-slate-300 hover:text-white'
          }`}
        >
          <GraduationCap className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Secondary / Ward</span>
        </button>
      </div>

      {/* Instant Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            schoolTier === 'primary'
              ? 'Search Zaka primary schools (e.g. Bota, Jerera)...'
              : 'Search Zaka secondary schools or ward crews...'
          }
          className="w-full rounded-lg border border-white/15 bg-[#131823] pl-8 pr-8 py-1.5 text-xs text-[#F4F1EA] placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear school search"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Filtered School Directory List */}
      <div className="max-h-36 overflow-y-auto rounded-lg border border-white/10 bg-[#101520] p-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          {filteredSchools.map((school) => {
            const isSelected = crewName === school;
            return (
              <button
                key={school}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onSelectSchool(school);
                  setCustomMode(false);
                }}
                title={school}
                className={`flex min-h-[34px] items-center justify-between gap-1 rounded-md border px-2 py-1 text-left text-[11px] font-medium transition ${
                  isSelected
                    ? schoolTier === 'primary'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200 font-bold'
                      : 'border-amber-400 bg-amber-500/20 text-amber-200 font-bold'
                    : 'border-white/5 bg-[#171E2E]/70 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                <span className="truncate">{school}</span>
                {isSelected && <Check className="h-3 w-3 shrink-0" aria-hidden="true" />}
              </button>
            );
          })}

          {/* Other School (Type Name) Button */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setCustomMode((v) => !v);
            }}
            className={`col-span-2 flex min-h-[36px] items-center justify-center gap-1.5 rounded-md border border-dashed px-2.5 py-1 text-[11px] font-bold transition ${
              customMode
                ? 'border-emerald-400 bg-emerald-500/15 text-emerald-300'
                : 'border-amber-400/45 bg-[#131823] text-amber-300 hover:bg-amber-500/10'
            }`}
          >
            <Edit3 className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>
              {schoolTier === 'primary'
                ? 'Other Primary School (Type Name)'
                : 'Other Secondary / Ward Crew (Type Name)'}
            </span>
          </button>
        </div>

        {filteredSchools.length === 0 && (
          <p className="py-2 text-center text-[11px] text-slate-400">
            No matching Zaka schools found — tap above to type your school name.
          </p>
        )}
      </div>

      {/* Custom School Input Form */}
      {customMode && (
        <form onSubmit={handleApplyCustom} className="flex items-center gap-1.5">
          <input
            type="text"
            value={customInput}
            maxLength={32}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder={
              schoolTier === 'primary' ? 'Type your Primary School...' : 'Type School or Ward Name...'
            }
            autoFocus
            className="flex-1 rounded-lg border border-emerald-400/50 bg-[#131823] px-2.5 py-1.5 text-xs text-[#F4F1EA] focus:border-emerald-400 focus:outline-none"
          />
          <button
            type="submit"
            className="min-h-[34px] rounded-lg bg-emerald-500 px-3 py-1 text-xs font-bold text-black hover:bg-emerald-400 whitespace-nowrap"
          >
            Use Name
          </button>
        </form>
      )}
    </div>
  );
};
