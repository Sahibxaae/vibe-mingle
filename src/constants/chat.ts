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
  { code: 'GLOBAL', name: 'Global (Anywhere)', flag: 'GLOBAL' },
  { code: 'IN', name: 'India', flag: 'IN' },
  { code: 'US', name: 'United States', flag: 'US' },
  { code: 'GB', name: 'United Kingdom', flag: 'GB' },
  { code: 'CA', name: 'Canada', flag: 'CA' },
  { code: 'DE', name: 'Germany', flag: 'DE' },
  { code: 'JP', name: 'Japan', flag: 'JP' },
  { code: 'AU', name: 'Australia', flag: 'AU' },
  { code: 'BR', name: 'Brazil', flag: 'BR' }
];

export const ICEBREAKERS = [
  "What's a song you've had on repeat lately?",
  'Where in the world are you tuning in from?',
  "What's the best movie or show you watched recently?",
  'Working on any cool projects right now?'
];

export const REPORT_REASONS = [
  'Inappropriate video or content',
  'Harassment or hate speech',
  'Spam, bots, or solicitation',
  'Underage user (under 18)',
  'Other safety concern'
];
