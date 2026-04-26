import mongoose, { Schema, Types, model, type Model } from 'mongoose';

const ImageVariantsSchema = new Schema(
  { sm: String, md: String, lg: String },
  { _id: false },
);

const ActressSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    aliases: { type: [String], default: [] },
    rating: { type: Number, default: 1500 },
    rd: { type: Number, default: 350 },
    vol: { type: Number, default: 0.06 },
    matchCount: { type: Number, default: 0 },
    winCount: { type: Number, default: 0 },
    lossCount: { type: Number, default: 0 },
    imageUrl: { type: String, default: null },
    imageVariants: { type: ImageVariantsSchema, default: null },
    imageSourceUrl: { type: String, default: null },
    imageReady: { type: Boolean, default: false },
    scrapeAttempts: { type: Number, default: 0 },
    lastScrapedAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, collection: 'actresses' },
);

const MatchSchema = new Schema(
  {
    userId: { type: Types.ObjectId, default: null },
    sessionId: { type: String, default: null },
    leftId: { type: Types.ObjectId, required: true },
    rightId: { type: Types.ObjectId, required: true },
    winnerId: { type: Types.ObjectId, required: true },
    leftRatingBefore: Number,
    rightRatingBefore: Number,
    leftRatingAfter: Number,
    rightRatingAfter: Number,
    formulaVersion: Number,
    kFactorUsed: { type: Number, default: null },
    ts: { type: Date, default: () => new Date() },
  },
  { collection: 'matches' },
);

const ScrapeJobSchema = new Schema(
  {
    actressId: Types.ObjectId,
    status: { type: String, default: 'queued' },
    attempts: { type: Number, default: 0 },
    lastError: { type: String, default: null },
    query: String,
    providerUsed: { type: String, default: null },
    resultUrl: { type: String, default: null },
    enqueuedAt: { type: Date, default: () => new Date() },
    finishedAt: { type: Date, default: null },
  },
  { collection: 'scrape_jobs' },
);

export type AnyDoc = Record<string, unknown> & { _id: Types.ObjectId };
export const Actress: Model<AnyDoc> = (mongoose.models['Actress'] as Model<AnyDoc> | undefined) ??
  model<AnyDoc>('Actress', ActressSchema);
export const Match: Model<AnyDoc> = (mongoose.models['Match'] as Model<AnyDoc> | undefined) ??
  model<AnyDoc>('Match', MatchSchema);
export const ScrapeJob: Model<AnyDoc> = (mongoose.models['ScrapeJob'] as Model<AnyDoc> | undefined) ??
  model<AnyDoc>('ScrapeJob', ScrapeJobSchema);
