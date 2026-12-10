export function token(text: string): string { return Buffer.from(text).toString('base64'); }
