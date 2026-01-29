import { Asset } from './AssetLibrary';

import { MaskConfig } from './AdvancedCompositingClip';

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

  // V2 Effects - Now supports multi-layer effects
  customData?: {
    layerType?:
      | 'mask'
      | 'textOverlay'
      | 'originalVideo'
      | 'combined'
      | 'maskForeground';
    maskUrl?: string;
    overlayCode?: string;
    config?: MaskConfig;
  };
  // Lyric Data (V3)
  lyricData?: {
    text: string;
    words?: { word: string; start: number; end: number }[];
  };
  // Grouping for Locking
  groupId?: string;
}

export interface TimelineTrack {
  id: string;
  type: 'video' | 'audio' | 'text';
  name: string;
  segments: TimelineSegment[];
}
