import mongoose, { Schema, type InferSchemaType, type HydratedDocument } from 'mongoose'

const certificateSchema = new Schema(
  {
    verificationId: { type: String, required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    userName: { type: String, required: true },
    level: { type: Number, required: true },
    xp: { type: Number, required: true },
    co2Saved: { type: Number, required: true },
    waterSaved: { type: Number, required: true },
    plasticReduced: { type: Number, required: true },
    treesEquivalent: { type: Number, required: true },
    badgesEarned: { type: [String], default: [] },
    issueDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

export type Certificate = InferSchemaType<typeof certificateSchema>
export type CertificateDocument = HydratedDocument<Certificate>
export const CertificateModel = mongoose.model('Certificate', certificateSchema)
