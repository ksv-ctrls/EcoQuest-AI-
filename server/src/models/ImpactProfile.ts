import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const impactMetricSchema = new Schema(
  {
    co2Saved: { type: Number, default: 0 },
    waterSaved: { type: Number, default: 0 },
    plasticReduced: { type: Number, default: 0 },
    energySaved: { type: Number, default: 0 },
    treesEquivalent: { type: Number, default: 0 },
  },
  { _id: false }
)

const impactHistoryItemSchema = new Schema(
  {
    activityType: { type: String, required: true }, // 'lesson', 'quiz', 'mission', 'game', 'challenge'
    activityId: { type: String, required: true },
    activityTitle: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
    co2Saved: { type: Number, default: 0 },
    waterSaved: { type: Number, default: 0 },
    plasticReduced: { type: Number, default: 0 },
    energySaved: { type: Number, default: 0 },
    treesEquivalent: { type: Number, default: 0 },
    sdgContribution: { type: String, required: true }, // e.g. 'sdg-13', 'sdg-6', etc.
  },
  { _id: false }
)

const impactProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    lifetimeImpact: { type: impactMetricSchema, default: () => ({}) },
    monthlyImpact: { type: impactMetricSchema, default: () => ({}) },
    weeklyImpact: { type: impactMetricSchema, default: () => ({}) },
    co2Saved: { type: Number, default: 0 },
    waterSaved: { type: Number, default: 0 },
    plasticReduced: { type: Number, default: 0 },
    energySaved: { type: Number, default: 0 },
    treesEquivalent: { type: Number, default: 0 },
    activitiesCompleted: { type: Number, default: 0 },
    impactHistory: { type: [impactHistoryItemSchema], default: [] },
  },
  { timestamps: true }
)

// Indexing (Phase 1 & Phase 13)
impactProfileSchema.index({ createdAt: 1 })
impactProfileSchema.index({ updatedAt: 1 })

impactProfileSchema.set('toJSON', {
  transform(_doc, ret) {
    const record = ret as Record<string, unknown> & { _id?: { toString: () => string } }
    record.id = record._id?.toString()
    delete record._id
    delete record.__v
    return record
  },
})

export type ImpactProfile = InferSchemaType<typeof impactProfileSchema>
export type ImpactProfileDocument = HydratedDocument<ImpactProfile>
export const ImpactProfileModel = mongoose.model('ImpactProfile', impactProfileSchema)
