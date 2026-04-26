import { Schema, model, type InferSchemaType, type Model } from 'mongoose';

const FormulaConfigSchema = new Schema(
  {
    version: { type: Number, required: true, unique: true },
    algorithm: { type: String, enum: ['glicko2', 'elo'], required: true },
    params: { type: Schema.Types.Mixed, required: true },
    active: { type: Boolean, required: true, default: false, index: true },
    notes: { type: String, default: null },
    createdBy: { type: String, default: null },
    createdAt: { type: Date, required: true, default: () => new Date() },
  },
  { collection: 'formula_config', timestamps: false },
);

export type FormulaConfigDoc = InferSchemaType<typeof FormulaConfigSchema> & {
  _id: import('mongoose').Types.ObjectId;
};
export const FormulaConfigModel: Model<FormulaConfigDoc> = model<FormulaConfigDoc>(
  'FormulaConfig',
  FormulaConfigSchema,
);
