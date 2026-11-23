import { DynamicModule, Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './env.js';
import { Settings } from './settings.js';

@Global()
@Module({})
export class SettingsModule {
  /** Reads .env and the environment when called, not when this file is imported. */
  static forRoot(): DynamicModule {
    return {
      module: SettingsModule,
      imports: [ConfigModule.forRoot({ validationSchema: envSchema })],
      providers: [Settings],
      exports: [Settings],
    };
  }
}
