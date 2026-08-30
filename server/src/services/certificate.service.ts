import { CertificateModel } from '../models/Certificate.js'
import { UserModel } from '../models/User.js'
import { ImpactProfileModel } from '../models/ImpactProfile.js'
import { UserLearningProfileModel } from '../models/UserLearningProfile.js'
import crypto from 'crypto'

export async function createCertificate(userId: string) {
  const user = await UserModel.findById(userId)
  if (!user) throw new Error('User not found')

  const impactProfile = await ImpactProfileModel.findOne({ userId })
  const learningProfile = await UserLearningProfileModel.findOne({ userId })

  // Check if a certificate already exists to avoid duplicate certs (Phase 14)
  let cert = await CertificateModel.findOne({ userId })
  if (cert) {
    // Update existing certificate with latest achievements
    cert.level = user.level || 1
    cert.xp = user.xp || 0
    cert.co2Saved = impactProfile?.co2Saved || 0
    cert.waterSaved = impactProfile?.waterSaved || 0
    cert.plasticReduced = impactProfile?.plasticReduced || 0
    cert.treesEquivalent = impactProfile?.treesEquivalent || 0
    cert.badgesEarned = learningProfile?.completedMissions || []
    cert.issueDate = new Date()
    await cert.save()
    return cert
  }

  const verificationId = `EQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`

  cert = await CertificateModel.create({
    verificationId,
    userId,
    userName: user.profile?.displayName || user.name || 'EcoQuest Explorer',
    level: user.level || 1,
    xp: user.xp || 0,
    co2Saved: impactProfile?.co2Saved || 0,
    waterSaved: impactProfile?.waterSaved || 0,
    plasticReduced: impactProfile?.plasticReduced || 0,
    treesEquivalent: impactProfile?.treesEquivalent || 0,
    badgesEarned: learningProfile?.completedMissions || [],
    issueDate: new Date(),
  })

  return cert
}

export async function verifyCertificate(verificationId: string) {
  return await CertificateModel.findOne({ verificationId })
}

export function getQrCodeUrl(verificationId: string): string {
  // Point verification url to the client dashboard or API verify route
  const verifyUrl = `http://localhost:5173/verify-certificate/${verificationId}`
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(verifyUrl)}`
}
