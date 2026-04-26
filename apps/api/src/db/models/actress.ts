import { Schema, model, type InferSchemaType, type Model } from 'mongoose';

const ImageVariantsSchema = new Schema(
  {
    sm: { type: String, required: true },
    md: { type: String, required: true },
    lg: { type: String, required: true },
  },
  { _id: false },
);

const ActressSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    aliases: { type: [String], default: [] },
    rating: { type: Number, required: true, default: 1500, index: true },
    rd: { type: Number, required: true, default: 350 },
    vol: { type: Number, required: true, default: 0.06 },
    matchCount: { type: Number, required: true, default: 0 },
    winCount: { type: Number, required: true, default: 0 },
    lossCount: { type: Number, required: true, default: 0 },
    imageUrl: { type: String, default: null },
    imageVariants: { type: ImageVariantsSchema, default: null },
    imageSourceUrl: { type: String, default: null },
    imageReady: { type: Boolean, required: true, default: false },
    scrapeAttempts: { type: Number, required: true, default: 0 },
    lastScrapedAt: { type: Date, default: null },
    active: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, collection: 'actresses' },
);

ActressSchema.index({ active: 1, imageReady: 1 });
ActressSchema.index({ name: 'text', aliases: 'text' });

export type ActressDoc = InferSchemaType<typeof ActressSchema> & { _id: import('mongoose').Types.ObjectId };
export const Actress: Model<ActressDoc> = model<ActressDoc>('Actress', ActressSchema);
