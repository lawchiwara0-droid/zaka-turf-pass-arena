import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Car,
  CheckCircle2,
  Clock,
  Dices,
  Download,
  Flag,
  Gamepad2,
  LayoutGrid,
  Lock,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  WifiOff,
  X,
} from 'lucide-react';
import { ArenaPlayView, DuelRunSummary, SoloRunSummary } from './components/ArenaPlayView';
import { DailyMissionsBoard } from './components/DailyMissionsBoard';
import { DuelSetupConfig, DuelSetupModal } from './components/DuelSetupModal';
import { GarageFleetModal } from './components/GarageFleetModal';
import { HighwayRunner3D, StageBreachOutcome } from './components/HighwayRunner3D';
import { MissionOutcomeView } from './components/MissionOutcomeView';
import { OfflineDownloadModal } from './components/OfflineDownloadModal';
import { ParentVaultModal } from './components/ParentVaultModal';
import { SaveOrSpendHub, UpgradeKey } from './components/SaveOrSpendHub';
import { SideHustleModal, SideHustleResolution } from './components/SideHustleModal';
import { TeacherQuestionDrawer } from './components/TeacherQuestionDrawer';
import { TitleSplashScreen } from './components/TitleSplashScreen';
import { TopHudBar } from './components/TopHudBar';
import { ZakaSchoolSelector } from './components/ZakaSchoolSelector';
import { ZakaTurfMap } from './components/ZakaTurfMap';
import {
  DAILY_SWEEP_BONUS_CASH,
  DAILY_SWEEP_BONUS_REP,
  DailyHustleMission,
  classifyQuestionCategory,
  generateDailyMissions,
  getLocalDateKey,
  getPreviousDateKey,
} from './data/dailyMissions';
import { HIGHWAY_STAGES, stageToTerritory } from './data/highwayStages';
import {
  ZAKA_PRIMARY_SCHOOLS,
  ZAKA_SECONDARY_AND_WARD_CREWS,
  isPrimarySchoolName,
} from './data/schools';
import {
  CHARACTER_TRACKS,
  HERO_BACKDROP_IMG,
  PRIMARY_AVATARS,
  ZAKA_TERRITORIES,
  getNextRankInfo,
  getRankTitle,
  getTrackAvatar,
} from './data/territories';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  ActiveMissionMeta,
  DuelPlayerState,
  GameScreen,
  PlayMode,
  PlayerProgress,
  Question,
  Territory,
  TrackId,
  VehicleId,
  ViewMode,
  ZimsecCategoryId,
} from './types/game';
import {
  OtaQuestionPack,
  checkForOtaUpdate,
  getCachedOtaQuestions,
  getInstalledOtaVersion,
  saveCachedOtaPack,
} from './utils/otaUpdater';
import { soundEngine } from './utils/soundEngine';
import {
  DEFAULT_PROGRESS,
  ensureCurrentDailyMissions,
  loadCustomQuestions,
  loadProgress,
  sampleQuestionsForTrack,
  saveCustomQuestions,
  saveProgress,
} from './utils/storage';

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(() => loadProgress());
  const [customQuestions, setCustomQuestions] = useState<Question[]>(() => loadCustomQuestions());
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<string>(ZAKA_TERRITORIES[0].id);
  const [selectedStageNum, setSelectedStageNum] = useState<number>(() =>
    Math.min(8, Math.max(1, loadProgress().unlockedStage))
  );
  const [viewMode, setViewMode] = useState<ViewMode>('highway');
  const [screen, setScreen] = useState<GameScreen>('home');
  const [playMode, setPlayMode] = useState<PlayMode>('solo');
  const [timedMode, setTimedMode] = useState<boolean>(true);

  const [teacherOpen, setTeacherOpen] = useState<boolean>(false);
  const [duelModalOpen, setDuelModalOpen] = useState<boolean>(false);
  const [garageOpen, setGarageOpen] = useState<boolean>(false);
  const [vaultOpen, setVaultOpen] = useState<boolean>(false);
  const [sideHustleModalOpen, setSideHustleModalOpen] = useState<boolean>(false);
  const [offlineModalOpen, setOfflineModalOpen] = useState<boolean>(false);
  const [vaultTierId, setVaultTierId] = useState<string | undefined>(undefined);
  const [confirmReset, setConfirmReset] = useState<boolean>(false);

  // Active Highway Run state
  const [highwayKey, setHighwayKey] = useState<number>(0);
  const [breachQuestions, setBreachQuestions] = useState<Question[]>([]);
  const [focusedMission, setFocusedMission] = useState<{
    categoryId: ZimsecCategoryId;
    label: string;
  } | null>(null);

  // Active Turf / Duel Match state
  const [matchKey, setMatchKey] = useState<number>(0);
  const [activeTerritory, setActiveTerritory] = useState<Territory>(ZAKA_TERRITORIES[0]);
  const [activeMissionMeta, setActiveMissionMeta] = useState<ActiveMissionMeta>({
    kind: 'turf',
    questionCount: 7,
    sourceView: 'menu',
  });
  const [soloQuestions, setSoloQuestions] = useState<Question[]>([]);
  const [duelQuestionsP1, setDuelQuestionsP1] = useState<Question[]>([]);
  const [duelQuestionsP2, setDuelQuestionsP2] = useState<Question[]>([]);
  const [duelConfig, setDuelConfig] = useState<DuelSetupConfig | null>(null);

  const [soloSummary, setSoloSummary] = useState<SoloRunSummary | null>(null);
  const [duelSummary, setDuelSummary] = useState<DuelRunSummary | null>(null);

  // Over-The-Air (OTA) Offline Question Pack state
  const [otaVersion, setOtaVersion] = useState<string>(() => getInstalledOtaVersion());
  const [otaQuestions, setOtaQuestions] = useState<Question[]>(() => getCachedOtaQuestions());
  const [availableOtaPack, setAvailableOtaPack] = useState<OtaQuestionPack | null>(null);
  const [otaChecking, setOtaChecking] = useState<boolean>(false);
  const [otaStatusNote, setOtaStatusNote] = useState<string | null>(null);

  const isOnline = useOnlineStatus();
  const pwaInstall = usePWAInstall();

  useEffect(() => {
    soundEngine.setMuted(progress.muted);
    saveProgress(progress);
  }, [progress]);

  useEffect(() => {
    saveCustomQuestions(customQuestions);
  }, [customQuestions]);

  const runOtaCheck = async (manual: boolean) => {
    if (otaChecking) return;
    setOtaChecking(true);
    if (manual) setOtaStatusNote(null);
    const result = await checkForOtaUpdate(otaVersion);
    setOtaChecking(false);

    if (result.status === 'update_available') {
      setAvailableOtaPack(result.pack);
      setOtaStatusNote(null);
    } else if (manual && result.status === 'up_to_date') {
      setOtaStatusNote(`Question Pack v${result.version} is up to date · 100% offline ready.`);
      window.setTimeout(() => setOtaStatusNote(null), 4000);
    } else if (manual && result.status === 'offline') {
      setOtaStatusNote(`Offline — using cached Question Pack v${otaVersion}.`);
      window.setTimeout(() => setOtaStatusNote(null), 4000);
    }
  };

  useEffect(() => {
    void runOtaCheck(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApplyOtaUpdate = () => {
    if (!availableOtaPack) return;
    soundEngine.playCashPickup();
    saveCachedOtaPack(availableOtaPack);
    const nextPackQuestions = [...availableOtaPack.primary, ...availableOtaPack.secondary];
    setOtaVersion(availableOtaPack.version);
    setOtaQuestions(nextPackQuestions);

    // Immediately refresh active queued questions if in Lobby or driving
    const isPrimaryActive =
      progress.selectedTrack === 'primary' ||
      progress.schoolTier === 'primary' ||
      isPrimarySchoolName(progress.crewName);
    const effectiveTrack = isPrimaryActive ? 'primary' : progress.selectedTrack;
    setBreachQuestions(
      sampleQuestionsForTrack(effectiveTrack, 4, customQuestions, selectedStage.territoryId, {
        schoolTier: isPrimaryActive ? 'primary' : progress.schoolTier,
        crewName: progress.crewName,
        otaQuestions: nextPackQuestions,
      })
    );

    const installedVersion = availableOtaPack.version;
    const totalCount = nextPackQuestions.length;
    setAvailableOtaPack(null);
    setOtaStatusNote(
      `Updated to Question Pack v${installedVersion} (${totalCount} questions saved offline)!`
    );
    window.setTimeout(() => setOtaStatusNote(null), 5000);
  };

  const selectedTerritory: Territory =
    ZAKA_TERRITORIES.find((t) => t.id === selectedTerritoryId) ?? ZAKA_TERRITORIES[0];

  const selectedStage =
    HIGHWAY_STAGES.find((s) => s.stageNumber === selectedStageNum) ?? HIGHWAY_STAGES[0];

  const selectedTrackObj =
    CHARACTER_TRACKS.find((t) => t.id === progress.selectedTrack) ?? CHARACTER_TRACKS[0];

  const selectedAvatar = getTrackAvatar(progress.selectedTrack, progress.primaryGender);
  const rankTitle = getRankTitle(progress.respect);
  const nextRank = getNextRankInfo(progress.respect);
  const ownedCount = Object.keys(progress.ownedTerritories).length;

  const handleToggleMute = () => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) soundEngine.playClick();
      return { ...prev, muted: nextMuted };
    });
  };

  // Launch 3D Highway Chase Stage
  const launchHighwayStage = (
    stageNum: number,
    focus: { categoryId: ZimsecCategoryId; label: string } | null = null
  ) => {
    const stg = HIGHWAY_STAGES.find((s) => s.stageNumber === stageNum) ?? HIGHWAY_STAGES[0];
    const isPrimaryActive =
      progress.selectedTrack === 'primary' ||
      progress.schoolTier === 'primary' ||
      isPrimarySchoolName(progress.crewName);
    const effectiveTrack = isPrimaryActive ? 'primary' : progress.selectedTrack;
    const qs = sampleQuestionsForTrack(
      effectiveTrack,
      4,
      customQuestions,
      stg.territoryId,
      {
        schoolTier: isPrimaryActive ? 'primary' : progress.schoolTier,
        crewName: progress.crewName,
        otaQuestions,
        preferredCategory: focus?.categoryId,
      }
    );
    setFocusedMission(focus);
    setSelectedStageNum(stg.stageNumber);
    setBreachQuestions(qs);
    setHighwayKey((k) => k + 1);
    setScreen('HIGHWAY_RUN');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleHighwayWantedIncrement = (reasonAutopsy: string) => {
    const nextStars = progress.wantedStars + 1;
    if (nextStars >= 5) {
      soundEngine.playBusted();
      setProgress((prev) => ({ ...prev, wantedStars: 0 }));
      setSoloSummary({
        mode: 'solo',
        territory: stageToTerritory(selectedStage),
        correct: 0,
        totalQuestions: 4,
        cashEarned: 0,
        repEarned: 0,
        bestStreak: 0,
        busted: true,
        lastTrapAutopsy: reasonAutopsy,
        missionMeta: {
          kind: 'turf',
          questionCount: 4,
          sourceView: 'highway',
        },
      });
      setScreen('BUSTED');
    } else {
      setProgress((prev) => ({ ...prev, wantedStars: nextStars }));
    }
  };

  const handleHighwaySideHustleDisaster = (
    cashPenalty: number,
    reasonAutopsy: string,
    finalizeBust: boolean
  ) => {
    if (finalizeBust) {
      soundEngine.playBusted();
      setProgress((prev) => ({ ...prev, wantedStars: 0 }));
      setSoloSummary({
        mode: 'solo',
        territory: stageToTerritory(selectedStage),
        correct: 0,
        totalQuestions: 4,
        cashEarned: 0,
        repEarned: 0,
        bestStreak: 0,
        busted: true,
        lastTrapAutopsy: reasonAutopsy,
        missionMeta: {
          kind: 'turf',
          questionCount: 4,
          sourceView: 'highway',
        },
      });
      setScreen('BUSTED');
      return;
    }
    setProgress((prev) => ({
      ...prev,
      bankroll: Math.max(0, prev.bankroll - cashPenalty),
      wantedStars: Math.min(5, prev.wantedStars + 2),
      totalAnswered: prev.totalAnswered + 1,
    }));
  };

  const handleSideHustleResolve = ({ passed, hustle }: SideHustleResolution) => {
    if (passed) {
      setProgress((prev) => ({
        ...prev,
        bankroll: prev.bankroll + hustle.rewardCash,
        respect: prev.respect + hustle.rewardRep,
        missionsCompleted: prev.missionsCompleted + 1,
        totalCorrect: prev.totalCorrect + 1,
        totalAnswered: prev.totalAnswered + 1,
      }));
      return;
    }

    const nextStars = progress.wantedStars + 2;
    if (nextStars >= 5) {
      soundEngine.playBusted();
      setProgress((prev) => ({
        ...prev,
        bankroll: Math.max(0, prev.bankroll - hustle.stakeCash),
        wantedStars: 0,
        totalAnswered: prev.totalAnswered + 1,
      }));
      setSideHustleModalOpen(false);
      setSoloSummary({
        mode: 'solo',
        territory: stageToTerritory(selectedStage),
        correct: 0,
        totalQuestions: 1,
        cashEarned: 0,
        repEarned: 0,
        bestStreak: 0,
        busted: true,
        lastTrapAutopsy: `${hustle.disasterStamp} — ${hustle.trapAutopsy}`,
        missionMeta: {
          kind: 'turf',
          questionCount: 1,
          sourceView: 'highway',
        },
      });
      setScreen('BUSTED');
    } else {
      setProgress((prev) => ({
        ...prev,
        bankroll: Math.max(0, prev.bankroll - hustle.stakeCash),
        wantedStars: nextStars,
        totalAnswered: prev.totalAnswered + 1,
      }));
    }
  };

  const handleHighwayStageComplete = (outcome: StageBreachOutcome) => {
    setProgress((prev) => {
      const nextOwned = { ...prev.ownedTerritories };
      if (outcome.passed) {
        nextOwned[outcome.stage.territoryId] = prev.crewName.trim() || 'Zaka Crew';
      }
      const nextCleared =
        outcome.passed && !prev.clearedStages.includes(outcome.stage.stageNumber)
          ? [...prev.clearedStages, outcome.stage.stageNumber]
          : prev.clearedStages;
      const nextGrade7Cleared =
        outcome.passed &&
        prev.selectedTrack === 'primary' &&
        !prev.grade7ClearedStages.includes(outcome.stage.stageNumber)
          ? [...prev.grade7ClearedStages, outcome.stage.stageNumber]
          : prev.grade7ClearedStages;

      return {
        ...prev,
        bankroll: prev.bankroll + outcome.quizCash,
        respect: prev.respect + outcome.quizRep,
        wantedStars: outcome.passed ? 0 : prev.wantedStars,
        ownedTerritories: nextOwned,
        unlockedStage: outcome.passed
          ? Math.min(8, Math.max(prev.unlockedStage, outcome.stage.stageNumber + 1))
          : prev.unlockedStage,
        clearedStages: nextCleared,
        grade7ClearedStages: nextGrade7Cleared,
        missionsCompleted: prev.missionsCompleted + 1,
        totalCorrect: prev.totalCorrect + outcome.correct,
        totalAnswered: prev.totalAnswered + outcome.totalQuestions,
        bestStreak: Math.max(prev.bestStreak, outcome.bestStreak),
      };
    });
  };

  // Launch Quick Turf Menu Solo Run
  const launchSoloRun = (
    territory: Territory,
    questionCount: number,
    meta: ActiveMissionMeta,
    focus: { categoryId: ZimsecCategoryId; label: string } | null = null
  ) => {
    const isPrimaryActive =
      progress.selectedTrack === 'primary' ||
      progress.schoolTier === 'primary' ||
      isPrimarySchoolName(progress.crewName);
    const effectiveTrack = isPrimaryActive ? 'primary' : progress.selectedTrack;
    const qs = sampleQuestionsForTrack(
      effectiveTrack,
      questionCount,
      customQuestions,
      territory.id,
      {
        schoolTier: isPrimaryActive ? 'primary' : progress.schoolTier,
        crewName: progress.crewName,
        otaQuestions,
        preferredCategory: focus?.categoryId,
      }
    );
    setFocusedMission(focus);
    setActiveTerritory(territory);
    setActiveMissionMeta(meta);
    setSoloQuestions(qs);
    setPlayMode('solo');
    setSoloSummary(null);
    setDuelSummary(null);
    setMatchKey((k) => k + 1);
    setScreen('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartSoloMission = () => {
    soundEngine.playClick();
    launchSoloRun(selectedTerritory, 7, {
      kind: 'turf',
      questionCount: 7,
      sourceView: 'menu',
    });
  };

  const handleStartDuel = (config: DuelSetupConfig) => {
    soundEngine.playClick();
    setDuelModalOpen(false);
    setDuelConfig(config);
    setActiveTerritory(selectedTerritory);
    setDuelQuestionsP1(
      sampleQuestionsForTrack(config.p1Track, 5, customQuestions, selectedTerritory.id, {
        crewName: config.p1Name,
        otaQuestions,
      })
    );
    setDuelQuestionsP2(
      sampleQuestionsForTrack(config.p2Track, 5, customQuestions, selectedTerritory.id, {
        crewName: config.p2Name,
        otaQuestions,
      })
    );
    setPlayMode('duel');
    setSoloSummary(null);
    setDuelSummary(null);
    setMatchKey((k) => k + 1);
    setScreen('PLAYING');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSoloComplete = (summary: SoloRunSummary) => {
    if (summary.busted) {
      setSoloSummary(summary);
      setProgress((prev) => ({
        ...prev,
        wantedStars: 0,
        totalCorrect: prev.totalCorrect + summary.correct,
        totalAnswered: prev.totalAnswered + summary.totalQuestions,
        bestStreak: Math.max(prev.bestStreak, summary.bestStreak),
      }));
      setScreen('BUSTED');
      return;
    }

    const passTarget = Math.ceil(summary.totalQuestions / 2);
    const passed = summary.correct >= passTarget;
    const alreadyOwned = Boolean(progress.ownedTerritories[summary.territory.id]);
    const bountyCash = passed && !alreadyOwned ? summary.territory.bountyCash : passed ? 75 : 0;
    const bountyRep = passed && !alreadyOwned ? summary.territory.bountyRep : passed ? 60 : 0;

    setProgress((prev) => {
      const nextOwned = { ...prev.ownedTerritories };
      if (passed) {
        nextOwned[summary.territory.id] = prev.crewName.trim() || 'Zaka Crew';
      }
      return {
        ...prev,
        bankroll: prev.bankroll + summary.cashEarned + bountyCash,
        respect: prev.respect + summary.repEarned + bountyRep,
        wantedStars: passed ? 0 : prev.wantedStars,
        ownedTerritories: nextOwned,
        missionsCompleted: prev.missionsCompleted + 1,
        totalCorrect: prev.totalCorrect + summary.correct,
        totalAnswered: prev.totalAnswered + summary.totalQuestions,
        bestStreak: Math.max(prev.bestStreak, summary.bestStreak),
      };
    });

    setSoloSummary({
      ...summary,
      cashEarned: summary.cashEarned + bountyCash,
      repEarned: summary.repEarned + bountyRep,
    });
    setScreen('MISSION_END');
  };

  const handleDuelComplete = (summary: DuelRunSummary) => {
    setDuelSummary(summary);
    const p1Score = summary.player1.correct * 100 + summary.player1.cash;
    const p2Score = summary.player2.correct * 100 + summary.player2.cash;
    const winner = p1Score >= p2Score ? summary.player1 : summary.player2;

    setProgress((prev) => ({
      ...prev,
      bankroll: prev.bankroll + Math.round(winner.cash / 2),
      respect: prev.respect + 100,
      ownedTerritories: {
        ...prev.ownedTerritories,
        [summary.territory.id]: winner.name,
      },
      missionsCompleted: prev.missionsCompleted + 1,
    }));
    setScreen('MISSION_END');
  };

  const handleReplay = () => {
    if (playMode === 'duel' && duelConfig) {
      handleStartDuel(duelConfig);
    } else if (soloSummary?.missionMeta?.sourceView === 'highway') {
      launchHighwayStage(selectedStageNum, focusedMission);
    } else if (soloSummary) {
      launchSoloRun(
        soloSummary.territory,
        soloSummary.missionMeta?.questionCount ?? 7,
        soloSummary.missionMeta ?? { kind: 'turf', questionCount: 7, sourceView: viewMode },
        focusedMission
      );
    } else {
      handleStartSoloMission();
    }
  };

  // Daily District Hustle Missions Handlers
  const handleRecordQuestionProgress = (question: Question, isCorrect: boolean) => {
    if (!isCorrect) return;
    const categoryId = classifyQuestionCategory(question);
    setProgress((prev) => {
      const currentDaily = ensureCurrentDailyMissions(prev.dailyMissions, getLocalDateKey());
      const prevHits = currentDaily.progressByCategory[categoryId] ?? 0;
      return {
        ...prev,
        dailyMissions: {
          ...currentDaily,
          progressByCategory: {
            ...currentDaily.progressByCategory,
            [categoryId]: prevHits + 1,
          },
        },
      };
    });
  };

  const handleClaimDailyMission = (mission: DailyHustleMission) => {
    setProgress((prev) => {
      const todayKey = getLocalDateKey();
      const currentDaily = ensureCurrentDailyMissions(prev.dailyMissions, todayKey);
      if (mission.dateKey !== todayKey) return prev;
      if (currentDaily.claimedMissionIds.includes(mission.id)) return prev;
      const hits = currentDaily.progressByCategory[mission.categoryId] ?? 0;
      if (hits < mission.targetCorrect) return prev;

      const yesterdayKey = getPreviousDateKey(todayKey);
      const nextStreak =
        currentDaily.lastCompletedDateKey === todayKey
          ? Math.max(1, currentDaily.streakDays)
          : currentDaily.lastCompletedDateKey === yesterdayKey
          ? currentDaily.streakDays + 1
          : 1;

      return {
        ...prev,
        bankroll: prev.bankroll + mission.rewardCash,
        respect: prev.respect + mission.rewardRep,
        dailyMissions: {
          ...currentDaily,
          claimedMissionIds: [...currentDaily.claimedMissionIds, mission.id],
          streakDays: nextStreak,
          lastCompletedDateKey: todayKey,
        },
      };
    });
  };

  const handleClaimDailySweep = () => {
    setProgress((prev) => {
      const todayKey = getLocalDateKey();
      const currentDaily = ensureCurrentDailyMissions(prev.dailyMissions, todayKey);
      if (currentDaily.sweepBonusClaimed) return prev;

      const isPrimaryActive =
        prev.selectedTrack === 'primary' ||
        prev.schoolTier === 'primary' ||
        isPrimarySchoolName(prev.crewName);
      const todaysMissions = generateDailyMissions(todayKey, isPrimaryActive);
      const allClaimed = todaysMissions.every((m) =>
        currentDaily.claimedMissionIds.includes(m.id)
      );
      if (!allClaimed) return prev;

      return {
        ...prev,
        bankroll: prev.bankroll + DAILY_SWEEP_BONUS_CASH,
        respect: prev.respect + DAILY_SWEEP_BONUS_REP,
        dailyMissions: {
          ...currentDaily,
          sweepBonusClaimed: true,
        },
      };
    });
  };

  const handleDailyDateRollover = (newDateKey: string) => {
    setProgress((prev) => ({
      ...prev,
      dailyMissions: ensureCurrentDailyMissions(prev.dailyMissions, newDateKey),
    }));
  };

  const handleLaunchCategoryRun = (categoryId: ZimsecCategoryId, missionTitle: string) => {
    const focus = { categoryId, label: missionTitle };
    if (viewMode === 'highway') {
      launchHighwayStage(selectedStage.stageNumber, focus);
    } else {
      launchSoloRun(
        selectedTerritory,
        7,
        { kind: 'turf', questionCount: 7, sourceView: 'menu' },
        focus
      );
    }
  };

  const handleAddCustomQuestion = (q: Question) => {
    setCustomQuestions((prev) => [q, ...prev]);
  };

  const handleBulkImportQuestions = (qs: Question[]) => {
    setCustomQuestions((prev) => [...qs, ...prev]);
  };

  const handleDeleteCustomQuestion = (id: string) => {
    setCustomQuestions((prev) => prev.filter((q) => q.id !== id));
  };

  const handleBuyUpgrade = (key: UpgradeKey, cost: number, title: string) => {
    setProgress((prev) => {
      if (prev.bankroll < cost || prev.rigUpgrades[key] >= 3) return prev;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        ...prev,
        bankroll: prev.bankroll - cost,
        investedCoins: prev.investedCoins + cost,
        rigUpgrades: {
          ...prev.rigUpgrades,
          [key]: Math.min(3, prev.rigUpgrades[key] + 1),
        },
        parentVault: {
          ...prev.parentVault,
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowLabel,
              driverName: selectedAvatar.name,
              kind: 'rig_upgrade' as const,
              label: title,
              coinCost: cost,
            },
            ...prev.parentVault.logs,
          ].slice(0, 20),
        },
      };
    });
  };

  const handleSelectVehicle = (vehicleId: VehicleId) => {
    setProgress((prev) => {
      if (!prev.unlockedVehicles.includes(vehicleId)) return prev;
      return {
        ...prev,
        selectedVehicle: vehicleId,
      };
    });
  };

  const handleUnlockVehicle = (vehicleId: VehicleId, cost: number, title: string) => {
    setProgress((prev) => {
      if (prev.unlockedVehicles.includes(vehicleId)) {
        return { ...prev, selectedVehicle: vehicleId };
      }
      if (prev.bankroll < cost) return prev;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      soundEngine.playCashPickup();
      return {
        ...prev,
        bankroll: prev.bankroll - cost,
        investedCoins: prev.investedCoins + cost,
        unlockedVehicles: [...prev.unlockedVehicles, vehicleId],
        selectedVehicle: vehicleId,
        parentVault: {
          ...prev.parentVault,
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowLabel,
              driverName: selectedAvatar.name,
              kind: 'vehicle_unlock' as const,
              label: `Unlocked ${title}`,
              coinCost: cost,
            },
            ...prev.parentVault.logs,
          ].slice(0, 20),
        },
      };
    });
  };

  const handleSelectTrackFromGarage = (trackId: TrackId) => {
    setProgress((prev) => {
      if (trackId === 'primary') {
        const needsPrimaryName =
          prev.schoolTier !== 'primary' ||
          ZAKA_SECONDARY_AND_WARD_CREWS.includes(prev.crewName) ||
          !isPrimarySchoolName(prev.crewName);
        return {
          ...prev,
          selectedTrack: 'primary',
          schoolTier: 'primary',
          ...(needsPrimaryName ? { crewName: 'Jerera Primary' } : {}),
        };
      }
      const needsSecondaryName =
        prev.schoolTier === 'primary' || isPrimarySchoolName(prev.crewName);
      return {
        ...prev,
        selectedTrack: trackId,
        schoolTier: 'secondary',
        ...(needsSecondaryName ? { crewName: "St. Anthony's High" } : {}),
      };
    });
  };

  const handleRedeemTvMinutes = (minutes: number, coinCost: number, label: string) => {
    setProgress((prev) => {
      if (prev.bankroll < coinCost) return prev;
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        ...prev,
        bankroll: prev.bankroll - coinCost,
        parentVault: {
          ...prev.parentVault,
          tvMinutesBanked: prev.parentVault.tvMinutesBanked + minutes,
          tvTimerSecondsLeft: prev.parentVault.tvTimerSecondsLeft + minutes * 60,
          logs: [
            {
              id: `log-${Date.now()}`,
              timestamp: nowLabel,
              driverName: selectedAvatar.name,
              kind: 'tv_minutes' as const,
              label,
              coinCost,
              minutesGranted: minutes,
            },
            ...prev.parentVault.logs,
          ].slice(0, 20),
        },
      };
    });
  };

  const handleUpdateVaultTimer = (secondsLeft: number) => {
    setProgress((prev) => ({
      ...prev,
      parentVault: {
        ...prev.parentVault,
        tvTimerSecondsLeft: Math.max(0, secondsLeft),
      },
    }));
  };

  const handleChangeParentPin = (newPinHash: string) => {
    setProgress((prev) => ({
      ...prev,
      parentVault: {
        ...prev.parentVault,
        pinHash: newPinHash,
      },
    }));
  };

  const handleResetProgress = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setProgress(DEFAULT_PROGRESS);
    setSelectedStageNum(1);
    setConfirmReset(false);
    setScreen('LOBBY');
    soundEngine.playClick();
  };

  const duelInitialP1: DuelPlayerState | undefined = duelConfig
    ? {
        name: duelConfig.p1Name,
        crew: duelConfig.p1Name,
        track: duelConfig.p1Track,
        cash: 0,
        rep: 0,
        correct: 0,
        streak: 0,
        wantedStars: 0,
      }
    : undefined;

  const duelInitialP2: DuelPlayerState | undefined = duelConfig
    ? {
        name: duelConfig.p2Name,
        crew: duelConfig.p2Name,
        track: duelConfig.p2Track,
        cash: 0,
        rep: 0,
        correct: 0,
        streak: 0,
        wantedStars: 0,
      }
    : undefined;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0E14] text-[#F4F1EA]">
      {screen === 'home' ? (
        <TitleSplashScreen
          selectedTrack={progress.selectedTrack}
          primaryGender={progress.primaryGender}
          selectedVehicle={progress.selectedVehicle}
          rigUpgrades={progress.rigUpgrades}
          crewName={progress.crewName}
          muted={progress.muted}
          pwaInstall={pwaInstall}
          onEnterArena={() => {
            soundEngine.unlock();
            soundEngine.playMissionPassed();
            setScreen('LOBBY');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenOfflineDownload={() => {
            soundEngine.unlock();
            soundEngine.playClick();
            setOfflineModalOpen(true);
          }}
          onToggleMute={handleToggleMute}
        />
      ) : (
        <>
          <TopHudBar
            bankroll={progress.bankroll}
            respect={progress.respect}
            wantedStars={progress.wantedStars}
            muted={progress.muted}
            otaChecking={otaChecking}
            otaVersion={otaVersion}
            hasOtaUpdate={Boolean(availableOtaPack)}
            pwaInstall={pwaInstall}
            onCheckOtaUpdate={() => {
              soundEngine.playClick();
              void runOtaCheck(true);
            }}
            onOpenOfflineDownload={() => {
              soundEngine.playClick();
              setOfflineModalOpen(true);
            }}
            onToggleMute={handleToggleMute}
            onGoHome={() => {
              soundEngine.playClick();
              setScreen('LOBBY');
            }}
            onReturnToTitle={() => {
              soundEngine.playClick();
              setScreen('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            inActiveMatch={screen !== 'LOBBY'}
          />

          <main className="flex-1 mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6 space-y-5">
        {/* GOLD OTA QUESTION PACK UPDATE BANNER */}
        {availableOtaPack && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/70 bg-gradient-to-r from-amber-500/20 via-[#1E180C] to-amber-500/15 px-4 py-3 shadow-lg"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-black">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-200">
                  New Question Pack Available (v{availableOtaPack.version})
                </div>
                <div className="text-xs text-slate-300 truncate">
                  {availableOtaPack.primary.length} Grade 7 &amp; {availableOtaPack.secondary.length}{' '}
                  Secondary/Adult questions ready to save offline.
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleApplyOtaUpdate}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs sm:text-sm font-extrabold text-black transition hover:bg-amber-400 active:scale-[0.98]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Update Now</span>
              </button>
              <button
                type="button"
                onClick={() => setAvailableOtaPack(null)}
                aria-label="Dismiss question pack update banner"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#0B0E14]/80 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {otaStatusNote && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-4 py-2 text-xs font-semibold text-emerald-200"
          >
            <span>{otaStatusNote}</span>
            <button
              type="button"
              onClick={() => setOtaStatusNote(null)}
              aria-label="Close status notice"
              className="text-emerald-300 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
        {screen === 'LOBBY' && (
          <>
            {/* MODE SWITCHER & TEACHER / DUEL BAR */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#131823] p-2.5 sm:px-4">
              <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-[#0B0E14] p-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setViewMode('highway');
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                    viewMode === 'highway'
                      ? 'bg-amber-500 text-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                  <span>Zaka Pass Highway (3D)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setViewMode('menu');
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-xs sm:text-sm font-bold transition whitespace-nowrap ${
                    viewMode === 'menu'
                      ? 'bg-amber-500 text-black'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  <span>Turf Map &amp; 2P Duel</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isOnline && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 mr-1">
                    <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Offline
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setGarageOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400/60 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <Car className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Garage Fleet ({progress.unlockedVehicles.length}/5)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSideHustleModalOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-purple-400/50 bg-purple-500/15 px-3 py-1.5 text-xs font-semibold text-purple-200 transition hover:bg-purple-500/25 whitespace-nowrap"
                >
                  <Dices className="h-3.5 w-3.5 text-purple-300" aria-hidden="true" />
                  <span>🎲 High-Risk Side Hustles</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setVaultTierId(undefined);
                    setVaultOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400/45 bg-amber-500/12 px-3 py-1.5 text-xs font-semibold text-amber-300 transition hover:bg-amber-500/22 whitespace-nowrap"
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Parent Vault ({progress.parentVault.tvMinutesBanked}m)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setDuelModalOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-400/40 bg-emerald-500/12 px-3 py-1.5 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-500/20 whitespace-nowrap"
                >
                  <Swords className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>2P Duel</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setTeacherOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-[#0B0E14] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-amber-400/50 hover:text-white whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                  <span>Teacher Bank ({customQuestions.length})</span>
                </button>
              </div>
            </div>

            {viewMode === 'highway' ? (
              <>
                {/* 3D HIGHWAY BRIEFING & 5-STAGE TOLLGATE ROUTE */}
                <section className="relative overflow-hidden rounded-xl border border-white/10 bg-[#131823]">
                  <div className="absolute inset-0">
                    <img
                      src={HERO_BACKDROP_IMG}
                      alt="Zaka Pass Highway at sunset"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover object-center opacity-50"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/92 to-[#0B0E14]/65" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-transparent to-[#0B0E14]/45" />
                  </div>

                  <div className="relative z-10 p-5 sm:p-7 space-y-6">
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
                      <div className="lg:col-span-7 space-y-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-300">
                          <span>Zaka District Schools Hub Edition</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Driver: {selectedAvatar.name} ({selectedAvatar.roleLabel})
                          </span>
                        </div>

                        <h1 className="font-display text-4xl font-extrabold tracking-wide text-[#F4F1EA] sm:text-5xl lg:text-6xl leading-[0.96]">
                          ZAKA PASS HIGHWAY
                        </h1>

                        <p className="max-w-2xl text-sm sm:text-base text-slate-200 leading-relaxed">
                          Blast down the 3-lane Masvingo sunset highway in your custom-liveried Zaka
                          pickup. Dodge red Exam Traps, dive into Purple Side Hustle Portals for 2X
                          payouts, and breach all 8 Steel Graduation Tollgates.
                        </p>

                        <div className="pt-1 flex flex-wrap items-center gap-3">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              launchHighwayStage(selectedStage.stageNumber);
                            }}
                            className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-lg bg-amber-500 px-6 py-3 text-sm sm:text-base font-extrabold text-black shadow-lg shadow-amber-500/25 transition hover:bg-amber-400 active:scale-[0.98] whitespace-nowrap"
                          >
                            <Play className="h-5 w-5 fill-black" aria-hidden="true" />
                            <span>Drive {selectedStage.name}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSideHustleModalOpen(true);
                            }}
                            className="inline-flex min-h-[50px] items-center justify-center gap-2 rounded-lg border border-purple-400/60 bg-purple-600/25 px-4 py-3 text-xs sm:text-sm font-extrabold text-purple-200 shadow-lg shadow-purple-500/15 transition hover:bg-purple-600/40 active:scale-[0.98] whitespace-nowrap"
                          >
                            <Dices className="h-4 w-4 text-purple-300" aria-hidden="true" />
                            <span>🎲 High-Risk Side Hustles</span>
                          </button>

                          <div className="rounded-lg border border-white/15 bg-[#0B0E14]/85 px-3.5 py-2 text-xs text-slate-300">
                            <div>
                              <span className="font-semibold text-amber-300">Tollgate Target:</span>{' '}
                              {selectedStage.gateTitle}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              Pass ≥50% (2/4 Breach Qs) · +{selectedStage.bountyCash}$ / +
                              {selectedStage.bountyRep} REP Bounty
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Crew & Rank Card */}
                      <div className="lg:col-span-5 rounded-xl border border-white/12 bg-[#0B0E14]/88 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs text-slate-400">District Rank</div>
                            <div className="font-display text-2xl font-bold tracking-wide text-amber-400">
                              {rankTitle}
                            </div>
                          </div>
                          <div className="text-right font-mono-num">
                            <div className="text-xs text-slate-400">Stages Cleared</div>
                            <div className="text-lg font-bold text-emerald-400">
                              {progress.clearedStages.length}/8
                            </div>
                          </div>
                        </div>

                        {nextRank.nextTitle && (
                          <div className="text-xs text-slate-300">
                            <span className="font-mono-num font-semibold text-amber-300">
                              {nextRank.remaining} REP
                            </span>{' '}
                            needed for <span className="font-semibold text-white">{nextRank.nextTitle}</span>
                          </div>
                        )}

                        <ZakaSchoolSelector
                          schoolTier={progress.schoolTier}
                          crewName={progress.crewName}
                          onChangeTier={(tier) =>
                            setProgress((prev) => ({
                              ...prev,
                              schoolTier: tier,
                              selectedTrack:
                                tier === 'primary'
                                  ? 'primary'
                                  : prev.selectedTrack === 'primary'
                                  ? 'olevel'
                                  : prev.selectedTrack,
                              crewName:
                                tier === 'primary' &&
                                (ZAKA_SECONDARY_AND_WARD_CREWS.includes(prev.crewName) ||
                                  !isPrimarySchoolName(prev.crewName))
                                  ? 'Jerera Primary'
                                  : tier === 'secondary' &&
                                    (ZAKA_PRIMARY_SCHOOLS.includes(prev.crewName) ||
                                      isPrimarySchoolName(prev.crewName))
                                  ? "St. Anthony's High"
                                  : prev.crewName,
                            }))
                          }
                          onSelectSchool={(name) =>
                            setProgress((prev) => {
                              const pickedPrimary =
                                prev.schoolTier === 'primary' || isPrimarySchoolName(name);
                              return {
                                ...prev,
                                crewName: name,
                                schoolTier: pickedPrimary ? 'primary' : 'secondary',
                                selectedTrack: pickedPrimary
                                  ? 'primary'
                                  : prev.selectedTrack === 'primary'
                                  ? 'olevel'
                                  : prev.selectedTrack,
                              };
                            })
                          }
                        />

                        {progress.selectedTrack === 'primary' && (
                          <div className="rounded-lg border border-sky-400/35 bg-sky-500/10 px-3 py-2 text-xs text-sky-200 flex items-center justify-between">
                            <span className="font-semibold">Grade 7 Graduation Progress</span>
                            <span className="font-mono-num font-bold text-sky-300">
                              {progress.grade7ClearedStages.length}/8 Gates
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 8 PROGRESSIVE HIGHWAY STAGES */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                        <span className="inline-flex items-center gap-1.5 uppercase tracking-wider text-amber-300">
                          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                          8-Stage Highway Progression (No Pass, No Graduation)
                        </span>
                        <span className="font-mono-num text-slate-400">
                          Unlocked: {progress.unlockedStage}/8
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {HIGHWAY_STAGES.map((stg) => {
                          const unlocked = stg.stageNumber <= progress.unlockedStage;
                          const cleared = progress.clearedStages.includes(stg.stageNumber);
                          const isSelected = stg.stageNumber === selectedStageNum;

                          return (
                            <button
                              key={stg.id}
                              type="button"
                              disabled={!unlocked}
                              onClick={() => {
                                soundEngine.playClick();
                                setSelectedStageNum(stg.stageNumber);
                              }}
                              className={`flex flex-col justify-between rounded-xl border p-3 text-left transition ${
                                !unlocked
                                  ? 'border-white/10 bg-[#0B0E14]/65 opacity-60 cursor-not-allowed'
                                  : isSelected
                                  ? 'border-amber-400 bg-amber-500/18 shadow-md'
                                  : 'border-white/15 bg-[#0B0E14]/88 hover:border-white/35'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  style={{ backgroundColor: stg.accentHex }}
                                  className="h-2.5 w-2.5 rounded-full shrink-0"
                                />
                                {cleared ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                    CLEARED
                                  </span>
                                ) : !unlocked ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                                    <Lock className="h-3 w-3" aria-hidden="true" />
                                    LOCKED
                                  </span>
                                ) : (
                                  <span className="text-[11px] font-bold text-amber-300">READY</span>
                                )}
                              </div>

                              <div className="mt-2">
                                <div className="font-display text-lg font-bold tracking-wide text-white leading-tight">
                                  {stg.name}
                                </div>
                                <div className="mt-0.5 text-[11px] text-slate-400 font-mono-num">
                                  {stg.distanceMeters}m · +${stg.bountyCash}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </section>
              </>
            ) : (
              /* QUICK TURF MENU HERO + 2P DUEL */
              <section className="relative overflow-hidden rounded-xl border border-white/10 bg-[#131823]">
                <div className="absolute inset-0">
                  <img
                    src={HERO_BACKDROP_IMG}
                    alt="Zaka District growth point and granite kopjes at sunset"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center opacity-50"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0B0E14] via-[#0B0E14]/90 to-[#0B0E14]/60" />
                </div>

                <div className="relative z-10 grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-12 lg:items-end">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="text-xs font-semibold text-amber-300">
                      Quick Turf Blitz &amp; Classroom Pass-and-Play
                    </div>
                    <h2 className="font-display text-4xl font-extrabold tracking-wide text-[#F4F1EA] sm:text-5xl">
                      ZAKA TURF &amp; PASS ARENA
                    </h2>
                    <p className="max-w-2xl text-sm text-slate-200 leading-relaxed">
                      Pick any Zaka territory below for a rapid 7-question turf takeover, or hand
                      one phone back and forth in a 2-Player Pass &amp; Play Duel.
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={handleStartSoloMission}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-sm font-bold text-black transition hover:bg-amber-400"
                      >
                        <Play className="h-4 w-4 fill-black" aria-hidden="true" />
                        <span>Start Solo Mission (7Q)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setDuelModalOpen(true);
                        }}
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-emerald-400/50 bg-emerald-500/15 px-4 py-3 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/25"
                      >
                        <Swords className="h-4 w-4" aria-hidden="true" />
                        <span>Pass &amp; Play Duel</span>
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 rounded-xl border border-white/12 bg-[#0B0E14]/85 p-4 space-y-3">
                    <ZakaSchoolSelector
                      schoolTier={progress.schoolTier}
                      crewName={progress.crewName}
                      onChangeTier={(tier) =>
                        setProgress((prev) => ({
                          ...prev,
                          schoolTier: tier,
                          selectedTrack:
                            tier === 'primary'
                              ? 'primary'
                              : prev.selectedTrack === 'primary'
                              ? 'olevel'
                              : prev.selectedTrack,
                          crewName:
                            tier === 'primary' &&
                            (ZAKA_SECONDARY_AND_WARD_CREWS.includes(prev.crewName) ||
                              !isPrimarySchoolName(prev.crewName))
                              ? 'Jerera Primary'
                              : tier === 'secondary' &&
                                (ZAKA_PRIMARY_SCHOOLS.includes(prev.crewName) ||
                                  isPrimarySchoolName(prev.crewName))
                              ? "St. Anthony's High"
                              : prev.crewName,
                        }))
                      }
                      onSelectSchool={(name) =>
                        setProgress((prev) => {
                          const pickedPrimary =
                            prev.schoolTier === 'primary' || isPrimarySchoolName(name);
                          return {
                            ...prev,
                            crewName: name,
                            schoolTier: pickedPrimary ? 'primary' : 'secondary',
                            selectedTrack: pickedPrimary
                              ? 'primary'
                              : prev.selectedTrack === 'primary'
                              ? 'olevel'
                              : prev.selectedTrack,
                          };
                        })
                      }
                    />

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/10">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-300">
                        <Clock className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        Question Pace
                      </span>
                      <div className="flex rounded-lg bg-[#131823] p-0.5 border border-white/10">
                        <button
                          type="button"
                          onClick={() => setTimedMode(true)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                            timedMode ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          20s Blitz
                        </button>
                        <button
                          type="button"
                          onClick={() => setTimedMode(false)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                            !timedMode
                              ? 'bg-emerald-500 text-black'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Untimed Study
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            <DailyMissionsBoard
              dailyMissions={ensureCurrentDailyMissions(progress.dailyMissions)}
              isPrimaryTier={
                progress.selectedTrack === 'primary' ||
                progress.schoolTier === 'primary' ||
                isPrimarySchoolName(progress.crewName)
              }
              crewName={progress.crewName}
              onLaunchCategoryRun={handleLaunchCategoryRun}
              onClaimMission={handleClaimDailyMission}
              onClaimDailySweep={handleClaimDailySweep}
              onDateRollover={handleDailyDateRollover}
            />

            {/* 5-CHARACTER DISTRICT SQUAD (GRADE 7 PRIMARY TO ADULT) */}
            <section aria-labelledby="tracks-heading" className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2
                    id="tracks-heading"
                    className="font-display text-2xl font-bold tracking-wide text-[#F4F1EA] sm:text-3xl"
                  >
                    Choose Your Driver &amp; Vehicle Livery
                  </h2>
                  <p className="text-sm text-slate-400">
                    5 playable Zaka District tracks (Grade 7 Primary Rally Racer through O-Level, Youth
                    Hustler, Educator &amp; Elder) — your chosen school name paints directly on the doors.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setGarageOpen(true);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-amber-400/55 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <Car className="h-4 w-4" aria-hidden="true" />
                  <span>Open 5-Vehicle Fleet Garage ({progress.unlockedVehicles.length}/5)</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {CHARACTER_TRACKS.map((track) => {
                  const isActive = progress.selectedTrack === track.id;
                  const isPrimaryTrack = track.id === 'primary';
                  const driver = isPrimaryTrack
                    ? PRIMARY_AVATARS[progress.primaryGender]
                    : track.avatar;

                  return (
                    <div
                      key={track.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        soundEngine.playClick();
                        setProgress((prev) => {
                          if (isPrimaryTrack) {
                            const needsPrimaryName =
                              prev.schoolTier !== 'primary' ||
                              ZAKA_SECONDARY_AND_WARD_CREWS.includes(prev.crewName) ||
                              !isPrimarySchoolName(prev.crewName);
                            return {
                              ...prev,
                              selectedTrack: 'primary',
                              schoolTier: 'primary',
                              ...(needsPrimaryName ? { crewName: 'Jerera Primary' } : {}),
                            };
                          }
                          const needsSecondaryName =
                            prev.schoolTier === 'primary' || isPrimarySchoolName(prev.crewName);
                          return {
                            ...prev,
                            selectedTrack: track.id,
                            schoolTier: 'secondary',
                            ...(needsSecondaryName ? { crewName: "St. Anthony's High" } : {}),
                          };
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          soundEngine.playClick();
                          setProgress((prev) => {
                            if (isPrimaryTrack) {
                              const needsPrimaryName =
                                prev.schoolTier !== 'primary' ||
                                ZAKA_SECONDARY_AND_WARD_CREWS.includes(prev.crewName) ||
                                !isPrimarySchoolName(prev.crewName);
                              return {
                                ...prev,
                                selectedTrack: 'primary',
                                schoolTier: 'primary',
                                ...(needsPrimaryName ? { crewName: 'Jerera Primary' } : {}),
                              };
                            }
                            const needsSecondaryName =
                              prev.schoolTier === 'primary' || isPrimarySchoolName(prev.crewName);
                            return {
                              ...prev,
                              selectedTrack: track.id,
                              schoolTier: 'secondary',
                              ...(needsSecondaryName ? { crewName: "St. Anthony's High" } : {}),
                            };
                          });
                        }
                      }}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border text-left transition duration-150 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                        isActive
                          ? 'border-amber-400 bg-[#182032] shadow-lg shadow-amber-500/15'
                          : 'border-white/10 bg-[#131823] hover:border-white/30'
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0B0E14]">
                        <img
                          src={driver.portrait}
                          alt={`${driver.name} — ${driver.roleLabel}`}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#131823] via-transparent to-transparent" />
                        <div className="absolute bottom-2 left-2.5 right-2.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded bg-[#0B0E14]/92 px-2 py-0.5 text-[10px] font-semibold text-slate-100 border border-white/15 truncate">
                            <span
                              style={{ backgroundColor: driver.outfitColor }}
                              className="h-2.5 w-2.5 rounded-full border border-white/50 shrink-0"
                            />
                            <span
                              style={{ backgroundColor: driver.trimColor }}
                              className="h-2.5 w-2.5 rounded-full border border-white/50 shrink-0"
                            />
                            <span className="truncate">{driver.liveryName}</span>
                          </span>
                        </div>
                        {isActive && (
                          <span className="absolute top-2.5 right-2.5 rounded bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-black">
                            ACTIVE
                          </span>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div
                            style={{ color: track.accentHex }}
                            className="text-xs font-bold uppercase tracking-wider"
                          >
                            {isPrimaryTrack ? 'Grade 7 · Junior Scholar' : driver.roleLabel}
                          </div>
                          <h3 className="mt-0.5 font-display text-2xl font-bold tracking-wide text-[#F4F1EA]">
                            {isPrimaryTrack ? `${driver.name} (Grade 7)` : driver.name}
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {track.focusAreas}
                          </p>

                          {isPrimaryTrack && (
                            <div className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-[#0B0E14] p-1 border border-white/10">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  soundEngine.playClick();
                                  setProgress((prev) => ({
                                    ...prev,
                                    selectedTrack: 'primary',
                                    primaryGender: 'female',
                                    schoolTier: 'primary',
                                    ...(prev.schoolTier !== 'primary' ||
                                    !isPrimarySchoolName(prev.crewName)
                                      ? { crewName: 'Jerera Primary' }
                                      : {}),
                                  }));
                                }}
                                className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                                  progress.primaryGender === 'female'
                                    ? 'bg-sky-500 text-black'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                Tadiwa (Girl)
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  soundEngine.playClick();
                                  setProgress((prev) => ({
                                    ...prev,
                                    selectedTrack: 'primary',
                                    primaryGender: 'male',
                                    schoolTier: 'primary',
                                    ...(prev.schoolTier !== 'primary' ||
                                    !isPrimarySchoolName(prev.crewName)
                                      ? { crewName: 'Jerera Primary' }
                                      : {}),
                                  }));
                                }}
                                className={`rounded px-2 py-1 text-[11px] font-bold transition ${
                                  progress.primaryGender === 'male'
                                    ? 'bg-sky-500 text-black'
                                    : 'text-slate-300 hover:text-white'
                                }`}
                              >
                                Anesu (Boy)
                              </button>
                            </div>
                          )}
                        </div>

                        <div
                          className={`mt-3 rounded-lg border px-3 py-2 text-center text-xs font-bold transition ${
                            isActive
                              ? 'border-amber-400 bg-amber-500 text-black'
                              : 'border-white/10 bg-[#0B0E14] text-slate-200 group-hover:border-amber-400/50'
                          }`}
                        >
                          {isActive ? 'Selected Driver' : `Drive as ${driver.name}`}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <SaveOrSpendHub
              bankroll={progress.bankroll}
              investedCoins={progress.investedCoins}
              selectedVehicle={progress.selectedVehicle}
              unlockedVehicles={progress.unlockedVehicles}
              rigUpgrades={progress.rigUpgrades}
              parentVault={progress.parentVault}
              unlockedStage={progress.unlockedStage}
              onSelectVehicle={handleSelectVehicle}
              onUnlockVehicle={handleUnlockVehicle}
              onOpenGarageModal={() => setGarageOpen(true)}
              onBuyUpgrade={handleBuyUpgrade}
              onOpenParentVault={(tierId) => {
                setVaultTierId(tierId);
                setVaultOpen(true);
              }}
            />

            {viewMode === 'menu' && (
              <ZakaTurfMap
                selectedTerritoryId={selectedTerritoryId}
                ownedTerritories={progress.ownedTerritories}
                onSelectTerritory={(territory) => {
                  soundEngine.playClick();
                  setSelectedTerritoryId(territory.id);
                }}
              />
            )}
          </>
        )}

        {screen === 'HIGHWAY_RUN' && (
          <HighwayRunner3D
            key={highwayKey}
            stage={selectedStage}
            hasNextStage={selectedStage.stageNumber < 8}
            selectedTrack={progress.selectedTrack}
            selectedVehicle={progress.selectedVehicle}
            primaryGender={progress.primaryGender}
            grade7ClearedCount={progress.grade7ClearedStages.length}
            rigUpgrades={progress.rigUpgrades}
            crewName={progress.crewName}
            totalBankroll={progress.bankroll}
            totalRespect={progress.respect}
            totalWantedStars={progress.wantedStars}
            ownedCount={ownedCount}
            breachQuestions={breachQuestions}
            onCollectCash={(amount) =>
              setProgress((prev) => ({ ...prev, bankroll: prev.bankroll + amount }))
            }
            onCollectRep={(amount) =>
              setProgress((prev) => ({ ...prev, respect: prev.respect + amount }))
            }
            onHazardHit={() =>
              handleHighwayWantedIncrement(
                'You hit 5 Wanted Stars (★★★★★) from Exam Trap Barricades & Scam Spikes! Watch the 3 lanes ahead.'
              )
            }
            onSideHustleDisaster={handleHighwaySideHustleDisaster}
            onQuizWrongAnswer={(autopsy) => handleHighwayWantedIncrement(autopsy)}
            onQuestionAnswered={handleRecordQuestionProgress}
            focusedMissionLabel={focusedMission?.label ?? null}
            onStageComplete={handleHighwayStageComplete}
            onNextStage={() => launchHighwayStage(Math.min(8, selectedStage.stageNumber + 1), focusedMission)}
            onRetryStage={() => launchHighwayStage(selectedStage.stageNumber, focusedMission)}
            onExitToGarage={() => setScreen('LOBBY')}
            onOpenGarageModal={() => setGarageOpen(true)}
          />
        )}

        {screen === 'PLAYING' && (
          <ArenaPlayView
            key={matchKey}
            mode={playMode}
            territory={activeTerritory}
            timedMode={timedMode}
            primaryGender={progress.primaryGender}
            selectedVehicle={progress.selectedVehicle}
            focusedMissionLabel={focusedMission?.label ?? null}
            soloQuestions={soloQuestions}
            duelQuestionsP1={duelQuestionsP1}
            duelQuestionsP2={duelQuestionsP2}
            initialWantedStars={progress.wantedStars}
            missionMeta={activeMissionMeta}
            initialDuelP1={duelInitialP1}
            initialDuelP2={duelInitialP2}
            onWantedChange={(newStars) =>
              setProgress((prev) => ({ ...prev, wantedStars: newStars }))
            }
            onQuestionAnswered={handleRecordQuestionProgress}
            onSoloComplete={handleSoloComplete}
            onDuelComplete={handleDuelComplete}
            onExitArena={() => {
              soundEngine.playClick();
              setScreen('LOBBY');
            }}
          />
        )}

        {(screen === 'MISSION_END' || screen === 'BUSTED') && (
          <MissionOutcomeView
            soloSummary={soloSummary}
            duelSummary={duelSummary}
            crewName={progress.crewName}
            selectedTrackName={selectedTrackObj.name}
            selectedAvatarName={selectedAvatar.name}
            isGrade7={progress.selectedTrack === 'primary'}
            grade7ClearedCount={progress.grade7ClearedStages.length}
            totalBankroll={progress.bankroll}
            totalRespect={progress.respect}
            ownedCount={ownedCount}
            onPlayAgain={handleReplay}
            onReturnToMap={() => {
              soundEngine.playClick();
              if (soloSummary?.missionMeta?.sourceView) {
                setViewMode(soloSummary.missionMeta.sourceView);
              }
              setScreen('LOBBY');
            }}
          />
        )}
      </main>

      {/* Permanently Hardcoded Authorship Footer (No Edit Option) */}
      <footer className="border-t border-white/10 bg-[#090C11] py-5 px-4">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-center sm:flex-row sm:text-left">
          <p className="text-xs sm:text-sm font-medium text-slate-300">
            Created by Lawson Chiwara · Zaka District Schools Hub
          </p>
          <div className="flex items-center gap-4 text-xs text-slate-400">
            <span className="font-mono-num">
              Accuracy:{' '}
              {progress.totalAnswered > 0
                ? `${Math.round((progress.totalCorrect / progress.totalAnswered) * 100)}%`
                : '0%'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleResetProgress}
              className={`inline-flex items-center gap-1 transition hover:text-white ${
                confirmReset ? 'font-semibold text-red-400' : 'text-slate-400'
              }`}
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{confirmReset ? 'Tap again to confirm reset' : 'Reset Career'}</span>
            </button>
          </div>
        </div>
      </footer>
        </>
      )}

      {/* Teacher Custom Question Drawer */}
      <TeacherQuestionDrawer
        isOpen={teacherOpen}
        customQuestions={customQuestions}
        onClose={() => setTeacherOpen(false)}
        onAddQuestion={handleAddCustomQuestion}
        onBulkImport={handleBulkImportQuestions}
        onDeleteQuestion={handleDeleteCustomQuestion}
      />

      {/* 2-Player Pass & Play Duel Setup Modal */}
      <DuelSetupModal
        isOpen={duelModalOpen}
        territory={selectedTerritory}
        defaultTrack={progress.selectedTrack}
        defaultCrew={progress.crewName}
        primaryGender={progress.primaryGender}
        onClose={() => setDuelModalOpen(false)}
        onStartDuel={handleStartDuel}
      />

      {/* 4-Digit PIN-Protected Parent Screen-Time Reward Vault */}
      <ParentVaultModal
        isOpen={vaultOpen}
        bankroll={progress.bankroll}
        driverName={selectedAvatar.name}
        parentVault={progress.parentVault}
        preselectedTierId={vaultTierId}
        onClose={() => setVaultOpen(false)}
        onRedeemTvMinutes={handleRedeemTvMinutes}
        onUpdateVaultTimer={handleUpdateVaultTimer}
        onChangeParentPin={handleChangeParentPin}
      />

      {/* High-Risk Side Hustles Modal */}
      <SideHustleModal
        isOpen={sideHustleModalOpen}
        isPrimary={
          progress.selectedTrack === 'primary' ||
          progress.schoolTier === 'primary' ||
          isPrimarySchoolName(progress.crewName)
        }
        bankroll={progress.bankroll}
        wantedStars={progress.wantedStars}
        onClose={() => setSideHustleModalOpen(false)}
        onResolve={handleSideHustleResolve}
      />

      {/* Offline HTML / PWA / Native Installer Modal */}
      <OfflineDownloadModal
        isOpen={offlineModalOpen}
        otaVersion={otaVersion}
        pwaInstall={pwaInstall}
        onClose={() => setOfflineModalOpen(false)}
      />

      {/* 5-Vehicle Zimbabwean Garage Fleet & Driver Switcher Modal */}
      <GarageFleetModal
        isOpen={garageOpen}
        bankroll={progress.bankroll}
        selectedVehicle={progress.selectedVehicle}
        unlockedVehicles={progress.unlockedVehicles}
        selectedTrack={progress.selectedTrack}
        primaryGender={progress.primaryGender}
        crewName={progress.crewName}
        onSelectVehicle={handleSelectVehicle}
        onUnlockVehicle={handleUnlockVehicle}
        onSelectTrack={handleSelectTrackFromGarage}
        onSelectPrimaryGender={(gender) =>
          setProgress((prev) => ({
            ...prev,
            selectedTrack: 'primary',
            primaryGender: gender,
            schoolTier: 'primary',
            ...(prev.schoolTier !== 'primary' || !isPrimarySchoolName(prev.crewName)
              ? { crewName: 'Jerera Primary' }
              : {}),
          }))
        }
        onClose={() => setGarageOpen(false)}
      />
    </div>
  );
}
