import { Schema, model, type HydratedDocument, type InferSchemaType } from "mongoose";
import { CURRENCIES, type Currency, type PublicUser } from "@fintrack/shared";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    currency: { type: String, enum: [...CURRENCIES], default: "INR" },
  },
  { timestamps: true },
);

export type UserDoc = HydratedDocument<InferSchemaType<typeof userSchema>>;
export const User = model("User", userSchema);

export function toPublicUser(user: UserDoc): PublicUser {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    currency: user.currency as Currency,
  };
}
