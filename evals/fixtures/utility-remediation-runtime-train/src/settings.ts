import { env } from 'node:process';
export const mode = env.MODE ?? 'safe';
