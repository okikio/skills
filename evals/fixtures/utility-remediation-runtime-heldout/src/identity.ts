export function sessionKey(): string { return `${process.pid}:${process.platform}`; }
