import { Asset } from './AssetLibrary';

export interface TimelineSegment {
  id: string;
  assetId: string;
  asset: Asset;
  start: number; // Start time on timeline (seconds)
  duration: number; // Duration on timeline (seconds)
  assetStart: number; // Start time within the asset (trimming)
  trackId: string;
  volume?: number; // 0 to 1
  muted?: boolean;
  // Spatial Transforms
  x?: number;
  y?: number;
  scale?: number;
  rotation?: number;
}

export interface TimelineTrack {
  id: string;
  type: 'video' | 'audio';
  name: string;
  segments: TimelineSegment[];
}
