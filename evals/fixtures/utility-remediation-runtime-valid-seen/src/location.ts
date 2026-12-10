export function configPath(): string { return Deno.env.get('CONFIG_PATH') ?? '.'; }
