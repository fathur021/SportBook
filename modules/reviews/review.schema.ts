import { z } from "zod";
export const createReviewSchema = z.object({
    rating: z
        .number({ error: "Rating harus berupa angka" })
        .int("Rating harus bilangan bulat")
        .min(1, { error: "Rating minimal adalah 1" })
        .max(5, { error: "Rating maksimal adalah 5" }),
    comment: z
        .string()
        .trim()
        .max(1000, "Komentar maksimal 1000 karakter")
        .optional()
        .nullable()
})

export type CreateReviewInput = z.infer<typeof createReviewSchema>;