import type { CountryOption } from '../types/chat';

export const TRENDING_INTERESTS = [
  'Coding',
  'Music',
  'Gaming',
  'Movies',
  'Travel',
  'Design',
  'Anime',
  'Fitness',
  'Startups',
  'Photography'
];

export const COUNTRIES: CountryOption[] = [
  { code: 'GLOBAL', name: 'Global (Anywhere)', flag: '🌍' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' }
];

export const ICEBREAKERS = [
  "What's a song you've had on repeat lately?",
  'Where in the world are you tuning in from?',
  "What's the best movie or show you watched recently?",
  'Working on any cool projects right now?'
];

export const QUICK_EMOJIS = ['👋', '😂', '🔥', '❤️', '👏', '😮', '✨', '🙌', '🎧', '💻'];

export const REPORT_REASONS = [
  'Inappropriate video or content',
  'Harassment or hate speech',
  'Spam, bots, or solicitation',
  'Underage user (under 18)',
  'Other safety concern'
];
