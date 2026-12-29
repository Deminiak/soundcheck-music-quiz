export interface PlaybackRequest {
  trackId: string;
  roundIndex: number;
}
export interface PlaybackController {
  unlock(): Promise<void>;
  play(request: PlaybackRequest): Promise<void>;
  pause(): void;
  dispose(): void;
}
export type PlaybackStatus = 'idle' | 'playing' | 'error';
