export type MusicSource = "audius" | "youtube";
export type FxPreset = "normal" | "slowed_reverb" | "nightcore" | "bass_boost" | "custom";

export interface Track {
  id: string;
  title: string;
  artist: string;
  artworkUrl: string;
  duration: number;
  genre: string;
  playCount: number;
  streamUrl: string;
  source: MusicSource;
}

export interface ThemeColors {
  primary: string;
  secondary: string;
  glow: string;
}
