import { env } from 'process';
export const tenant = env.TELEMETRY_TENANT ?? 'public';
