import type { NextFunction, Request, RequestHandler, Response } from 'express';

/** The name in a Host header, without the port: "a.org:8100" -> "a.org", "[::1]:80" -> "[::1]". */
export function hostName(header: string | undefined): string {
  const host = (header ?? '').trim().toLowerCase();
  if (host.startsWith('[')) return host.slice(0, host.indexOf(']') + 1);
  return host.split(':')[0];
}

/** Refuses requests whose Host is not one of ours (DNS rebinding). */
export function trustedHost(allowed: readonly string[]): RequestHandler {
  const names = new Set(allowed);
  return (req: Request, res: Response, next: NextFunction) => {
    if (names.has(hostName(req.headers.host))) return next();
    res.status(400).json({ error: 'Invalid host header.' });
  };
}
