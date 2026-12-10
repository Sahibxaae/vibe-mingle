export type ChatMode = 'video' | 'text';
export type ConnectionStatus = 'lobby' | 'searching' | 'connected' | 'disconnected';

export interface ChatMessage {
  id: string;
  sender: 'me' | 'partner' | 'system';
  text: string;
  timestamp: string;
}

export interface FloatingReaction {
  id: string;
  emoji: string;
  left: number;
}

export interface PartnerSession {
  id: string;
  country: string;
  countryFlag: string;
  sharedInterests: string[];
  mode: ChatMode;
  isLocalTabPeer: boolean;
}

export interface AppSettings {
  instantSkip: boolean;
  autoBlurNewMatch: boolean;
  soundEnabled: boolean;
  mirrorVideo: boolean;
}

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}
