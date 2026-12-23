import { z } from "zod";

const text = z.string().trim().min(1);

export const questionSchema = z.object({
  prompt: text,
  options: z.array(text).length(4),
  correct_index: z.number().int().min(0).max(3),
  explanation: text,
});

export const taskSchema = z.object({
  language: z.enum(["javascript", "python"]),
  instructions: text,
  starter_code: z.string(),
  solution_code: text,
  tests: z.array(z.object({ description: text, code: text })).min(1),
  estimated_minutes: z.number().int().min(1).max(60),
  hints: z.array(text).length(3),
});

export const chapterSchema = z
  .object({
    title: text,
    summary: text,
    start_seconds: z.number().int().min(0),
    end_seconds: z.number().int(),
    checkpoint_seconds: z.number().int(),
    questions: z.array(questionSchema).min(3).max(5),
    task: taskSchema.nullable(),
  })
  .refine((c) => c.start_seconds < c.checkpoint_seconds && c.checkpoint_seconds <= c.end_seconds, {
    message: "checkpoint must be inside the chapter",
  });

export const contentSchema = z.object({
  title: text,
  chapters: z
    .array(chapterSchema)
    .min(1)
    .max(20) // Per part of the transcript. Each chapter can cost two more Claude calls.
    .refine((all) => all.every((c, i) => i === 0 || c.start_seconds >= all[i - 1].end_seconds), {
      message: "chapters must be in order and not overlap",
    }),
});

export type Task = z.infer<typeof taskSchema>;
export type Chapter = z.infer<typeof chapterSchema>;
export type Content = z.infer<typeof contentSchema>;
