import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ReviewingGuard } from '../common/guards/reviewing.guard.js';
import { SameOriginGuard } from '../common/guards/same-origin.guard.js';
import { WRITE_LIMIT } from '../common/rate-limits.js';
import { Settings } from '../config/settings.js';
import { NewsRepository } from '../news/news.repository.js';
import type { Story } from '../news/news.types.js';
import { type AcceptedRow, AcceptedRepository } from './accepted.repository.js';
import {
  type AcceptRequest,
  acceptRequestSchema,
  storyId,
} from './accepted.schema.js';

interface Acceptance {
  at: string;
  /** Left out with reviewing off. */
  by?: string;
}

function when(row: AcceptedRow, reviewing: boolean): Acceptance {
  const at = row.accepted_at;
  return reviewing ? { at, by: row.accepted_by } : { at };
}

/**
 * The review desk. A story is copied from the database when accepted, never from the
 * request, so a reviewer can choose stories but not write them. With reviewing off the
 * API is read-only and leaves out who accepted what.
 */
@Controller('accepted')
export class AcceptedController {
  constructor(
    private readonly accepted: AcceptedRepository,
    private readonly news: NewsRepository,
    private readonly settings: Settings,
  ) {}

  @Get()
  async list(): Promise<{
    reviewing: boolean;
    stories: (Story & { accepted: Acceptance })[];
  }> {
    const reviewing = this.settings.reviewing;
    const rows = await this.accepted.list();
    return {
      reviewing,
      stories: rows.map((r) => ({ ...r.story, accepted: when(r, reviewing) })),
    };
  }

  @Post()
  @UseGuards(ReviewingGuard, SameOriginGuard)
  @Throttle({ default: WRITE_LIMIT })
  async accept(
    @Body({ schema: acceptRequestSchema }) body: AcceptRequest,
  ): Promise<{ id: string; accepted: Acceptance }> {
    const story = await this.news.findStory(body.id);
    if (!story)
      throw new NotFoundException('That story is not in the news database.');
    return {
      id: body.id,
      accepted: when(await this.accepted.add(body.id, story, ''), true),
    };
  }

  @Delete(':id')
  @UseGuards(ReviewingGuard, SameOriginGuard)
  @Throttle({ default: WRITE_LIMIT })
  async withdraw(
    @Param('id', { schema: storyId }) id: string,
  ): Promise<{ id: string; accepted: null }> {
    await this.accepted.remove(id);
    return { id, accepted: null };
  }
}
