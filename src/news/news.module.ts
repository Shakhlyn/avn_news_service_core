import { Module } from '@nestjs/common';
import { NewsController } from './news.controller.js';
import { NewsRepository } from './news.repository.js';

@Module({
  controllers: [NewsController],
  providers: [NewsRepository],
  exports: [NewsRepository],
})
export class NewsModule {}
