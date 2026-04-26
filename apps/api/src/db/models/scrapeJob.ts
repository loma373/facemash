import { Schema, Types, model, type InferSchemaType, type Model } from 'mongoose';

const ScrapeJobSchema = new Schema(
  {
    actressId: { type: Types.ObjectId, required: true, index: true },
    status: {
      type: String,
      enum: ['queued', 'running', 'succeeded', 'failed'],
      required: true,
      default: 'queued',
      index: true,
    },
    attempts: { type: Number, required: true, default: 0 },
    lastError: { type: String, default: null },
    query: { type: String, required: true },
    providerUsed: { type: String, default: null },
    resultUrl: { type: String, default: null },
    enqueuedAt: { type: Date, required: true, default: () => new Date() },
    finishedAt: { type: Date, default: null },
  },
  { collection: 'scrape_jobs', timestamps: false },
);

ScrapeJobSchema.index({ status: 1, enqueuedAt: 1 });

export type ScrapeJobDoc = InferSchemaType<typeof ScrapeJobSchema> & {
  _id: import('mongoose').Types.ObjectId;
};
export const ScrapeJob: Model<ScrapeJobDoc> = model<ScrapeJobDoc>('ScrapeJob', ScrapeJobSchema);
