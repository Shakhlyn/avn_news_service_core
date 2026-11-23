import {
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

/** Zod schemas on @Query/@Body/@Param, with the first problem as "Bad <field>: <message>". */
export function validationPipe(): StandardSchemaValidationPipe {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => {
      const first = issues[0];
      const last = first?.path?.at(-1);
      const field = typeof last === 'object' && last !== null ? last.key : last;
      return new BadRequestException(
        field === undefined
          ? `Bad request: ${first?.message}`
          : `Bad ${String(field)}: ${first.message}`,
      );
    },
  });
}
