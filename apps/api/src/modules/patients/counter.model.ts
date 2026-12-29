import { Schema, model } from "mongoose";

const counterSchema = new Schema({
    _id: { type: String, required: true },
    seq: { type: Number, default: 0 },
});

const CounterModel = model("Counter", counterSchema);

/** Atomically increments and returns the next value of a named sequence. */
export async function nextSequence(name: string): Promise<number> {
    const counter = await CounterModel.findOneAndUpdate(
        { _id: name },
        { $inc: { seq: 1 } },
        { returnDocument: "after", upsert: true },
    ).lean();
    return counter!.seq;
}
