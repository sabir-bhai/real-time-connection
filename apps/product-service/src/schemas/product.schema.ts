import { z } from "zod";

export const CreateProductSchema = z.object({
  name: z.string().trim().min(1, "Product name is required"),

  description: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),

  price: z.coerce.number().positive("Valid price is required"),

  stock: z.coerce.number().int().min(0, "Valid stock quantity is required"),

  category: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),

  sku: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v === "" ? undefined : v)),

  published: z.boolean().optional().default(false),

  // tags: accept "a,b,c" or ["a","b","c"], return string[]
  tags: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .transform((val) => {
      if (!val) return [];
      if (typeof val === "string") {
        return val
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);
      }
      return val.map((t) => t.trim()).filter(Boolean);
    }),

  images: z
    .array(z.string().url())
    .max(10, "Max 10 images")
    .optional()
    .default([]),
});

export const UpdateProductSchema = CreateProductSchema.partial();

export const ProductQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
  name: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
});

// Export types
export type CreateProductInput = z.infer<typeof CreateProductSchema>;
export type UpdateProductInput = z.infer<typeof UpdateProductSchema>;
export type ProductQueryInput = z.infer<typeof ProductQuerySchema>;
