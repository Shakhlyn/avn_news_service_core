import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import { isDatabaseUnavailable } from '../database/errors.js';

/** Every error is {"error": "..."}, which is what the site's pages read. */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const [status, message] = this.describe(exception);
    response.status(status).json({ error: message });
  }

  private describe(exception: unknown): [number, string] {
    if (exception instanceof ThrottlerException) {
      return [
        HttpStatus.TOO_MANY_REQUESTS,
        'Too many requests. Try again in a minute.',
      ];
    }
    if (exception instanceof HttpException) {
      return [exception.getStatus(), exception.message];
    }
    if (isDatabaseUnavailable(exception)) {
      this.logger.error(
        `database unavailable: ${(exception as Error).message}`,
      );
      return [
        HttpStatus.SERVICE_UNAVAILABLE,
        'The news database could not be reached.',
      ];
    }
    this.logger.error(
      exception instanceof Error
        ? (exception.stack ?? exception.message)
        : String(exception),
    );
    return [
      HttpStatus.INTERNAL_SERVER_ERROR,
      'Something went wrong on the news service.',
    ];
  }
}
