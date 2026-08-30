import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ShieldCheck, Calendar, Award, Droplets, Leaf, Recycle, TreePine, Sparkles, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { verifyCertificate } from '@/api/impactApi'

export function VerifyCertificatePage() {
  const { id } = useParams<{ id: string }>()
  const [cert, setCert] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (id) {
      setLoading(true)
      verifyCertificate(id)
        .then((data) => {
          setCert(data.certificate)
          setLoading(false)
        })
        .catch((err) => {
          console.error(err)
          setError(err.message || 'Certificate not found or invalid.')
          setLoading(false)
        })
    }
  }, [id])

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream/30 p-6">
        <Loader2 className="h-10 w-10 animate-spin text-primary-green" />
        <p className="mt-4 font-medium text-primary-dark">Verifying certificate authenticity...</p>
      </div>
    )
  }

  if (error || !cert) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-cream/30 p-6 text-center">
        <div className="rounded-full bg-red-100 p-4 text-red-600">
          <AlertCircle className="h-12 w-12" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-primary-dark">Invalid Certificate</h1>
        <p className="mt-2 max-w-md text-sage">{error || 'This environmental certificate could not be verified in the EcoQuest database.'}</p>
        <Link to="/dashboard" className="mt-6">
          <Button variant="primary">Return to Dashboard</Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-cream via-cream to-sage/20 p-6">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-2xl border-4 border-gold/40 bg-cream p-8 shadow-2xl md:p-12">
        {/* Decorative elements */}
        <div className="absolute -left-16 -top-16 h-32 w-32 rounded-full bg-primary-green/5" />
        <div className="absolute -right-16 -bottom-16 h-48 w-48 rounded-full bg-gold/5" />

        <div className="flex flex-col items-center text-center">
          {/* Certificate Badge */}
          <div className="relative mb-6">
            <div className="absolute -inset-1 rounded-full bg-gold/30 blur-sm" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gold text-cream shadow-lg">
              <Award className="h-10 w-10" />
            </div>
            <div className="absolute -right-2 -bottom-1 rounded-full bg-primary-green p-1.5 text-cream shadow">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </div>

          <p className="text-sm font-semibold uppercase tracking-widest text-gold">Verified Sustainability Certificate</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-primary-dark sm:text-4xl">EcoQuest Green Explorer</h1>
          <p className="mt-4 text-sm text-sage">This certificate confirms that the user below has demonstrated sustainability leadership and logged verified environmental achievements.</p>

          <div className="my-8 w-full border-y border-border py-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-sage">Awarded To</p>
            <p className="mt-2 text-2xl font-bold text-primary-green">{cert.userName}</p>
            <p className="mt-1 text-sm text-sage">User Level {cert.level} ({cert.xp} XP)</p>
          </div>

          {/* Impact Metrics */}
          <div className="w-full">
            <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-sage">Verified Real-World Impact</p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-border bg-cream/50 p-4">
                <Droplets className="mx-auto h-6 w-6 text-primary-green" />
                <p className="mt-2 text-lg font-bold text-primary-dark">{cert.waterSaved} L</p>
                <p className="text-xs text-sage">Water Saved</p>
              </div>
              <div className="rounded-xl border border-border bg-cream/50 p-4">
                <Leaf className="mx-auto h-6 w-6 text-primary-green" />
                <p className="mt-2 text-lg font-bold text-primary-dark">{cert.co2Saved} kg</p>
                <p className="text-xs text-sage">CO2 Saved</p>
              </div>
              <div className="rounded-xl border border-border bg-cream/50 p-4">
                <Recycle className="mx-auto h-6 w-6 text-primary-green" />
                <p className="mt-2 text-lg font-bold text-primary-dark">{cert.plasticReduced} kg</p>
                <p className="text-xs text-sage">Plastic Saved</p>
              </div>
              <div className="rounded-xl border border-border bg-cream/50 p-4">
                <TreePine className="mx-auto h-6 w-6 text-primary-green" />
                <p className="mt-2 text-lg font-bold text-primary-dark">{cert.treesEquivalent}</p>
                <p className="text-xs text-sage">Tree absorption eq.</p>
              </div>
            </div>
          </div>

          {/* Verification Details */}
          <div className="mt-10 flex flex-col gap-4 text-xs text-sage sm:flex-row sm:justify-between w-full border-t border-border pt-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>Issued on: {new Date(cert.issueDate).toLocaleDateString(undefined, { dateStyle: 'long' })}</span>
            </div>
            <div>
              <span>Verification ID: <span className="font-mono font-semibold text-primary-dark">{cert.verificationId}</span></span>
            </div>
            <div className="flex items-center justify-center gap-1 text-primary-green font-semibold">
              <Sparkles className="h-4 w-4" />
              <span>100% Authentic & Verifiable</span>
            </div>
          </div>
        </div>
      </div>
      <Link to="/dashboard" className="mt-8">
        <Button variant="outline">Go to EcoQuest Platform</Button>
      </Link>
    </div>
  )
}
