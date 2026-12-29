/**
 * Shared toJSON options for Mongoose schemas: expose `id` instead of `_id`,
 * drop `__v`, and never serialize password hashes.
 */
export const toJSONOptions = {
    virtuals: true,
    versionKey: false,
    transform: (_doc: unknown, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.password;
        return ret;
    },
};

export type DTO<T> = Omit<T, "_id" | "password" | "__v"> & { id: string };

/** Serializes a Mongoose document with the shared toJSON transform, typed as the API sees it. */
export function toDTO<T>(doc: { toJSON(): T }): DTO<T> {
    return doc.toJSON() as unknown as DTO<T>;
}
