import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Circle,
  Pause,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  Shield,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { synthAudio } from './audio/synthAudio';
import { LabView } from './components/LabView';
import { CanvasPopup, MazeCanvas } from './components/MazeCanvas';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { RealmSwatchSvg } from './components/RealmSwatchSvg';
import { WorkshopView } from './components/WorkshopView';
import { CAMPAIGN_STAGES, GRID_DIMENSIONS, REALM_CONFIGS, REALM_LIST } from './data/realms';
import {
  createRandomSeed,
  findShortestPath,
  generateMazeLevel,
  getTodaySeed,
} from './engine/mazeGenerator';
import {
  AppTab,
  Coord,
  DifficultyMode,
  GameState,
  GridSizeKey,
  LabModifiers,
  MazeLevel,
  MoveSnapshot,
  PlayerProfile,
  RealmId,
  Sentinel,
} from './types/maze';
import {
  loadLabModifiers,
  loadPlayerProfile,
  recordStageClear,
  resetPlayerProfile,
  saveLabModifiers,
  unlockWorkshopItem,
} from './utils/storage';

const PASTRY_ORDER = ['Macaron', 'Donut', 'Cake', 'Berry Tart'] as const;

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('play');
  const [gameState, setGameState] = useState<GameState>('PLAYING');
  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const [modifiers, setModifiers] = useState<LabModifiers>(() => loadLabModifiers());
  const [difficulty, setDifficulty] = useState<DifficultyMode>('standard');

  const initialStage = CAMPAIGN_STAGES[Math.min(CAMPAIGN_STAGES.length - 1, profile.campaignStage - 1)];
  const [isCampaignMode, setIsCampaignMode] = useState<boolean>(true);
  const [activeStageNum, setActiveStageNum] = useState<number>(initialStage.stage);
  const [realmId, setRealmId] = useState<RealmId>(initialStage.realmId);
  const [sizeKey, setSizeKey] = useState<GridSizeKey>(initialStage.sizeKey);
  const [seed, setSeed] = useState<string>(`CAMPAIGN-${initialStage.stage}`);
  const [muted, setMuted] = useState<boolean>(false);

  const [level, setLevel] = useState<MazeLevel>(() =>
    generateMazeLevel(
      initialStage.realmId,
      initialStage.sizeKey,
      `CAMPAIGN-${initialStage.stage}`,
      loadLabModifiers(),
      'standard',
      initialStage.sentinelCount
    )
  );
  const [player, setPlayer] = useState<Coord>(() => level.start);
  const [twin, setTwin] = useState<Coord | null>(() => level.twinStart);
  const [sentinels, setSentinels] = useState<Sentinel[]>(() => level.sentinels);
  const [shields, setShields] = useState<number>(3);
  const [phase, setPhase] = useState<0 | 1>(0);
  const [moves, setMoves] = useState<number>(0);
  const [collectedCount, setCollectedCount] = useState<number>(0);
  const [bonusGemsCollected, setBonusGemsCollected] = useState<number>(0);
  const [pastryIndex, setPastryIndex] = useState<number>(0);
  const [history, setHistory] = useState<MoveSnapshot[]>([]);
  const [walkQueue, setWalkQueue] = useState<Coord[]>([]);
  const [popups, setPopups] = useState<CanvasPopup[]>([]);
  const [gameOverReason, setGameOverReason] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>(
    REALM_CONFIGS[initialStage.realmId].mechanicSummary
  );

  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [echoChargesLeft, setEchoChargesLeft] = useState<number>(2);
  const [echoUsed, setEchoUsed] = useState<number>(0);
  const [echoOrigin, setEchoOrigin] = useState<Coord | null>(null);
  const [echoTimestamp, setEchoTimestamp] = useState<number>(0);
  const [echoPath, setEchoPath] = useState<Coord[]>([]);
  const [lastClearReward, setLastClearReward] = useState<{
    stars: number;
    gems: number;
    score: number;
  }>({ stars: 3, gems: 50, score: 350 });

  const lastTickRef = useRef<number | null>(null);
  const popupIdRef = useRef<number>(1);
  const currentRealm = REALM_CONFIGS[realmId];

  const pushPopup = useCallback((x: number, y: number, text: string, color: string) => {
    const id = popupIdRef.current++;
    const createdAt = Date.now();
    setPopups((prev) => [
      ...prev.filter((p) => createdAt - p.createdAt < 1200),
      { id, x, y, text, color, createdAt },
    ]);
  }, []);

  const startNewLevel = useCallback(
    (
      nextRealm: RealmId,
      nextSize: GridSizeKey,
      nextSeed: string,
      nextModifiers: LabModifiers,
      campaignStageNumber: number | null = null,
      nextDifficulty: DifficultyMode = difficulty
    ) => {
      const stageInfo =
        campaignStageNumber !== null ? CAMPAIGN_STAGES[campaignStageNumber - 1] : null;
      const effectiveModifiers: LabModifiers =
        nextDifficulty === 'hardcore'
          ? { ...nextModifiers, sonarFog: true }
          : nextModifiers;

      const fresh = generateMazeLevel(
        nextRealm,
        nextSize,
        nextSeed,
        effectiveModifiers,
        nextDifficulty,
        stageInfo?.sentinelCount
      );
      setIsCampaignMode(campaignStageNumber !== null);
      if (campaignStageNumber !== null) {
        setActiveStageNum(campaignStageNumber);
      }
      setRealmId(nextRealm);
      setSizeKey(nextSize);
      setSeed(nextSeed);
      setLevel(fresh);
      setPlayer(fresh.start);
      setTwin(fresh.twinStart);
      setSentinels(fresh.sentinels);
      setShields(nextDifficulty === 'hardcore' ? 2 : 3);
      setPhase(0);
      setMoves(0);
      setCollectedCount(0);
      setBonusGemsCollected(0);
      setPastryIndex(0);
      setHistory([]);
      setWalkQueue([]);
      setPopups([]);
      setGameOverReason('');
      setElapsedMs(0);
      setEchoChargesLeft(nextDifficulty === 'hardcore' ? 1 : 2);
      setEchoUsed(0);
      setEchoOrigin(null);
      setEchoTimestamp(0);
      setEchoPath([]);
      setStatusMessage(REALM_CONFIGS[nextRealm].mechanicSummary);
      setGameState('PLAYING');
      setActiveTab('play');
    },
    [difficulty]
  );

  useEffect(() => {
    if (gameState !== 'PLAYING' || activeTab !== 'play') {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = performance.now();
    const interval = window.setInterval(() => {
      const now = performance.now();
      if (lastTickRef.current !== null) {
        setElapsedMs((prev) => prev + (now - lastTickRef.current!));
      }
      lastTickRef.current = now;
    }, 100);
    return () => window.clearInterval(interval);
  }, [gameState, activeTab]);

  const snapshotIds = useMemo(() => {
    const collectedIds: string[] = [];
    const bonusGemIds: string[] = [];
    const shatteredGates: string[] = [];
    const activatedPads: string[] = [];
    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const f = level.grid[y][x].feature;
        if ((f.kind === 'star-shard' || f.kind === 'pearl-bead') && f.collected) {
          collectedIds.push(f.id);
        }
        if (f.kind === 'bonus-gem' && f.collected) {
          bonusGemIds.push(f.id);
        }
        if (f.kind === 'pastry' && f.collected) {
          collectedIds.push(f.item);
        }
        if (f.kind === 'bead-gate' && f.shattered) {
          shatteredGates.push(`${x},${y}`);
        }
        if (f.kind === 'prism-pad' && f.activated) {
          activatedPads.push(f.id);
        }
      }
    }
    return { collectedIds, bonusGemIds, shatteredGates, activatedPads };
  }, [level, moves, collectedCount, bonusGemsCollected, pastryIndex]);

  const executeStep = useCallback(
    (dx: number, dy: number): boolean => {
      if (gameState !== 'PLAYING' || activeTab !== 'play') return false;

      const nx = player.x + dx;
      const ny = player.y + dy;
      if (nx < 0 || nx >= level.cols || ny < 0 || ny >= level.rows) {
        synthAudio.playBlocked();
        return false;
      }

      const targetCell = level.grid[ny][nx];
      if (targetCell.isWall) {
        synthAudio.playBlocked();
        return false;
      }

      if (targetCell.feature.kind === 'void-thorn') {
        synthAudio.playBlocked();
        pushPopup(nx, ny, 'Void Thorn!', '#FB7185');
        setStatusMessage('Cannot step onto a Void Thorn.');
        return false;
      }

      let nextTwin: Coord | null = null;
      if (twin) {
        const tx = twin.x - dx;
        const ty = twin.y + dy;
        if (tx < 0 || tx >= level.cols || ty < 0 || ty >= level.rows || level.grid[ty][tx].isWall) {
          synthAudio.playBlocked();
          return false;
        }
        if (level.grid[ty][tx].feature.kind === 'void-thorn') {
          synthAudio.playBlocked();
          pushPopup(tx, ty, 'Twin Thorn!', '#FB7185');
          setStatusMessage('Your Mirror Twin would hit a Void Thorn! Route around it.');
          return false;
        }
        nextTwin = { x: tx, y: ty };
      }

      const feat = targetCell.feature;
      if (feat.kind === 'cloud-gate' && feat.phase === phase) {
        synthAudio.playBlocked();
        setStatusMessage('Cloud gate sealed in current polarity. Step on a Heart Pad to flip.');
        pushPopup(nx, ny, 'Locked', '#C084FC');
        return false;
      }
      if (feat.kind === 'bead-gate' && !feat.shattered && collectedCount < level.requiredCount) {
        synthAudio.playBlocked();
        setStatusMessage(`Collect ${level.requiredCount - collectedCount} more pearl(s) first.`);
        pushPopup(nx, ny, `Need ${level.requiredCount} Pearls`, '#93C5FD');
        return false;
      }
      if (feat.kind === 'padlock-gate' && collectedCount < level.requiredCount) {
        synthAudio.playBlocked();
        setStatusMessage(`Collect ${PASTRY_ORDER[pastryIndex]} (#${pastryIndex + 1}) next.`);
        pushPopup(nx, ny, 'Key Locked', '#FBBF24');
        return false;
      }
      if (feat.kind === 'awning-shutter' && (moves + feat.phaseOffset) % 4 >= 2) {
        synthAudio.playBlocked();
        setStatusMessage('Awning shutter closed on this beat.');
        pushPopup(nx, ny, 'Shutter Closed', '#F472B6');
        return false;
      }

      // Advance sentinels 1 step along their patrol
      const nextSentinels: Sentinel[] = sentinels.map((s) => {
        if (s.path.length <= 1) return s;
        let nextIdx = s.index + s.dir;
        let nextDir = s.dir;
        if (nextIdx >= s.path.length) {
          nextDir = -1;
          nextIdx = s.path.length - 2;
        } else if (nextIdx < 0) {
          nextDir = 1;
          nextIdx = 1;
        }
        return { ...s, index: nextIdx, dir: nextDir };
      });

      // Check collision with Sentinels (either stepping into old pos or meeting at new pos)
      const hitSentinel = nextSentinels.some((ns, idx) => {
        const prevPos = sentinels[idx].path[sentinels[idx].index];
        const nextPos = ns.path[ns.index];
        const playerHit =
          (nextPos.x === nx && nextPos.y === ny) ||
          (prevPos.x === nx && prevPos.y === ny && nextPos.x === player.x && nextPos.y === player.y);
        const twinHit =
          nextTwin !== null &&
          ((nextPos.x === nextTwin.x && nextPos.y === nextTwin.y) ||
            (prevPos.x === nextTwin.x &&
              prevPos.y === nextTwin.y &&
              nextPos.x === twin!.x &&
              nextPos.y === twin!.y));
        return playerHit || twinHit;
      });

      if (hitSentinel) {
        setWalkQueue([]);
        setSentinels(nextSentinels);
        const nextMoves = moves + 1;
        setMoves(nextMoves);
        synthAudio.playBlocked();

        if (shields <= 1) {
          setShields(0);
          setGameOverReason('All Shields shattered by Patrol Sentinels.');
          setGameState('GAME_OVER');
          return false;
        }

        setShields((sh) => sh - 1);
        pushPopup(nx, ny, 'Shield Hit! -1', '#F43F5E');
        setStatusMessage('Patrol Sentinel hit! 1 Shield lost—watch their red next-step markers.');
        return false;
      }

      const snap: MoveSnapshot = {
        player: { ...player },
        twin: twin ? { ...twin } : null,
        phase,
        moves,
        collectedIds: [...snapshotIds.collectedIds],
        bonusGemIds: [...snapshotIds.bonusGemIds],
        shatteredGates: [...snapshotIds.shatteredGates],
        pastryIndex,
        activatedPads: [...snapshotIds.activatedPads],
        sentinelStates: sentinels.map((s) => ({ index: s.index, dir: s.dir })),
      };
      setHistory((prev) => [...prev.slice(-24), snap]);

      let nextPhase = phase;
      let nextCollected = collectedCount;
      let nextBonus = bonusGemsCollected;
      let nextPastryIndex = pastryIndex;
      let finalPos: Coord = { x: nx, y: ny };
      const nextMoves = moves + 1;

      targetCell.visited = true;
      if (nextTwin) {
        level.grid[nextTwin.y][nextTwin.x].visited = true;
      }

      if (feat.kind === 'bonus-gem' && !feat.collected) {
        feat.collected = true;
        nextBonus += 1;
        setBonusGemsCollected(nextBonus);
        synthAudio.playCollect(realmId, nextBonus + 2);
        pushPopup(nx, ny, '+25 Gems', '#38BDF8');
        setStatusMessage('Bonus Lumina Gem collected (+25 Gems on clear).');
      } else if (feat.kind === 'heart-switch') {
        nextPhase = phase === 0 ? 1 : 0;
        setPhase(nextPhase);
        synthAudio.playPhaseFlip();
        pushPopup(nx, ny, nextPhase === 1 ? 'Teal Open!' : 'Lilac Open!', '#5EEAD4');
        setStatusMessage(
          nextPhase === 1
            ? 'Polarity shifted: Teal cloud gates are now open.'
            : 'Polarity shifted: Lilac cloud gates are now open.'
        );
      } else if (feat.kind === 'star-shard' && !feat.collected) {
        feat.collected = true;
        nextCollected += 1;
        setCollectedCount(nextCollected);
        synthAudio.playCollect(realmId, nextCollected);
        pushPopup(nx, ny, `Shard ${nextCollected}/${level.requiredCount}`, '#FDE047');
        setStatusMessage(
          nextCollected >= level.requiredCount
            ? 'All Star Shards lit! Enter the Star Exit.'
            : `Star Shard ${nextCollected} of ${level.requiredCount} collected.`
        );
      } else if (feat.kind === 'planet-warp') {
        for (let y = 0; y < level.rows; y++) {
          for (let x = 0; x < level.cols; x++) {
            const f = level.grid[y][x].feature;
            if (f.kind === 'planet-warp' && f.pairId === feat.pairId && (x !== nx || y !== ny)) {
              finalPos = { x, y };
              level.grid[y][x].visited = true;
              setWalkQueue([]);
              synthAudio.playPhaseFlip();
              pushPopup(x, y, 'Warped!', '#7DD3FC');
              setStatusMessage(`Warped across space to Planet ${f.label}.`);
              break;
            }
          }
        }
      } else if (feat.kind === 'pearl-bead' && !feat.collected) {
        feat.collected = true;
        nextCollected += 1;
        setCollectedCount(nextCollected);
        synthAudio.playCollect(realmId, nextCollected);
        pushPopup(nx, ny, `Pearl ${nextCollected}/${level.requiredCount}`, '#93C5FD');
        setStatusMessage(
          nextCollected >= level.requiredCount
            ? 'Kinetic Surge ready! Shatter the Bead Gates.'
            : `Pearl ${nextCollected} of ${level.requiredCount} collected.`
        );
      } else if (feat.kind === 'bead-gate' && !feat.shattered && collectedCount >= level.requiredCount) {
        feat.shattered = true;
        synthAudio.playPhaseFlip();
        pushPopup(nx, ny, 'Shattered!', '#38BDF8');
        setStatusMessage('Bead barrier shattered!');
      } else if (feat.kind === 'pastry' && !feat.collected) {
        if (feat.order === pastryIndex) {
          feat.collected = true;
          nextPastryIndex += 1;
          nextCollected += 1;
          setPastryIndex(nextPastryIndex);
          setCollectedCount(nextCollected);
          synthAudio.playCollect(realmId, nextCollected);
          pushPopup(nx, ny, `${PASTRY_ORDER[feat.order]}!`, '#FDE047');
          setStatusMessage(
            nextPastryIndex >= level.requiredCount
              ? 'Twin Brass Keys forged! Unlock the Padlock Gate.'
              : `Collected ${PASTRY_ORDER[feat.order]}. Next: ${PASTRY_ORDER[nextPastryIndex]}.`
          );
        } else {
          synthAudio.playStep(realmId, nextMoves);
          pushPopup(nx, ny, `Need #${pastryIndex + 1}`, '#FBBF24');
          setStatusMessage(`Follow numbered order: collect ${PASTRY_ORDER[pastryIndex]} (#${pastryIndex + 1}) next.`);
        }
      } else {
        synthAudio.playStep(realmId, nextMoves);
      }

      if (realmId === 'kaleidoscope-wing') {
        const padsTouched = new Set<string>();
        const pf = level.grid[finalPos.y][finalPos.x].feature;
        if (pf.kind === 'prism-pad' && !pf.activated) padsTouched.add(pf.id);
        if (nextTwin) {
          const tf = level.grid[nextTwin.y][nextTwin.x].feature;
          if (tf.kind === 'prism-pad' && !tf.activated) padsTouched.add(tf.id);
        }

        if (padsTouched.size > 0) {
          let newlyActivated = 0;
          for (let y = 0; y < level.rows; y++) {
            for (let x = 0; x < level.cols; x++) {
              const f = level.grid[y][x].feature;
              if (f.kind === 'prism-pad' && padsTouched.has(f.id) && !f.activated) {
                f.activated = true;
                newlyActivated = 1;
              }
            }
          }
          if (newlyActivated > 0) {
            nextCollected += padsTouched.size;
            setCollectedCount(nextCollected);
            synthAudio.playCollect(realmId, nextCollected);
            pushPopup(finalPos.x, finalPos.y, 'Prism Synced!', '#E879F9');
            setStatusMessage(
              nextCollected >= level.requiredCount
                ? 'Wings aligned! Converge at the center Chrysalis.'
                : 'Paired Prism Diamond activated.'
            );
          }
        }
      }

      setSentinels(nextSentinels);
      setPlayer(finalPos);
      setTwin(nextTwin);
      setMoves(nextMoves);

      const atExit = finalPos.x === level.exit.x && finalPos.y === level.exit.y;
      const goalMet = nextCollected >= level.requiredCount;
      if (atExit && goalMet) {
        setWalkQueue([]);
        const ratio = nextMoves / Math.max(1, level.optimalSteps);
        const stars = echoUsed === 0 && ratio <= 1.5 ? 3 : ratio <= 2.1 ? 2 : 1;
        const stageMeta = CAMPAIGN_STAGES[Math.min(CAMPAIGN_STAGES.length - 1, activeStageNum - 1)];
        const baseGems = isCampaignMode ? stageMeta.rewardGems : 45;
        const diffMultiplier = difficulty === 'hardcore' ? 1.5 : 1;
        const earnedGems = Math.round((baseGems + nextBonus * 25 + stars * 15) * diffMultiplier);
        const earnedScore = Math.round(
          (stars * 200 + nextBonus * 120 + Math.max(40, (level.moveLimit - nextMoves) * 8)) *
            diffMultiplier
        );

        const advance = isCampaignMode && activeStageNum === profile.campaignStage;
        const updatedProfile = recordStageClear(
          profile,
          realmId,
          nextMoves,
          Math.round(elapsedMs),
          stars,
          earnedGems,
          earnedScore,
          advance
        );
        setProfile(updatedProfile);
        setLastClearReward({ stars, gems: earnedGems, score: earnedScore });
        synthAudio.playWin(realmId);
        setGameState('ROUND_SUMMARY');
        return true;
      } else if (atExit && !goalMet) {
        pushPopup(level.exit.x, level.exit.y, 'Complete Goal First', '#FBBF24');
        setStatusMessage('Complete the realm objective before entering the exit.');
      } else if (nextMoves >= level.moveLimit) {
        setWalkQueue([]);
        setGameOverReason('Move energy depleted before reaching the exit.');
        setGameState('GAME_OVER');
        return false;
      }

      return true;
    },
    [
      gameState,
      activeTab,
      player,
      level,
      twin,
      phase,
      collectedCount,
      bonusGemsCollected,
      pastryIndex,
      moves,
      sentinels,
      shields,
      snapshotIds,
      realmId,
      echoUsed,
      elapsedMs,
      activeStageNum,
      isCampaignMode,
      difficulty,
      profile,
      pushPopup,
    ]
  );

  useEffect(() => {
    if (walkQueue.length === 0 || gameState !== 'PLAYING' || activeTab !== 'play') return;
    const timer = window.setTimeout(() => {
      const nextCell = walkQueue[0];
      const dx = nextCell.x - player.x;
      const dy = nextCell.y - player.y;
      if (Math.abs(dx) + Math.abs(dy) !== 1) {
        setWalkQueue([]);
        return;
      }
      const moved = executeStep(dx, dy);
      if (moved) {
        setWalkQueue((q) => q.slice(1));
      } else {
        setWalkQueue([]);
      }
    }, 75);
    return () => window.clearTimeout(timer);
  }, [walkQueue, player, gameState, activeTab, executeStep]);

  const handleWalkTo = useCallback(
    (target: Coord) => {
      if (gameState !== 'PLAYING' || activeTab !== 'play') return;
      const path = findShortestPath(level.grid, player, target, {
        phase,
        canPassGate: collectedCount >= level.requiredCount,
        twinCols: twin ? level.cols : null,
      });
      if (path.length > 1) {
        setWalkQueue(path.slice(1));
      } else {
        synthAudio.playBlocked();
      }
    },
    [gameState, activeTab, level.grid, level.cols, level.requiredCount, player, twin, phase, collectedCount]
  );

  const handleManualStep = useCallback(
    (dx: number, dy: number) => {
      setWalkQueue([]);
      executeStep(dx, dy);
    },
    [executeStep]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || gameState !== 'PLAYING') return;
    setWalkQueue([]);
    const prev = history[history.length - 1];
    const collectedSet = new Set(prev.collectedIds);
    const bonusSet = new Set(prev.bonusGemIds);
    const shatteredSet = new Set(prev.shatteredGates);
    const padSet = new Set(prev.activatedPads);

    for (let y = 0; y < level.rows; y++) {
      for (let x = 0; x < level.cols; x++) {
        const f = level.grid[y][x].feature;
        if (f.kind === 'star-shard' || f.kind === 'pearl-bead') {
          f.collected = collectedSet.has(f.id);
        }
        if (f.kind === 'bonus-gem') {
          f.collected = bonusSet.has(f.id);
        }
        if (f.kind === 'pastry') {
          f.collected = collectedSet.has(f.item);
        }
        if (f.kind === 'bead-gate') {
          f.shattered = shatteredSet.has(`${x},${y}`);
        }
        if (f.kind === 'prism-pad') {
          f.activated = padSet.has(f.id);
        }
      }
    }

    setSentinels((cur) =>
      cur.map((s, idx) => ({
        ...s,
        index: prev.sentinelStates[idx]?.index ?? s.index,
        dir: prev.sentinelStates[idx]?.dir ?? s.dir,
      }))
    );
    setPlayer(prev.player);
    setTwin(prev.twin);
    setPhase(prev.phase);
    setMoves(prev.moves);
    setPastryIndex(prev.pastryIndex);
    setBonusGemsCollected(prev.bonusGemIds.length);
    setCollectedCount(prev.collectedIds.length + new Set(prev.activatedPads).size);
    setHistory((h) => h.slice(0, -1));
    synthAudio.playStep(realmId, prev.moves);
    setStatusMessage('Rewound 1 turn.');
  }, [history, gameState, level, realmId]);

  const handleEchoPulse = useCallback(() => {
    if (gameState !== 'PLAYING' || echoChargesLeft <= 0) return;
    let path = findShortestPath(level.grid, player, level.exit, {
      phase,
      canPassGate: collectedCount >= level.requiredCount,
      ignoreFeatures: collectedCount < level.requiredCount,
      twinCols: twin ? level.cols : null,
    });
    if (path.length === 0) {
      path = findShortestPath(level.grid, player, level.exit, { ignoreFeatures: true });
    }
    setEchoOrigin({ ...player });
    setEchoTimestamp(performance.now());
    setEchoPath(path);
    setEchoChargesLeft((c) => c - 1);
    setEchoUsed((u) => u + 1);
    synthAudio.playEchoPulse();
    setStatusMessage(`Echo sonar active (${echoChargesLeft - 1} charge left).`);
  }, [gameState, echoChargesLeft, level, player, twin, phase, collectedCount]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'play') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        handleManualStep(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        handleManualStep(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        handleManualStep(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        handleManualStep(1, 0);
      } else if (e.key === ' ') {
        e.preventDefault();
        handleEchoPulse();
      } else if (e.key === 'z' || e.key === 'Z' || e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'p' || e.key === 'P') {
        setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : s === 'PAUSED' ? 'PLAYING' : s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, handleManualStep, handleEchoPulse, handleUndo]);

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    synthAudio.setMuted(next);
  };

  const handleToggleModifier = (key: keyof LabModifiers) => {
    const next = { ...modifiers, [key]: !modifiers[key] };
    setModifiers(next);
    saveLabModifiers(next);
    startNewLevel(realmId, sizeKey, seed, next, isCampaignMode ? activeStageNum : null, difficulty);
  };

  const handleNextCampaignOrRealm = () => {
    if (isCampaignMode) {
      const nextNum = activeStageNum < CAMPAIGN_STAGES.length ? activeStageNum + 1 : 1;
      const nextStage = CAMPAIGN_STAGES[nextNum - 1];
      startNewLevel(
        nextStage.realmId,
        nextStage.sizeKey,
        `CAMPAIGN-${nextStage.stage}`,
        modifiers,
        nextStage.stage,
        difficulty
      );
    } else {
      const idx = REALM_LIST.findIndex((r) => r.id === realmId);
      const next = REALM_LIST[(idx + 1) % REALM_LIST.length];
      startNewLevel(next.id, sizeKey, createRandomSeed(), modifiers, null, difficulty);
    }
  };

  const formattedTime = `${String(Math.floor(elapsedMs / 60000)).padStart(2, '0')}:${String(
    Math.floor((elapsedMs % 60000) / 1000)
  ).padStart(2, '0')}`;

  const movesRemaining = Math.max(0, level.moveLimit - moves);
  const primaryObjectiveDone = collectedCount >= level.requiredCount;
  const activeCampaignMeta = CAMPAIGN_STAGES[Math.min(CAMPAIGN_STAGES.length - 1, activeStageNum - 1)];
  const effectiveModifiers: LabModifiers =
    difficulty === 'hardcore' ? { ...modifiers, sonarFog: true } : modifiers;

  return (
    <div className="min-h-screen flex flex-col bg-[#0B1026] text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="border-b border-slate-800/90 bg-[#0B1026]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-teal-300 transition-colors"
          >
            Prismweave Maze
          </button>

          <nav className="flex items-center gap-6 text-sm font-medium text-slate-300" aria-label="Primary">
            <button
              type="button"
              onClick={() => setActiveTab('play')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeTab === 'play' ? 'text-teal-300 underline decoration-teal-400 underline-offset-8' : ''
              }`}
            >
              Play
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('realms')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeTab === 'realms' ? 'text-teal-300 underline decoration-teal-400 underline-offset-8' : ''
              }`}
            >
              Realms
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('workshop')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeTab === 'workshop' ? 'text-teal-300 underline decoration-teal-400 underline-offset-8' : ''
              }`}
            >
              Workshop
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                activeTab === 'lab' ? 'text-teal-300 underline decoration-teal-400 underline-offset-8' : ''
              }`}
            >
              2030 Lab
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => startNewLevel(realmId, 'standard', getTodaySeed(), modifiers, null, difficulty)}
              className="rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
            >
              Daily Run
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {activeTab === 'play' && (
          <section className="mx-auto max-w-7xl px-6 py-5">
            {/* Unboxed Tabular HUD & Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm tabular-nums">
                <span className="font-display font-semibold text-white">
                  {isCampaignMode
                    ? `Stage ${activeStageNum}/10 · ${activeCampaignMeta.title}`
                    : `${currentRealm.name} · Endless`}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-mono text-rose-300 font-semibold">
                  <Shield className="w-3.5 h-3.5" />
                  {shields}
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span
                  className={`font-mono font-semibold ${
                    movesRemaining <= 12 ? 'text-amber-300' : 'text-slate-200'
                  }`}
                >
                  {movesRemaining} Moves Left
                </span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-sky-300 font-semibold">{profile.gems} Gems</span>
                <span className="text-slate-600" aria-hidden="true">·</span>
                <span className="font-mono text-slate-400">{formattedTime}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleEchoPulse}
                  disabled={echoChargesLeft <= 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 disabled:bg-slate-800 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
                >
                  <Radar className="w-3.5 h-3.5" />
                  Echo ({echoChargesLeft})
                </button>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A38] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Undo
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startNewLevel(
                      realmId,
                      sizeKey,
                      seed,
                      modifiers,
                      isCampaignMode ? activeStageNum : null,
                      difficulty
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A38] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Restart
                </button>
                <button
                  type="button"
                  onClick={() =>
                    startNewLevel(realmId, sizeKey, createRandomSeed(), modifiers, null, difficulty)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#131A38] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  New Map
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGameState((s) => (s === 'PLAYING' ? 'PAUSED' : s === 'PAUSED' ? 'PLAYING' : s))
                  }
                  className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#131A38] px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 transition-colors"
                  aria-label={gameState === 'PAUSED' ? 'Resume game' : 'Pause game'}
                >
                  {gameState === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-[#131A38] px-2.5 py-2 text-xs text-slate-200 hover:bg-slate-800 transition-colors"
                  aria-label={muted ? 'Unmute audio' : 'Mute audio'}
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
                <PWAInstallButton />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-7 lg:grid-cols-12 items-start">
              {/* Dominant Interactive Maze Canvas */}
              <div className="lg:col-span-8 relative flex flex-col items-center">
                <MazeCanvas
                  level={level}
                  player={player}
                  twin={twin}
                  sentinels={sentinels}
                  phase={phase}
                  moves={moves}
                  collectedCount={collectedCount}
                  pastryIndex={pastryIndex}
                  modifiers={effectiveModifiers}
                  echoOrigin={echoOrigin}
                  echoTimestamp={echoTimestamp}
                  echoPath={echoPath}
                  equippedSkin={profile.equippedSkin}
                  equippedTrail={profile.equippedTrail}
                  popups={popups}
                  onStepDirection={handleManualStep}
                  onWalkTo={handleWalkTo}
                />

                <p className="mt-3 text-xs text-slate-400 text-center">
                  Red diamonds patrol 1 tile per turn (dashed line shows next step) · Click tiles or use Arrow Keys / WASD
                </p>

                {gameState === 'PAUSED' && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#0B1026]/85 backdrop-blur-sm">
                    <div className="rounded-xl border border-slate-700 bg-[#131A38] p-6 text-center shadow-2xl max-w-xs w-full">
                      <h2 className="text-xl font-bold text-white">Game Paused</h2>
                      <p className="mt-2 text-sm text-slate-300">
                        Timer paused. Resume anytime or adjust difficulty.
                      </p>
                      <button
                        type="button"
                        onClick={() => setGameState('PLAYING')}
                        className="mt-5 w-full rounded-lg bg-teal-400 py-2.5 text-sm font-semibold text-slate-950 hover:bg-teal-300 transition-colors"
                      >
                        Resume Game
                      </button>
                    </div>
                  </div>
                )}

                {gameState === 'GAME_OVER' && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#0B1026]/90 backdrop-blur-sm p-4">
                    <div className="rounded-xl border border-rose-500/40 bg-[#131A38] p-7 text-center shadow-2xl max-w-sm w-full">
                      <p className="text-xs font-medium text-rose-300">Stage Failed</p>
                      <h2 className="mt-1 text-2xl font-bold text-white">{currentRealm.name}</h2>
                      <p className="mt-2 text-sm text-slate-300">{gameOverReason}</p>
                      <div className="mt-6 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            startNewLevel(
                              realmId,
                              sizeKey,
                              seed,
                              modifiers,
                              isCampaignMode ? activeStageNum : null,
                              difficulty
                            )
                          }
                          className="flex-1 rounded-lg bg-teal-400 py-2.5 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
                        >
                          Retry Stage
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {gameState === 'ROUND_SUMMARY' && (
                  <div className="absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-[#0B1026]/88 backdrop-blur-sm p-4">
                    <div className="rounded-xl border border-teal-400/40 bg-[#131A38] p-7 text-center shadow-2xl max-w-sm w-full">
                      <p className="text-xs font-medium text-teal-300">
                        {isCampaignMode ? `Stage ${activeStageNum} Complete` : 'Maze Cleared'}
                      </p>
                      <h2 className="mt-1 text-2xl font-bold text-white">{currentRealm.name}</h2>

                      <div className="mt-4 flex items-center justify-center gap-3 text-sm font-mono tabular-nums text-slate-200">
                        <span>{lastClearReward.stars} / 3 Stars</span>
                        <span aria-hidden="true">·</span>
                        <span>{moves} Moves</span>
                        <span aria-hidden="true">·</span>
                        <span>{formattedTime}</span>
                      </div>

                      <div className="mt-3 rounded-lg bg-[#0B1026] px-4 py-3 text-xs font-mono tabular-nums text-sky-300">
                        +{lastClearReward.gems} Lumina Gems · +{lastClearReward.score} Score
                      </div>

                      <div className="mt-6 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveTab('workshop')}
                          className="flex-1 rounded-lg border border-slate-700 bg-[#1A234A] py-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          Workshop
                        </button>
                        <button
                          type="button"
                          onClick={handleNextCampaignOrRealm}
                          className="flex-1 rounded-lg bg-teal-400 py-2.5 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
                        >
                          {isCampaignMode ? 'Next Stage' : 'Next Realm'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Quest & Challenge Controls */}
              <aside className="lg:col-span-4 space-y-5">
                <div className="rounded-xl border border-slate-800 bg-[#131A38] p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-teal-300">Mission & Difficulty</span>
                    <div className="inline-flex rounded-md bg-[#0B1026] p-0.5 border border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setDifficulty('standard');
                          startNewLevel(
                            realmId,
                            sizeKey,
                            seed,
                            modifiers,
                            isCampaignMode ? activeStageNum : null,
                            'standard'
                          );
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          difficulty === 'standard'
                            ? 'bg-[#1A234A] text-teal-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Standard
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDifficulty('hardcore');
                          startNewLevel(
                            realmId,
                            sizeKey,
                            seed,
                            modifiers,
                            isCampaignMode ? activeStageNum : null,
                            'hardcore'
                          );
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                          difficulty === 'hardcore'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Hardcore 1.5x
                      </button>
                    </div>
                  </div>

                  <p className="mt-2.5 text-sm text-slate-200 leading-relaxed">{statusMessage}</p>

                  <ul className="mt-4 space-y-2.5 pt-4 border-t border-slate-800 text-xs">
                    {level.requiredCount > 0 ? (
                      <li className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-slate-200">
                          {primaryObjectiveDone ? (
                            <Check className="w-4 h-4 text-teal-300" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-amber-300" />
                          )}
                          <span>{currentRealm.objectiveLabel}</span>
                        </span>
                        <span className="font-mono tabular-nums text-teal-300">
                          {collectedCount}/{level.requiredCount}
                        </span>
                      </li>
                    ) : (
                      <li className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-slate-200">
                          <Circle className="w-3.5 h-3.5 text-fuchsia-300" />
                          <span>{currentRealm.objectiveLabel}</span>
                        </span>
                        <span className="font-mono text-teal-300">
                          {phase === 0 ? 'Teal Open' : 'Lilac Open'}
                        </span>
                      </li>
                    )}

                    <li className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-slate-200">
                        <Circle className="w-3.5 h-3.5 text-rose-400" />
                        <span>Active Patrol Sentinels</span>
                      </span>
                      <span className="font-mono tabular-nums text-rose-300">
                        {sentinels.length}
                      </span>
                    </li>

                    {level.totalBonusGems > 0 && (
                      <li className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-2 text-slate-300">
                          <Circle className="w-3.5 h-3.5 text-sky-400" />
                          <span>Side-branch Gems (+25 ea)</span>
                        </span>
                        <span className="font-mono tabular-nums text-sky-300">
                          {bonusGemsCollected}/{level.totalBonusGems}
                        </span>
                      </li>
                    )}
                  </ul>

                  {realmId === 'patisserie-vault' && (
                    <div className="mt-4 pt-3 border-t border-slate-800">
                      <div className="text-xs text-slate-400 mb-1.5">4-Step Pastry Order</div>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
                        {PASTRY_ORDER.map((item, i) => (
                          <span
                            key={item}
                            className={
                              i < pastryIndex
                                ? 'text-teal-300 line-through'
                                : i === pastryIndex
                                  ? 'text-amber-300 font-semibold'
                                  : 'text-slate-500'
                            }
                          >
                            {i + 1}. {item}
                            {i < 3 ? ' ·' : ''}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Step Pad */}
                <div className="rounded-xl border border-slate-800 bg-[#131A38] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-400">Step Pad</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('workshop')}
                      className="text-xs font-medium text-teal-300 hover:text-teal-200 underline underline-offset-4"
                    >
                      Workshop ({profile.gems} Gems)
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2 max-w-[172px] mx-auto">
                    <div />
                    <button
                      type="button"
                      onClick={() => handleManualStep(0, -1)}
                      aria-label="Move up"
                      className="flex items-center justify-center rounded-lg border border-slate-700 bg-[#1A234A] h-11 hover:bg-slate-700 active:scale-95 transition"
                    >
                      <ArrowUp className="w-4 h-4 text-slate-100" />
                    </button>
                    <div />
                    <button
                      type="button"
                      onClick={() => handleManualStep(-1, 0)}
                      aria-label="Move left"
                      className="flex items-center justify-center rounded-lg border border-slate-700 bg-[#1A234A] h-11 hover:bg-slate-700 active:scale-95 transition"
                    >
                      <ArrowLeft className="w-4 h-4 text-slate-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleManualStep(0, 1)}
                      aria-label="Move down"
                      className="flex items-center justify-center rounded-lg border border-slate-700 bg-[#1A234A] h-11 hover:bg-slate-700 active:scale-95 transition"
                    >
                      <ArrowDown className="w-4 h-4 text-slate-100" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleManualStep(1, 0)}
                      aria-label="Move right"
                      className="flex items-center justify-center rounded-lg border border-slate-700 bg-[#1A234A] h-11 hover:bg-slate-700 active:scale-95 transition"
                    >
                      <ArrowRight className="w-4 h-4 text-slate-100" />
                    </button>
                  </div>
                </div>

                {/* Campaign Stage & Size Selector */}
                <div className="rounded-xl border border-slate-800 bg-[#131A38] p-5">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-medium text-slate-400">Campaign Stages</span>
                    <span className="text-xs font-mono text-slate-400">
                      Unlocked: {profile.campaignStage}/10
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {CAMPAIGN_STAGES.map((st) => {
                      const active = isCampaignMode && activeStageNum === st.stage;
                      return (
                        <button
                          key={st.stage}
                          type="button"
                          onClick={() =>
                            startNewLevel(
                              st.realmId,
                              st.sizeKey,
                              `CAMPAIGN-${st.stage}`,
                              modifiers,
                              st.stage,
                              difficulty
                            )
                          }
                          title={`${st.stage}. ${st.title}`}
                          className={`rounded-lg py-2 text-xs font-mono font-semibold border transition-colors ${
                            active
                              ? 'bg-teal-400 text-slate-950 border-teal-400'
                              : 'bg-[#0B1026] text-slate-300 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {st.stage}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-800">
                    <div className="text-xs font-medium text-slate-400 mb-2">Freeplay Grid Scale</div>
                    <div className="grid grid-cols-2 gap-2">
                      {(['compact', 'standard', 'large', 'grand'] as GridSizeKey[]).map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            startNewLevel(realmId, key, createRandomSeed(), modifiers, null, difficulty)
                          }
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium border transition-colors ${
                            !isCampaignMode && sizeKey === key
                              ? 'bg-[#1A234A] text-teal-300 border-teal-400/50'
                              : 'bg-[#0B1026] text-slate-300 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {GRID_DIMENSIONS[key].label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </aside>
            </div>
          </section>
        )}

        {activeTab === 'realms' && (
          <section className="mx-auto max-w-6xl px-6 py-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-teal-300">Pattern Worlds</p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-white">
                Five playable textile & capsule realms
              </h1>
              <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                Pick any pattern world below to jump straight into a tactical labyrinth with its own
                sentinels, custom mechanics, and audio scale.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {REALM_LIST.map((r) => (
                <article
                  key={r.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-800 bg-[#131A38] p-6"
                >
                  <div>
                    <RealmSwatchSvg realmId={r.id} className="w-full h-32" />
                    <div className="mt-4 text-xs text-teal-300">{r.mechanicTitle}</div>
                    <h2 className="mt-1 text-xl font-bold text-white">{r.name}</h2>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">{r.tagline}</p>
                    <p className="mt-3 text-xs text-slate-400 leading-relaxed">{r.mechanicSummary}</p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      Best: {profile.realms[r.id].bestMoves ? `${profile.realms[r.id].bestMoves} moves` : 'Unplayed'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        startNewLevel(r.id, 'standard', createRandomSeed(), modifiers, null, difficulty)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-teal-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-300 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Play Realm
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {activeTab === 'workshop' && (
          <WorkshopView
            profile={profile}
            onUnlockOrEquip={(kind, id, cost) =>
              setProfile((p) => unlockWorkshopItem(p, kind, id, cost))
            }
            onPlayRealm={(id) =>
              startNewLevel(id, 'standard', createRandomSeed(), modifiers, null, difficulty)
            }
            onResetProfile={() => setProfile(resetPlayerProfile())}
          />
        )}

        {activeTab === 'lab' && (
          <LabView
            modifiers={modifiers}
            onToggleModifier={handleToggleModifier}
            onLaunchRealm={(id) =>
              startNewLevel(id, 'standard', createRandomSeed(), modifiers, null, difficulty)
            }
          />
        )}
      </main>

      <OfflineIndicator />
    </div>
  );
}
