export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type ObstacleKind = 'barrier' | 'log' | 'brazier' | 'pillar';

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  coins: number;
  distance: number;
  speed: number;
  bestScore: number;
  totalCoins: number;
  isNewBest: boolean;
  muted: boolean;
  streak: number;
  webglError: boolean;
}

export interface PersistedStats {
  bestScore: number;
  totalCoins: number;
  muted: boolean;
}

export const GAME_CONFIG = {
  LANE_WIDTH: 2.55,
  ROAD_WIDTH: 8.6,
  SEGMENT_LENGTH: 20,
  SEGMENT_COUNT: 9,
  START_SPEED: 16.5,
  MAX_SPEED: 43,
  SPEED_ACCEL_PER_SEC: 0.42,
  GRAVITY: 54,
  FAST_DROP_VELOCITY: -34,
  JUMP_VELOCITY: 18.6,
  LANE_SWITCH_DAMP: 16,
  COIN_SCORE_VALUE: 25,
  JUMP_BUFFER_SEC: 0.15,
  PLAYER_HIT_RADIUS_X: 0.42,
  PLAYER_HEIGHT: 1.85,
  COIN_PICKUP_RADIUS: 1.25,
  SWIPE_THRESHOLD_PX: 26,
} as const;

const STORAGE_KEY = 'sunstone_run_stats_v1';

export function loadPersistedStats(): PersistedStats {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { bestScore: 0, totalCoins: 0, muted: false };
    const parsed = JSON.parse(raw) as Partial<PersistedStats>;
    return {
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && Number.isFinite(parsed.totalCoins) ? Math.max(0, Math.floor(parsed.totalCoins)) : 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { bestScore: 0, totalCoins: 0, muted: false };
  }
}

export function savePersistedStats(stats: PersistedStats): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}
