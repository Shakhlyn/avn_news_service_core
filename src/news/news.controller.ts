import { Controller, Get, NotFoundException, Query } from '@nestjs/common';
import { Settings } from '../config/settings.js';
import { NewsRepository } from './news.repository.js';
import { type NewsQuery, newsQuerySchema } from './news.schema.js';
import type { NewsPage } from './news.types.js';

@Controller('news')
export class NewsController {
  constructor(
    private readonly news: NewsRepository,
    private readonly settings: Settings,
  ) {}

  /** Stories, widest reported first. Unchecked, so on the review desk only. */
  @Get()
  async list(
    @Query({ schema: newsQuerySchema }) query: NewsQuery,
  ): Promise<NewsPage> {
    if (!this.settings.reviewing)
      throw new NotFoundException(
        'The unchecked news is on the review desk only.',
      );
    const { from: start, to: end, ...rest } = query;
    return this.news.listNews({ start, end, ...rest });
  }
}
