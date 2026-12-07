import { z } from "zod";

export const IEEEThemeIdSchema = z.enum([
  "ieee-blue-slate",
  "ieee-classic",
  "ieee-okabe-ito",
  "ieee-monochrome",
]);

export type IEEEThemeId = z.infer<typeof IEEEThemeIdSchema>;
