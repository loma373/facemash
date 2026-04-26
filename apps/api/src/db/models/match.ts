import { Schema, Types, model, type InferSchemaType, type Model } from 'mongoose';

const MatchSchema = new Schema(
  {
    userId: { type: Types.ObjectId, default: null, index: true },
    sessionId: { type: String, default: null },
    leftId: { type: Types.ObjectId, required: true, index: true },
    rightId: { type: Types.ObjectId, required: true, index: true },
    winnerId: { type: Types.ObjectId, required: true },
    leftRatingBefore: { type: Number, required: true },
    rightRatingBefore: { type: Number, required: true },
    leftRatingAfter: { type: Number, required: true },
    rightRatingAfter: { type: Number, required: true },
    formulaVersion: { type: Number, required: true },
    kFactorUsed: { type: Number, default: null },
    ts: { type: Date, required: true, default: () => new Date(), index: true },
  },
  { collection: 'matches', timestamps: false },
);

MatchSchema.index({ userId: 1, ts: -1 });
MatchSchema.index({ leftId: 1, rightId: 1 });

export type MatchDoc = InferSchemaType<typeof MatchSchema> & { _id: import('mongoose').Types.ObjectId };
export const Match: Model<MatchDoc> = model<MatchDoc>('Match', MatchSchema);
