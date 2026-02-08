
export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER'
}

export interface Pipe {
  x: number;
  topHeight: number;
  gap: number;
  width: number;
  passed: boolean;
  offsetY?: number; // For moving pipes after score 30
}

export interface Bird {
  y: number;
  velocity: number;
  radius: number;
}

export interface BackgroundFish {
  x: number;
  y: number;
  speed: number;
  size: number;
  opacity: number;
}
