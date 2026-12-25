import { formatWithOptions, stripVTControlCharacters } from 'node:util';

import { trySafe } from '@silverhand/essentials';

type Level = 'info' | 'warn' | 'error';

/** Kept to fields that name nobody: no address, identifier, IP or user agent. */
export type JsonLogFields = Readonly<
  { kind: 'request' | 'audit' | 'message' } & Record<string, string | number | undefined>
>;

/** One JSON object a line: a value can neither start a line of its own nor colour a terminal. */
export const toJsonLogLine = (level: Level, fields: JsonLogFields, now = new Date()) =>
  `${JSON.stringify({ time: now.toISOString(), level, ...fields })}\n`;

export const writeJsonLog = (level: Level, fields: JsonLogFields) => {
  process.stdout.write(toJsonLogLine(level, fields));
};

/**
 * Only the stack of an error and of its causes. The other properties of an error can hold what a
 * person sent, such as the values of a failed database query.
 */
const describeError = (error: Error, depth = 0): string => {
  const own = error.stack ?? `${error.name}: ${error.message}`;

  return error.cause instanceof Error && depth < 5
    ? `${own}\nCaused by: ${describeError(error.cause, depth + 1)}`
    : own;
};

export const toJsonLogMessage = (args: unknown[]) =>
  stripVTControlCharacters(
    formatWithOptions(
      { colors: false, depth: 3, breakLength: Number.POSITIVE_INFINITY },
      ...args.map((argument) => (argument instanceof Error ? describeError(argument) : argument))
    )
  );

const consoleLevels = Object.freeze({
  debug: 'info',
  log: 'info',
  info: 'info',
  warn: 'warn',
  error: 'error',
} as const satisfies Partial<Record<keyof Console, Level>>);

/** Writes everything that is sent to the console from here on as JSON lines too. */
export const installJsonConsole = (target: Console = console) => {
  for (const [method, level] of Object.entries(consoleLevels)) {
    Object.assign(target, {
      [method]: (...args: unknown[]) => {
        writeJsonLog(level, {
          kind: 'message',
          message: trySafe(() => toJsonLogMessage(args)) ?? 'A message that could not be written.',
        });
      },
    });
  }
};
