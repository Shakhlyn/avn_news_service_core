import { z } from 'zod';

/** A story id: the article id hash or a story_cluster_id. */
export const storyId = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, 'not a story id');

/** POST /accepted. Only the id: the story itself is copied from the database. */
export const acceptRequestSchema = z.object({ id: storyId });

export type AcceptRequest = z.infer<typeof acceptRequestSchema>;
