import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchLeaderboard,
  isFirebaseConfigured,
  readSavedPlayerName,
  submitLeaderboardScore,
} from './game/leaderboard';
import {
  MILESTONES,
  SNOWGLOBE_THEMES,
  findNewlyUnlockedMilestones,
  readSelectedTheme,
  readUnlockedMilestones,
  saveSelectedTheme,
  saveUnlockedMilestones,
} from './game/progression';
import {
  RING_COUNT,
  RingTossSimulation,
  getCountdownDurationMs,
  getEndlessWaveConfig,
} from './game/ringTossEngine';
import {
  playBossDefeatSound,
  playBossHitSound,
  playBossIntroSound,
  playBounceTinkSound,
  playCoalClearSound,
  playGrinchFoiledSound,
  playGrinchSneakSound,
  playGrinchStealSound,
  playHookSound,
  playJetSound,
  playMilestoneSound,
  playPopOffSound,
  playPowerUpSound,
  playSantaBonusSound,
  playSleighBellsSound,
  playTickSound,
  playTimeUpSound,
  playVictorySound,
  playWaveClearSound,
  playWindGustSound,
} from './game/sound';

const DEFAULT_CHALLENGES = {
  endless: true,
  countdown: true,
  thirdPole: true,
  hardMode: true,
  santa: true,
  grinch: true,
  gifts: true,
  wind: false,
  boss: false,
};

function getModeSuffix(challenges) {
  if (challenges.endless) return 'endless_v1';
  const c = challenges.countdown ? 1 : 0;
  const p = challenges.thirdPole ? 1 : 0;
  const h = challenges.hardMode ? 1 : 0;
  const s = challenges.santa ? 1 : 0;
  const g = challenges.grinch ? 1 : 0;
  const f = challenges.gifts ? 1 : 0;
  const w = challenges.wind ? 1 : 0;
  const b = challenges.boss ? 1 : 0;
  return `c${c}_p${p}_h${h}_s${s}_g${g}_f${f}_w${w}_b${b}`;
}

function readStoredNumber(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function saveStoredNumber(key, val) {
  try {
    window.localStorage.setItem(key, String(Math.round(val)));
  } catch {
    // Ignore storage errors in private browsing
  }
}

function readBestScore(challenges) {
  return readStoredNumber(`snowglobe_ringtoss_score_${getModeSuffix(challenges)}`);
}

function saveBestScore(challenges, score) {
  saveStoredNumber(`snowglobe_ringtoss_score_${getModeSuffix(challenges)}`, score);
}

function readBestWave() {
  return readStoredNumber('snowglobe_ringtoss_endless_best_wave');
}

function saveBestWave(wave) {
  saveStoredNumber('snowglobe_ringtoss_endless_best_wave', wave);
}

function formatTime(ms) {
  const totalTenths = Math.floor(Math.max(0, ms) / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60);
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return `${mm}:${ss}.${tenths}`;
}

export default function App() {
  const canvasRef = useRef(null);
  const simRef = useRef(null);
  const hudPillRef = useRef(null);
  const timerTextRef = useRef(null);
  const powerUpBarRef = useRef(null);
  const mutedRef = useRef(false);
  const challengesRef = useRef(DEFAULT_CHALLENGES);
  const holdIntervalsRef = useRef({ left: null, right: null });

  const [needsDevicePermission, setNeedsDevicePermission] = useState(
    typeof DeviceMotionEvent !== 'undefined' &&
      typeof DeviceMotionEvent.requestPermission === 'function'
  );
  const [motionError, setMotionError] = useState(null);
  const [gameEnabled, setGameEnabled] = useState(true);
  const [muted, setMuted] = useState(false);
  const [challenges, setChallenges] = useState(DEFAULT_CHALLENGES);

  const [round, setRound] = useState(() => ({
    wave: 1,
    endless: DEFAULT_CHALLENGES.endless,
    totalRingsStacked: 0,
    hookedCount: 0,
    score: 0,
    santaCatches: 0,
    grinchesFoiled: 0,
    grinchSteals: 0,
    giftsCollected: 0,
    bossesDefeated: 0,
    bossActive: false,
    started: false,
    elapsedMs: 0,
    remainingMs: getCountdownDurationMs(DEFAULT_CHALLENGES),
    combo: 0,
    bestCombo: 0,
    won: false,
    lost: false,
    jetCount: 0,
    poppedCount: 0,
  }));
  const [showEndCard, setShowEndCard] = useState(false);
  const [activePowerUp, setActivePowerUp] = useState(null);
  const [isNewBest, setIsNewBest] = useState(false);
  const [bestScore, setBestScore] = useState(() => readBestScore(DEFAULT_CHALLENGES));
  const [bestWave, setBestWave] = useState(() => readBestWave());
  const [pressedJets, setPressedJets] = useState({ left: false, right: false });

  // Global Leaderboard & Progression Hub state
  const [playerName, setPlayerName] = useState(() => readSavedPlayerName());
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [hubTab, setHubTab] = useState('board'); // 'board' | 'milestones' | 'themes'
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState(null);
  const [isGlobalBoard, setIsGlobalBoard] = useState(() => isFirebaseConfigured());
  const [submittingScore, setSubmittingScore] = useState(false);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [lastSubmittedId, setLastSubmittedId] = useState(null);

  const [unlockedMilestones, setUnlockedMilestones] = useState(() => readUnlockedMilestones());
  const [selectedTheme, setSelectedTheme] = useState(() => readSelectedTheme());
  const [milestoneToast, setMilestoneToast] = useState(null);
  const [hasUnseenUnlock, setHasUnseenUnlock] = useState(false);

  const unlockedRef = useRef(unlockedMilestones);
  const selectedThemeRef = useRef(selectedTheme);
  const toastTimerRef = useRef(null);

  const deviceMotion = useRef({
    shakenInXDirection: 0,
    shakenInYDirection: 0,
    shakenInZDirection: 0,
    tiltedInXDirection: 0,
    hasOrientationTilt: false,
    deviceLastGravityXValue: 0,
    deviceLastGravityYValue: 0,
    deviceLastGravityZValue: 0,
    gravityInitialized: false,
  });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    challengesRef.current = challenges;
  }, [challenges]);

  useEffect(() => {
    unlockedRef.current = unlockedMilestones;
  }, [unlockedMilestones]);

  useEffect(() => {
    selectedThemeRef.current = selectedTheme;
  }, [selectedTheme]);

  const handleDeviceMotion = useCallback((event) => {
    const accelWithGravity = event.accelerationIncludingGravity;
    const cleanAccel = event.acceleration;
    const motion = deviceMotion.current;

    let ax = 0;
    let ay = 0;
    let az = 0;

    // Always track gravity delta as a reliable fallback
    let gravDx = 0;
    let gravDy = 0;
    let gravDz = 0;
    const hasGravity =
      accelWithGravity &&
      (accelWithGravity.x !== null ||
        accelWithGravity.y !== null ||
        accelWithGravity.z !== null);

    if (hasGravity) {
      const gx = accelWithGravity.x || 0;
      const gy = accelWithGravity.y || 0;
      const gz = accelWithGravity.z || 0;
      if (!motion.gravityInitialized) {
        motion.deviceLastGravityXValue = gx;
        motion.deviceLastGravityYValue = gy;
        motion.deviceLastGravityZValue = gz;
        motion.gravityInitialized = true;
      } else {
        gravDx = gx - motion.deviceLastGravityXValue;
        gravDy = gy - motion.deviceLastGravityYValue;
        gravDz = gz - motion.deviceLastGravityZValue;
        motion.deviceLastGravityXValue = gx;
        motion.deviceLastGravityYValue = gy;
        motion.deviceLastGravityZValue = gz;
      }
    }

    const hasClean =
      cleanAccel &&
      ((cleanAccel.x !== null && cleanAccel.x !== 0) ||
        (cleanAccel.y !== null && cleanAccel.y !== 0) ||
        (cleanAccel.z !== null && cleanAccel.z !== 0));

    if (hasClean) {
      ax = cleanAccel.x || 0;
      ay = cleanAccel.y || 0;
      az = cleanAccel.z || 0;
    } else if (hasGravity) {
      ax = gravDx;
      ay = gravDy;
      az = gravDz;
    }

    // Preserve peak shake acceleration between animation frames
    const newMag = Math.hypot(ax, ay, az * 0.7);
    const curMag = Math.hypot(
      motion.shakenInXDirection,
      motion.shakenInYDirection,
      motion.shakenInZDirection * 0.7
    );
    if (newMag > curMag) {
      motion.shakenInXDirection = ax;
      motion.shakenInYDirection = ay;
      motion.shakenInZDirection = az;
    }

    // Fallback tilt if deviceorientation hasn't provided standardized gamma
    if (!motion.hasOrientationTilt && accelWithGravity && accelWithGravity.x !== null) {
      motion.tiltedInXDirection = Math.max(-1, Math.min(1, -accelWithGravity.x / 9.8));
    }
  }, []);

  const handleDeviceOrientation = useCallback((event) => {
    if (event.gamma === null || event.gamma === undefined) return;
    const motion = deviceMotion.current;
    motion.hasOrientationTilt = true;
    // Standardized across iOS & Android: tilting right gives positive gamma
    motion.tiltedInXDirection = Math.max(-1, Math.min(1, event.gamma / 42));
  }, []);

  const handleEnableMotion = async () => {
    setMotionError(null);
    if (typeof window !== 'undefined' && window.isSecureContext === false) {
      setMotionError('Motion sensors require HTTPS on mobile');
      return;
    }
    try {
      // Trigger permission requests synchronously inside the user gesture
      const motionPromise =
        typeof DeviceMotionEvent !== 'undefined' &&
        typeof DeviceMotionEvent.requestPermission === 'function'
          ? DeviceMotionEvent.requestPermission()
          : Promise.resolve('granted');

      const orientPromise =
        typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function'
          ? DeviceOrientationEvent.requestPermission().catch(() => 'denied')
          : Promise.resolve('granted');

      const [motionPerm] = await Promise.all([motionPromise, orientPromise]);
      if (motionPerm === 'granted') {
        setNeedsDevicePermission(false);
        // Re-bind listeners after iOS grants permission so events start flowing immediately
        window.removeEventListener('devicemotion', handleDeviceMotion);
        window.addEventListener('devicemotion', handleDeviceMotion);
        window.removeEventListener('deviceorientation', handleDeviceOrientation);
        window.addEventListener('deviceorientation', handleDeviceOrientation);
      } else {
        setMotionError('Motion permission was denied');
      }
    } catch (err) {
      console.error('Motion permission denied:', err);
      setMotionError('Enable motion in Safari settings or use HTTPS');
    }
  };

  const handleReset = useCallback(() => {
    simRef.current?.resetGame();
    setShowEndCard(false);
    setIsNewBest(false);
    setScoreSubmitted(false);
    setSubmitError(null);
    setSubmittingScore(false);
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    const result = await fetchLeaderboard(15);
    setLeaderboardEntries(result.entries);
    setIsGlobalBoard(result.isGlobal);
    setLeaderboardError(result.error);
    setLeaderboardLoading(false);
  }, []);

  const handleOpenLeaderboard = useCallback(
    (tab = 'board') => {
      setHubTab(tab);
      setShowLeaderboard(true);
      setHasUnseenUnlock(false);
      if (tab === 'board') {
        loadLeaderboard();
      }
    },
    [loadLeaderboard]
  );

  const handleSelectTheme = useCallback((themeId) => {
    setSelectedTheme(themeId);
    saveSelectedTheme(themeId);
    simRef.current?.setTheme(themeId);
  }, []);

  const handleSubmitScore = async (e) => {
    e.preventDefault();
    if (submittingScore || scoreSubmitted) return;
    setSubmittingScore(true);
    setSubmitError(null);

    const res = await submitLeaderboardScore({
      name: playerName,
      score: round.score,
      wave: round.wave,
      rings: round.totalRingsStacked || round.hookedCount,
    });

    setSubmittingScore(false);
    if (res.ok) {
      setScoreSubmitted(true);
      setIsGlobalBoard(res.isGlobal);
      setLastSubmittedId(res.entry?.id || null);
    } else {
      setSubmitError(res.error || 'Could not save score.');
    }
  };

  const handleToggleChallenge = useCallback((key) => {
    setChallenges((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      challengesRef.current = next;
      simRef.current?.setChallenges(next);
      setBestScore(readBestScore(next));
      setShowEndCard(false);
      setIsNewBest(false);
      setScoreSubmitted(false);
      setSubmitError(null);
      return next;
    });
  }, []);

  const handleToggleMode = useCallback(() => {
    setGameEnabled((prev) => {
      const next = !prev;
      simRef.current?.setGameEnabled(next);
      if (next) {
        setShowEndCard(false);
        setIsNewBest(false);
      }
      return next;
    });
  }, []);

  const triggerJet = useCallback((side, power = 1.0) => {
    if (simRef.current?.lost) return;
    simRef.current?.fireJet(side, power);
    playJetSound(mutedRef.current);
  }, []);

  const stopJetHold = useCallback((side) => {
    if (holdIntervalsRef.current[side]) {
      clearInterval(holdIntervalsRef.current[side]);
      holdIntervalsRef.current[side] = null;
    }
    setPressedJets((prev) => (prev[side] ? { ...prev, [side]: false } : prev));
  }, []);

  const startJetHold = useCallback(
    (side) => {
      if (simRef.current?.lost) return;
      setPressedJets((prev) => (prev[side] ? prev : { ...prev, [side]: true }));
      triggerJet(side, 1.0);
      if (holdIntervalsRef.current[side]) {
        clearInterval(holdIntervalsRef.current[side]);
      }
      holdIntervalsRef.current[side] = setInterval(() => {
        if (simRef.current?.lost) {
          stopJetHold(side);
          return;
        }
        triggerJet(side, 0.78);
      }, 210);
    },
    [stopJetHold, triggerJet]
  );

  // Main Canvas simulation & accelerometer setup
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const holdIntervals = holdIntervalsRef.current;

    const recordVictoryScore = (score) => {
      const activeChallenges = challengesRef.current;
      setBestScore((prevBest) => {
        if (score > 0 && (prevBest === null || score > prevBest)) {
          saveBestScore(activeChallenges, score);
          setIsNewBest(true);
          return score;
        }
        setIsNewBest(false);
        return prevBest;
      });
    };

    const checkMilestones = (snap) => {
      const prevIds = unlockedRef.current;
      const newlyUnlocked = findNewlyUnlockedMilestones(snap, prevIds);
      if (newlyUnlocked.length === 0) return;

      const nextIds = [...prevIds, ...newlyUnlocked.map((m) => m.id)];
      unlockedRef.current = nextIds;
      saveUnlockedMilestones(nextIds);
      setUnlockedMilestones(nextIds);
      setHasUnseenUnlock(true);
      playMilestoneSound(mutedRef.current);

      // Check if this unlock crossed a Snowglobe Theme unlock threshold!
      const unlockedTheme = SNOWGLOBE_THEMES.find(
        (t) => t.requiredMilestones > prevIds.length && t.requiredMilestones <= nextIds.length
      );

      const first = newlyUnlocked[0];
      setMilestoneToast({
        icon: first.icon,
        title:
          newlyUnlocked.length > 1
            ? `${first.title} (+${newlyUnlocked.length - 1} more)`
            : first.title,
        themeUnlockedName: unlockedTheme ? `${unlockedTheme.icon} ${unlockedTheme.name}` : null,
      });

      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setMilestoneToast(null);
      }, 3600);
    };

    const sim = new RingTossSimulation(
      canvas,
      challengesRef.current,
      {
        onProgress: (snap) => {
          setRound(snap);
        },
        onTimerTick: (displayMs, urgent, powerUpRatio) => {
          if (timerTextRef.current) {
            timerTextRef.current.textContent = formatTime(displayMs);
            timerTextRef.current.classList.toggle('is-urgent', urgent);
          }
          if (hudPillRef.current) {
            hudPillRef.current.classList.toggle('is-urgent', urgent);
          }
          if (powerUpBarRef.current) {
            powerUpBarRef.current.style.transform = `scaleX(${powerUpRatio || 0})`;
          }
        },
        onPowerUpChange: (powerUp) => {
          setActivePowerUp(powerUp);
        },
        onGiftCollected: (info) => {
          setRound(info);
          playPowerUpSound(info.powerUpType, mutedRef.current);
          checkMilestones(info);
        },
        onWaveClear: (snap) => {
          setRound(snap);
          playWaveClearSound(snap.wave, mutedRef.current);
          checkMilestones(snap);
          setBestWave((prev) => {
            if (prev === null || snap.wave > prev) {
              saveBestWave(snap.wave);
              return snap.wave;
            }
            return prev;
          });
        },
        onWindGust: () => {
          playWindGustSound(mutedRef.current);
        },
        onBossIntro: (snap) => {
          setRound(snap);
          playBossIntroSound(mutedRef.current);
        },
        onBossHit: (info) => {
          setRound(info);
          playBossHitSound(info.bossHp, mutedRef.current);
        },
        onBossDefeat: (snap) => {
          setRound(snap);
          playBossDefeatSound(mutedRef.current);
          checkMilestones(snap);
        },
        onCoalClear: (snap) => {
          setRound(snap);
          playCoalClearSound(mutedRef.current);
          checkMilestones(snap);
        },
        onRingHooked: (info) => {
          setRound(info);
          playHookSound(info.hookedCount, mutedRef.current, info.isGolden);
          checkMilestones(info);

          if (info.won) {
            setShowEndCard(true);
            playVictorySound(mutedRef.current);
            recordVictoryScore(info.score);
          }
        },
        onSantaApproach: () => {
          playSleighBellsSound(mutedRef.current);
        },
        onSantaCatch: (info) => {
          setRound(info);
          playSantaBonusSound(mutedRef.current);
          checkMilestones(info);

          if (info.won) {
            setShowEndCard(true);
            playVictorySound(mutedRef.current);
            recordVictoryScore(info.score);
          }
        },
        onGrinchSneak: () => {
          playGrinchSneakSound(mutedRef.current);
        },
        onGrinchFoiled: (snap) => {
          setRound(snap);
          playGrinchFoiledSound(mutedRef.current);
          checkMilestones(snap);
        },
        onGrinchSteal: (snap) => {
          setRound(snap);
          playGrinchStealSound(mutedRef.current);
        },
        onRingPopped: (snap) => {
          setRound(snap);
          playPopOffSound(mutedRef.current);
        },
        onBounceMismatch: () => {
          playBounceTinkSound(mutedRef.current);
        },
        onCountdownTick: () => {
          playTickSound(mutedRef.current);
        },
        onTimeUp: (snap) => {
          setRound(snap);
          setShowEndCard(true);
          checkMilestones(snap);
          playTimeUpSound(mutedRef.current);
          if (challengesRef.current.endless) {
            recordVictoryScore(snap.score);
            setBestWave((prev) => {
              if (prev === null || snap.wave > prev) {
                saveBestWave(snap.wave);
                return snap.wave;
              }
              return prev;
            });
          } else {
            setIsNewBest(false);
          }
        },
      },
      selectedThemeRef.current
    );
    simRef.current = sim;

    const handleResize = () => {
      sim.resize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', handleResize);

    window.addEventListener('devicemotion', handleDeviceMotion);
    window.addEventListener('deviceorientation', handleDeviceOrientation);

    let rafId = 0;
    let lastTimestamp = performance.now();

    const loop = (now) => {
      const dtSeconds = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      sim.step(dtSeconds, deviceMotion.current);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('devicemotion', handleDeviceMotion);
      window.removeEventListener('deviceorientation', handleDeviceOrientation);
      if (holdIntervals.left) clearInterval(holdIntervals.left);
      if (holdIntervals.right) clearInterval(holdIntervals.right);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [handleDeviceMotion, handleDeviceOrientation]);

  // Keyboard controls for desktop play
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return;
      if (e.repeat) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyZ') {
        e.preventDefault();
        startJetHold('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'Slash') {
        e.preventDefault();
        startJetHold('right');
      } else if (e.code === 'Space') {
        e.preventDefault();
        if (!simRef.current?.lost) {
          simRef.current?.triggerShakeBurst();
          playJetSound(mutedRef.current);
          setPressedJets({ left: true, right: true });
        }
      } else if (e.code === 'KeyR' && gameEnabled) {
        e.preventDefault();
        handleReset();
      }
    };

    const handleKeyUp = (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyZ') {
        stopJetHold('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'Slash') {
        stopJetHold('right');
      } else if (e.code === 'Space') {
        setPressedJets({ left: false, right: false });
      }
    };

    const handleBlur = () => {
      stopJetHold('left');
      stopJetHold('right');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [gameEnabled, handleReset, startJetHold, stopJetHold]);

  const isUrgent =
    (challenges.endless || challenges.countdown) &&
    round.started &&
    !round.won &&
    !round.lost &&
    round.remainingMs <= 10000;

  const displayTimeMs =
    challenges.endless || challenges.countdown ? round.remainingMs : round.elapsedMs;

  const waveCfg = challenges.endless ? getEndlessWaveConfig(round.wave) : null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="snowglobe-canvas"
        onPointerDown={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          simRef.current?.tryCollectGiftAt(e.clientX - rect.left, e.clientY - rect.top);
        }}
      />

      {/* Top HUD Header + Challenge Toggles */}
      <header className="hud-header">
        <div className="hud-top">
          {gameEnabled ? (
            <div
              ref={hudPillRef}
              className={`hud-pill${isUrgent ? ' is-urgent' : ''}`}
              aria-live="polite"
            >
              {challenges.endless && (
                <>
                  <span className="hud-stat">
                    <span className="hud-stat-value hud-wave">W{round.wave}</span>
                  </span>
                  <span className="hud-divider" aria-hidden="true" />
                </>
              )}
              <span className="hud-stat">
                <span className="hud-stat-label">Rings</span>
                <span className="hud-stat-value">
                  {round.hookedCount}/{RING_COUNT}
                </span>
              </span>
              <span className="hud-divider" aria-hidden="true" />
              <span className="hud-stat">
                <span className="hud-stat-label">Pts</span>
                <span className="hud-stat-value hud-score">{round.score}</span>
              </span>
              <span className="hud-divider" aria-hidden="true" />
              <span className="hud-stat">
                <span className="hud-stat-label">
                  {challenges.endless || challenges.countdown ? 'Left' : 'Time'}
                </span>
                <span
                  ref={timerTextRef}
                  className={`hud-stat-value${isUrgent ? ' is-urgent' : ''}`}
                >
                  {formatTime(displayTimeMs)}
                </span>
              </span>
              {bestScore !== null && (
                <>
                  <span className="hud-divider hud-best-wrap" aria-hidden="true" />
                  <span className="hud-stat hud-best-wrap">
                    <span className="hud-stat-label">Best</span>
                    <span className="hud-stat-value hud-best">{bestScore}</span>
                  </span>
                </>
              )}
            </div>
          ) : (
            <div className="hud-pill">
              <span className="hud-stat">Snowglobe Mode</span>
            </div>
          )}

          <div className="hud-actions">
            {gameEnabled && (
              <>
                <button
                  type="button"
                  className="hud-icon-btn icon-only hub-btn"
                  onClick={() => handleOpenLeaderboard('board')}
                  aria-label="Open Leaderboard, Milestones, and Themes"
                  title="Leaderboard, Milestones & Themes"
                >
                  🏆
                  {hasUnseenUnlock && <span className="hud-notify-dot" aria-hidden="true" />}
                </button>
                <button
                  type="button"
                  className="hud-icon-btn"
                  onClick={handleReset}
                  aria-label="Reset rings"
                  title="Reset rings (R)"
                >
                  ↺<span className="hide-mobile"> Reset</span>
                </button>
              </>
            )}
            <button
              type="button"
              className="hud-icon-btn icon-only"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
              title={muted ? 'Unmute sounds' : 'Mute sounds'}
            >
              {muted ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              className="hud-icon-btn"
              onClick={handleToggleMode}
              title={gameEnabled ? 'Switch to zen snowglobe' : 'Play Ring Toss game'}
            >
              {gameEnabled ? 'Zen' : 'Play Game'}
            </button>
          </div>
        </div>

        {/* Challenge Modifier Toggles / Endless Wave Strip */}
        {gameEnabled && (
          <div className="challenge-bar" role="group" aria-label="Game modes and challenges">
            <button
              type="button"
              className={`challenge-chip chip-endless${challenges.endless ? ' is-active' : ''}`}
              aria-pressed={challenges.endless}
              onClick={() => handleToggleChallenge('endless')}
              title={
                challenges.endless
                  ? 'Endless Streak ON — tap to switch to Custom challenges'
                  : 'Play Endless Snowglobe Streak (escalating waves!)'
              }
            >
              ∞ Endless
            </button>

            {challenges.endless ? (
              <div className="wave-status-pill">
                <span>{waveCfg.boss ? `👑 Boss W${round.wave}` : `Wave ${round.wave}`}</span>
                <span className="wave-icons" aria-label="Active wave modifiers">
                  🎅🎁
                  {waveCfg.thirdPole ? '🎩' : ''}
                  {waveCfg.grinch ? '😈' : ''}
                  {waveCfg.wind ? '🌬️' : ''}
                  {waveCfg.hardMode ? '🔥' : ''}
                  {waveCfg.boss ? '👑' : ''}
                </span>
                {bestWave !== null && <span className="wave-best">Best W{bestWave}</span>}
              </div>
            ) : (
              <>
                <button
                  type="button"
                  className={`challenge-chip chip-countdown${challenges.countdown ? ' is-active' : ''}`}
                  aria-pressed={challenges.countdown}
                  onClick={() => handleToggleChallenge('countdown')}
                  title="Countdown Rush: beat the clock (+4s per ring, +1s combo bonus)"
                >
                  ⏱ Clock
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-pole${challenges.thirdPole ? ' is-active' : ''}`}
                  aria-pressed={challenges.thirdPole}
                  onClick={() => handleToggleChallenge('thirdPole')}
                  title="3rd Pole: land the 2 Golden Rings on the Snowman's Top-Hat Peg"
                >
                  🎩 3rd Pole
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-hard${challenges.hardMode ? ' is-active' : ''}`}
                  aria-pressed={challenges.hardMode}
                  onClick={() => handleToggleChallenge('hardMode')}
                  title="Hard Mode: blasting a stacked peg or shaking too hard pops the top ring off!"
                >
                  🔥 Hard
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-wind${challenges.wind ? ' is-active' : ''}`}
                  aria-pressed={challenges.wind}
                  onClick={() => handleToggleChallenge('wind')}
                  title="Blizzard Crosswinds: periodic gusts sweep rings left or right!"
                >
                  🌬️ Wind
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-santa${challenges.santa ? ' is-active' : ''}`}
                  aria-pressed={challenges.santa}
                  onClick={() => handleToggleChallenge('santa')}
                  title="Santa Fly-By: land a ring on Santa's sleigh for +500/+750 bonus points & +6s!"
                >
                  🎅 Santa
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-grinch${challenges.grinch ? ' is-active' : ''}`}
                  aria-pressed={challenges.grinch}
                  onClick={() => handleToggleChallenge('grinch')}
                  title="Sneaky Grinch: blast jets or shake to shoo him away before he swipes a stacked ring (+250 bonus)!"
                >
                  😈 Grinch
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-gifts${challenges.gifts ? ' is-active' : ''}`}
                  aria-pressed={challenges.gifts}
                  onClick={() => handleToggleChallenge('gifts')}
                  title="Gift Power-Ups: tap or bump floating presents for Time Freeze, Candy Magnet, or Mega Jets!"
                >
                  🎁 Gifts
                </button>
                <button
                  type="button"
                  className={`challenge-chip chip-boss${challenges.boss ? ' is-active' : ''}`}
                  aria-pressed={challenges.boss}
                  onClick={() => handleToggleChallenge('boss')}
                  title="Grinch & Max Boss Sleigh: bonk him 3× with rings for +2000 & +18s while clearing Lumps of Coal!"
                >
                  👑 Boss
                </button>
              </>
            )}
          </div>
        )}

        {/* Active Power-Up Banner (zero-re-render GPU transform progress bar) */}
        {gameEnabled && activePowerUp && (
          <div
            className="powerup-pill"
            style={{ borderColor: activePowerUp.color }}
            aria-live="polite"
          >
            <span className="powerup-label" style={{ color: activePowerUp.color }}>
              {activePowerUp.label}
            </span>
            <span className="powerup-track">
              <span
                ref={powerUpBarRef}
                className="powerup-fill"
                style={{ backgroundColor: activePowerUp.color }}
              />
            </span>
          </div>
        )}
        {/* Milestone Unlocked Toast (non-blocking, auto-fades) */}
        {gameEnabled && milestoneToast && (
          <div className="milestone-toast" role="status" aria-live="polite">
            <span className="milestone-toast-main">
              {milestoneToast.icon} Milestone: {milestoneToast.title}!
            </span>
            {milestoneToast.themeUnlockedName && (
              <span className="milestone-toast-sub">
                🎨 Theme Unlocked: {milestoneToast.themeUnlockedName}
              </span>
            )}
          </div>
        )}
      </header>

      {/* Victory / Endless Summary / Time's Up Overlay */}
      {gameEnabled && showEndCard && (round.won || round.lost) && (
        <section
          className={`victory-card${round.lost && !challenges.endless ? ' is-loss' : ''}`}
          role="dialog"
          aria-label={round.won ? 'Round complete' : 'Run finished'}
        >
          {isNewBest && (
            <span className="victory-badge">
              {challenges.endless ? 'New Endless Record!' : 'New High Score!'}
            </span>
          )}
          {round.lost && !isNewBest && (
            <span className="victory-badge is-loss">
              {challenges.endless ? 'Blizzard Settled' : 'Countdown Over'}
            </span>
          )}

          <h2 className="victory-title">
            {challenges.endless
              ? `Wave ${round.wave} Reached!`
              : round.won
                ? `All ${RING_COUNT} Rings Stacked!`
                : "Time's Up!"}
          </h2>

          {(round.santaCatches > 0 ||
            round.grinchesFoiled > 0 ||
            round.giftsCollected > 0 ||
            round.bossesDefeated > 0) && (
            <p className="victory-subtitle">
              {[
                round.bossesDefeated > 0 ? `👑 Boss ×${round.bossesDefeated}` : '',
                round.santaCatches > 0 ? `🎅 Santa ×${round.santaCatches}` : '',
                round.grinchesFoiled > 0 ? `😈 Foiled ×${round.grinchesFoiled}` : '',
                round.giftsCollected > 0 ? `🎁 Gifts ×${round.giftsCollected}` : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
          {round.lost &&
            !challenges.endless &&
            round.santaCatches === 0 &&
            round.grinchesFoiled === 0 &&
            round.giftsCollected === 0 && (
              <p className="victory-subtitle">
                You stacked {round.hookedCount} of {RING_COUNT} rings before the blizzard settled.
              </p>
            )}

          <div className="victory-stats">
            <div>
              <span className="victory-stat-num hud-best">{round.score}</span>
              <span className="victory-stat-lbl">Score</span>
            </div>
            {challenges.endless ? (
              <>
                <div>
                  <span className="victory-stat-num hud-wave">W{round.wave}</span>
                  <span className="victory-stat-lbl">
                    {bestWave ? `Best W${bestWave}` : 'Wave'}
                  </span>
                </div>
                <div>
                  <span className="victory-stat-num">{round.totalRingsStacked}</span>
                  <span className="victory-stat-lbl">Rings</span>
                </div>
              </>
            ) : round.won ? (
              <>
                <div>
                  <span className="victory-stat-num">{formatTime(round.elapsedMs)}</span>
                  <span className="victory-stat-lbl">Time</span>
                </div>
                {challenges.countdown && (
                  <div>
                    <span className="victory-stat-num" style={{ color: '#69db7c' }}>
                      {formatTime(round.remainingMs)}
                    </span>
                    <span className="victory-stat-lbl">Left</span>
                  </div>
                )}
                {challenges.hardMode && (
                  <div>
                    <span className="victory-stat-num" style={{ color: '#ff8787' }}>
                      {round.poppedCount}
                    </span>
                    <span className="victory-stat-lbl">Pop-Offs</span>
                  </div>
                )}
              </>
            ) : (
              <>
                <div>
                  <span className="victory-stat-num">
                    {round.hookedCount}/{RING_COUNT}
                  </span>
                  <span className="victory-stat-lbl">Rings</span>
                </div>
                <div>
                  <span className="victory-stat-num">{round.jetCount}</span>
                  <span className="victory-stat-lbl">Pumps</span>
                </div>
              </>
            )}
          </div>

          {/* Score Submission Form (Name + auto-captured Wave & Score) */}
          {round.score > 0 && (
            <div className="score-submit-wrap">
              {scoreSubmitted ? (
                <div className="score-submitted-row">
                  <span className="score-submitted-msg">
                    ✓ Saved to {isGlobalBoard ? 'Global' : 'Local'} Board!
                  </span>
                  <button
                    type="button"
                    className="score-view-btn"
                    onClick={() => handleOpenLeaderboard('board')}
                  >
                    View 🏆
                  </button>
                </div>
              ) : (
                <form className="score-submit-form" onSubmit={handleSubmitScore}>
                  <input
                    type="text"
                    className="score-name-input"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    placeholder="Enter your name..."
                    maxLength={16}
                    autoComplete="nickname"
                    aria-label="Player name for leaderboard"
                  />
                  <button
                    type="submit"
                    className="score-save-btn"
                    disabled={submittingScore || !playerName.trim()}
                  >
                    {submittingScore ? '...' : 'Save'}
                  </button>
                </form>
              )}
              {submitError && <div className="score-submit-error">{submitError}</div>}
            </div>
          )}

          <div className="victory-actions">
            <button type="button" className="btn-primary" onClick={handleReset}>
              {challenges.endless || round.won ? 'Play Again' : 'Try Again'}
            </button>
            {round.won && (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setShowEndCard(false)}
              >
                Admire
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3-Tab Hub Modal: Global Leaderboard | Milestones | Themes */}
      {showLeaderboard && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={() => setShowLeaderboard(false)}
        >
          <section
            className="leaderboard-card"
            role="dialog"
            aria-label="Leaderboard, Milestones, and Themes"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="leaderboard-header">
              <div className="hub-tabs" role="tablist">
                <button
                  type="button"
                  role="tab"
                  aria-selected={hubTab === 'board'}
                  className={`hub-tab${hubTab === 'board' ? ' is-active' : ''}`}
                  onClick={() => {
                    setHubTab('board');
                    loadLeaderboard();
                  }}
                >
                  🏆 Board
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hubTab === 'milestones'}
                  className={`hub-tab${hubTab === 'milestones' ? ' is-active' : ''}`}
                  onClick={() => setHubTab('milestones')}
                >
                  🎖️ {unlockedMilestones.length}/{MILESTONES.length}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hubTab === 'themes'}
                  className={`hub-tab${hubTab === 'themes' ? ' is-active' : ''}`}
                  onClick={() => setHubTab('themes')}
                >
                  🎨 Themes
                </button>
              </div>
              <div className="leaderboard-header-btns">
                {hubTab === 'board' && (
                  <button
                    type="button"
                    className="hud-icon-btn icon-only"
                    onClick={loadLeaderboard}
                    aria-label="Refresh leaderboard"
                    title="Refresh"
                  >
                    ↻
                  </button>
                )}
                <button
                  type="button"
                  className="hud-icon-btn icon-only"
                  onClick={() => setShowLeaderboard(false)}
                  aria-label="Close"
                  title="Close"
                >
                  ✕
                </button>
              </div>
            </div>

            {hubTab === 'board' && (
              <>
                {!isGlobalBoard && (
                  <p className="leaderboard-note" style={{ marginBottom: 10 }}>
                    Local Board — add Firebase URL in <code>.env.local</code> to go global
                  </p>
                )}
                {leaderboardError && <div className="leaderboard-error">{leaderboardError}</div>}

                {leaderboardLoading ? (
                  <div className="leaderboard-empty">Loading scores...</div>
                ) : leaderboardEntries.length === 0 ? (
                  <div className="leaderboard-empty">
                    No scores yet—finish a run and claim #1!
                  </div>
                ) : (
                  <ol className="leaderboard-list">
                    {leaderboardEntries.map((entry, idx) => {
                      const medal =
                        idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                      const isMine = lastSubmittedId && entry.id === lastSubmittedId;
                      return (
                        <li
                          key={entry.id}
                          className={`leaderboard-row${isMine ? ' is-mine' : ''}`}
                        >
                          <span className="lb-rank">{medal}</span>
                          <span className="lb-name">{entry.name}</span>
                          <span className="lb-wave">W{entry.wave}</span>
                          <span className="lb-score">{entry.score.toLocaleString()}</span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            )}

            {hubTab === 'milestones' && (
              <>
                <div className="milestone-progress-wrap">
                  <span className="milestone-progress-lbl">
                    {unlockedMilestones.length} of {MILESTONES.length} Milestones Unlocked
                  </span>
                  <div className="milestone-progress-track">
                    <div
                      className="milestone-progress-fill"
                      style={{
                        width: `${(unlockedMilestones.length / MILESTONES.length) * 100}%`,
                      }}
                    />
                  </div>
                </div>

                <ul className="milestone-list">
                  {MILESTONES.map((m) => {
                    const done = unlockedMilestones.includes(m.id);
                    return (
                      <li
                        key={m.id}
                        className={`milestone-item${done ? ' is-unlocked' : ''}`}
                      >
                        <span className="milestone-icon">{m.icon}</span>
                        <div className="milestone-text">
                          <span className="milestone-title">{m.title}</span>
                          <span className="milestone-desc">{m.desc}</span>
                        </div>
                        <span className="milestone-check">{done ? '✓' : '○'}</span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}

            {hubTab === 'themes' && (
              <>
                <p className="leaderboard-note" style={{ marginBottom: 10 }}>
                  Unlock new Snowglobe Themes by completing Milestones ({unlockedMilestones.length}{' '}
                  unlocked)
                </p>
                <div className="theme-grid">
                  {SNOWGLOBE_THEMES.map((theme) => {
                    const unlocked = unlockedMilestones.length >= theme.requiredMilestones;
                    const equipped = selectedTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        disabled={!unlocked}
                        className={`theme-card${equipped ? ' is-equipped' : ''}${
                          unlocked ? '' : ' is-locked'
                        }`}
                        onClick={() => handleSelectTheme(theme.id)}
                      >
                        <span
                          className="theme-swatch"
                          style={{ background: theme.previewGradient }}
                        >
                          {theme.icon}
                        </span>
                        <span className="theme-info">
                          <span className="theme-name">{theme.name}</span>
                          <span className="theme-status">
                            {equipped
                              ? '✓ Equipped'
                              : unlocked
                                ? 'Tap to equip'
                                : `🔒 ${theme.requiredMilestones} milestones`}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* Prominent Floating Motion Permission Pill (iOS Safari) */}
      {(needsDevicePermission || motionError) && (
        <div className={`motion-banner${gameEnabled ? '' : ' is-zen'}`}>
          {needsDevicePermission && (
            <button type="button" className="motion-btn" onClick={handleEnableMotion}>
              📱 Tap to Enable Shake &amp; Tilt
            </button>
          )}
          {motionError && <div className="motion-error">{motionError}</div>}
        </div>
      )}

      {/* Bottom Water-Jet Controls Dock */}
      {gameEnabled && (
        <footer className="controls-dock">
          <button
            type="button"
            disabled={round.lost}
            className={`jet-btn${pressedJets.left ? ' is-pressed' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              startJetHold('left');
            }}
            onPointerUp={() => stopJetHold('left')}
            onPointerLeave={() => stopJetHold('left')}
            onPointerCancel={() => stopJetHold('left')}
            aria-label="Fire left water jet"
          >
            <span className="jet-btn-label">🫧 Left Jet</span>
            <span className="jet-key-hint">A / ←</span>
          </button>

          <div className="controls-center">
            <div className={`controls-hint${round.started ? ' is-faded' : ''}`}>
              {challenges.santa
                ? 'Watch the sky for Santa! 🎅'
                : challenges.thirdPole
                  ? 'Gold rings → Top-Hat peg ★'
                  : 'Pump jets · Shake · Tilt'}
            </div>
          </div>

          <button
            type="button"
            disabled={round.lost}
            className={`jet-btn${pressedJets.right ? ' is-pressed' : ''}`}
            onPointerDown={(e) => {
              e.preventDefault();
              startJetHold('right');
            }}
            onPointerUp={() => stopJetHold('right')}
            onPointerLeave={() => stopJetHold('right')}
            onPointerCancel={() => stopJetHold('right')}
            aria-label="Fire right water jet"
          >
            <span className="jet-btn-label">Right Jet 🫧</span>
            <span className="jet-key-hint">D / →</span>
          </button>
        </footer>
      )}
    </>
  );
}
