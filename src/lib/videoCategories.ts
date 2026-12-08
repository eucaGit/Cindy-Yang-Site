// Optional pre-backend video category overrides keyed by YouTube video ID.
// Once G-Force backend persists `video.category` (backend-requests/016), API
// values take precedence and this map acts only as a fallback.
import type { VideoCategory } from './categories.ts';

export const VIDEO_CATEGORY_MAP: Record<string, VideoCategory> = {};
