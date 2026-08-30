import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const skillScoresSchema = new Schema(
  {
    climate: { type: Number, default: 50 },
    water: { type: Number, default: 50 },
    biodiversity: { type: Number, default: 50 },
    waste: { type: Number, default: 50 },
    energy: { type: Number, default: 50 },
  },
  { _id: false }
)

const userLearningProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    completedLessons: { type: [String], default: [] },
    completedQuizzes: { type: [String], default: [] },
    completedMissions: { type: [String], default: [] },
    favoriteSDGs: { type: [String], default: [] },
    averageQuizScores: { type: Map, of: Number, default: () => new Map() },
    timeSpentLearning: { type: Number, default: 0 }, // in minutes
    streakHistory: { type: Number, default: 0 }, // current daily streak count
    skillScores: { type: skillScoresSchema, default: () => ({}) },
  },
  { timestamps: true }
)

// Add indexes for optimization (Phase 9)
userLearningProfileSchema.index({ completedLessons: 1 })
userLearningProfileSchema.index({ favoriteSDGs: 1 })

userLearningProfileSchema.set('toJSON', {
  transform(_doc, ret) {
    const record = ret as Record<string, unknown> & { _id?: { toString: () => string } }
    record.id = record._id?.toString()
    delete record._id
    delete record.__v
    return record
  },
})

export type UserLearningProfile = InferSchemaType<typeof userLearningProfileSchema>
export type UserLearningProfileDocument = HydratedDocument<UserLearningProfile>

export const UserLearningProfileModel = mongoose.model('UserLearningProfile', userLearningProfileSchema)
