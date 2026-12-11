import { z } from 'zod';

export const AuthLoginResponseSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  email: z.string().email(),
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  accessToken: z.string().min(20),
  refreshToken: z.string().min(20),
});

export type AuthLoginResponse = z.infer<typeof AuthLoginResponseSchema>;

export const AuthMeResponseSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1),
  email: z.string().email(),
  role: z.string().optional(),
});

export const ProductItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string().min(1),
  price: z.number().nonnegative(),
  category: z.string().optional(),
  stock: z.number().int().nonnegative().optional(),
});

export type ProductItem = z.infer<typeof ProductItemSchema>;

export const DeletedProductSchema = ProductItemSchema.extend({
  isDeleted: z.literal(true),
  deletedOn: z.string().min(10),
});
