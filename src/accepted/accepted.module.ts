import { Module } from '@nestjs/common';
import { NewsModule } from '../news/news.module.js';
import { AcceptedController } from './accepted.controller.js';
import { AcceptedRepository } from './accepted.repository.js';

@Module({
  imports: [NewsModule],
  controllers: [AcceptedController],
  providers: [AcceptedRepository],
})
export class AcceptedModule {}
