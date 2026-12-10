import { Buffer } from 'node:buffer';
export function payload(text: string): Uint8Array { return Buffer.from(text); }
