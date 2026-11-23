import { Module } from '@nestjs/common';
import { RunsController, RunsRepository } from './runs.controller.js';

@Module({ controllers: [RunsController], providers: [RunsRepository] })
export class RunsModule {}
