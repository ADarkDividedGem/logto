import { toJsonLogLine, toJsonLogMessage } from './json-log.js';

describe('toJsonLogLine()', () => {
  it('writes one line whatever a value holds, with the time and level first', () => {
    const line = toJsonLogLine(
      'info',
      { kind: 'request', path: '/a\n{"level":"error"}' },
      new Date('2026-01-02T03:04:05.678Z')
    );

    expect(line.startsWith('{"time":"2026-01-02T03:04:05.678Z","level":"info","kind":')).toBe(true);
    expect(line.indexOf('\n')).toBe(line.length - 1);
    expect(JSON.parse(line)).toMatchObject({ path: '/a\n{"level":"error"}' });
  });
});

describe('toJsonLogMessage()', () => {
  it('drops the colors', () => {
    expect(toJsonLogMessage(['\u001B[1m\u001B[34minfo\u001B[39m\u001B[22m', 'ready'])).toBe(
      'info ready'
    );
  });

  it('writes the stack of an error and its causes, and none of its other properties', () => {
    class QueryError extends Error {
      values = ['foo@example.com'];
    }
    const message = toJsonLogMessage([
      'error',
      new QueryError('query failed', { cause: new Error('connection closed') }),
    ]);

    expect(message).toContain('query failed');
    expect(message).toContain('Caused by: Error: connection closed');
    expect(message).not.toContain('foo@example.com');
  });
});
