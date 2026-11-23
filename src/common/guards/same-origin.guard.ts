import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { Settings } from '../../config/settings.js';

/**
 * Writes come from the desk's own pages only: a browser always sends Origin on a POST or
 * DELETE, and another site cannot fake it. CORS alone doesn't stop a cross-site form post
 * or a "simple" request from landing; this does.
 */
@Injectable()
export class SameOriginGuard implements CanActivate {
  constructor(private readonly settings: Settings) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const host = request.headers.host ?? '';
    const allowed = new Set([
      `http://${host}`,
      `https://${host}`,
      ...this.settings.corsOrigins,
    ]);
    const origin = request.headers.origin;
    if (!origin || !allowed.has(origin))
      throw new ForbiddenException('Cross-site request refused.');
    return true;
  }
}
