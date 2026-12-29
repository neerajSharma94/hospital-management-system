import { Schema, model, type InferSchemaType, type HydratedDocument } from "mongoose";
import { toJSONOptions } from "../../lib/to-json.js";
import { ROLES } from "./roles.js";

const userSchema = new Schema(
    {
        username: { type: String, required: true, unique: true, lowercase: true, trim: true },
        fullName: { type: String, required: true, trim: true },
        password: { type: String, required: true, select: false },
        role: { type: String, enum: ROLES, required: true },
        isActive: { type: Boolean, default: true },
        lastLoginAt: { type: Date },
    },
    { timestamps: true, toJSON: toJSONOptions },
);

userSchema.index({ role: 1, createdAt: -1 });

export type User = InferSchemaType<typeof userSchema>;
export type UserDocument = HydratedDocument<User>;
export const UserModel = model("User", userSchema);
