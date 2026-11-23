const NETWORK_CODES = new Set([
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'EAI_AGAIN',
  'ETIMEDOUT',
  'EHOSTUNREACH',
]);
// SQLSTATE classes: 08 connection, 28 login, 3D no such database, 53 out of resources
// (too many connections), 57 operator action (shutdown, statement timeout).
const SQLSTATE_CLASSES = ['08', '28', '3D', '53', '57'];
const POOL_MESSAGES = [
  'timeout exceeded when trying to connect',
  'Connection terminated',
];

/** True when the database can't be reached or gave up, as opposed to a bug in a query. */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const code = (error as { code?: unknown }).code;
  if (typeof code === 'string') {
    if (NETWORK_CODES.has(code)) return true;
    if (code.length === 5 && SQLSTATE_CLASSES.includes(code.slice(0, 2)))
      return true;
  }
  return POOL_MESSAGES.some((m) => error.message.startsWith(m));
}
