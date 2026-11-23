import { CanActivate, ForbiddenException, Injectable } from '@nestjs/common';
import { Settings } from '../../config/settings.js';

/** Writes happen on the review desk only (AVN_REVIEW=on). */
@Injectable()
export class ReviewingGuard implements CanActivate {
  constructor(private readonly settings: Settings) {}

  canActivate(): boolean {
    if (!this.settings.reviewing)
      throw new ForbiddenException(
        'Stories are accepted on the review desk only.',
      );
    return true;
  }
}
