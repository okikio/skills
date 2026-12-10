/** Caller-owned output streams let the CLI run without taking over the process. */
export interface Io {
  /** Help and success output; main borrows this stream without closing it. */
  readonly stdout: WritableStream<Uint8Array>;
  /** Argument diagnostics, kept separate from successful command output. */
  readonly stderr: WritableStream<Uint8Array>;
}

/** Encode each CLI message as UTF-8 before writing to the supplied byte stream. */
const encoder = new TextEncoder();

/** Borrow a writer for one message and release its lock without closing the stream. */
async function write(
  stream: WritableStream<Uint8Array>,
  value: string,
): Promise<void> {
  const writer = stream.getWriter();
  try {
    await writer.write(encoder.encode(value));
  } finally {
    writer.releaseLock();
  }
}

/**
 * Write help or a result and return 0; --help takes precedence over other input.
 * Without --help, unknown arguments receive status 2.
 * The caller owns process exit, and an output-stream failure rejects the call.
 */
export async function main(
  args: readonly string[],
  io: Io,
): Promise<number> {
  if (args.includes("--help")) {
    await write(io.stdout, "Usage: example [--help]\n");
    return 0;
  }

  if (args.length > 0) {
    await write(io.stderr, `Unknown argument: ${args[0]}\n`);
    return 2;
  }

  await write(io.stdout, "ok\n");
  return 0;
}

if (import.meta.main) {
  Deno.exitCode = await main(Deno.args, {
    stdout: Deno.stdout.writable,
    stderr: Deno.stderr.writable,
  });
}
