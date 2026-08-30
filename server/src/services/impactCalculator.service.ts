export interface ImpactMetrics {
  co2Saved: number; // in kg
  waterSaved: number; // in Litres
  plasticReduced: number; // in kg
  energySaved: number; // in kWh
  treesEquivalent: number; // equivalent trees planted
}

export function convertToEnvironmentalMetrics(
  co2Saved: number,
  waterSaved: number,
  plasticReduced: number,
  energySaved: number
): ImpactMetrics {
  // 1 tree absorbs roughly 10 kg of CO2 per year as baseline
  const treesEquivalent = Number((co2Saved / 10).toFixed(2))
  return {
    co2Saved: Number(co2Saved.toFixed(2)),
    waterSaved: Number(waterSaved.toFixed(2)),
    plasticReduced: Number(plasticReduced.toFixed(2)),
    energySaved: Number(energySaved.toFixed(2)),
    treesEquivalent,
  }
}

export function calculateLessonImpact(lessonId: string): ImpactMetrics {
  let co2 = 0.2
  let water = 0
  let plastic = 0
  let energy = 0.1

  // Specific lesson type mappings
  if (lessonId.includes('climate') || lessonId.includes('carbon')) {
    co2 = 0.5
    energy = 0.3
  } else if (lessonId.includes('water')) {
    water = 15
  } else if (lessonId.includes('circular') || lessonId.includes('waste') || lessonId.includes('plastic')) {
    plastic = 0.2
  } else if (lessonId.includes('energy') || lessonId.includes('solar')) {
    energy = 0.5
    co2 = 0.4
  }

  return convertToEnvironmentalMetrics(co2, water, plastic, energy)
}

export function calculateQuizImpact(quizId: string, accuracy: number): ImpactMetrics {
  const factor = accuracy / 100
  let co2 = 0.3 * factor
  let water = 0
  let plastic = 0
  let energy = 0.2 * factor

  if (quizId.includes('climate') || quizId.includes('carbon')) {
    co2 = 0.6 * factor
    energy = 0.4 * factor
  } else if (quizId.includes('water')) {
    water = 20 * factor
  } else if (quizId.includes('waste') || quizId.includes('sorting')) {
    plastic = 0.3 * factor
  }

  return convertToEnvironmentalMetrics(co2, water, plastic, energy)
}

export function calculateMissionImpact(missionId: string): ImpactMetrics {
  let co2 = 1.5
  let water = 20
  let plastic = 0.5
  let energy = 0.8

  if (missionId.includes('waste') || missionId.includes('sorting') || missionId === 'zero-waste-day') {
    plastic = 2.0
    co2 = 1.0
  } else if (missionId.includes('water') || missionId === 'water-audit') {
    water = 50
    co2 = 0.5
  } else if (missionId.includes('carbon') || missionId === 'carbon-offset-tracker') {
    co2 = 3.0
    energy = 1.5
  } else if (missionId.includes('plant') || missionId === 'plant-native') {
    co2 = 2.5
    water = 30
  }

  return convertToEnvironmentalMetrics(co2, water, plastic, energy)
}

export function calculateGameImpact(gameId: string, score: number): ImpactMetrics {
  const scoreFactor = Math.min(2, Math.max(0.5, score / 100))
  let co2 = 0.3 * scoreFactor
  let water = 0
  let plastic = 0
  let energy = 0.2 * scoreFactor

  if (gameId === 'water-save') {
    water = 30 * scoreFactor
  } else if (gameId === 'waste-sorting') {
    plastic = 0.5 * scoreFactor
  } else if (gameId === 'carbon-dash') {
    co2 = 0.8 * scoreFactor
    energy = 0.4 * scoreFactor
  } else if (gameId === 'forest-defense') {
    co2 = 0.6 * scoreFactor
  }

  return convertToEnvironmentalMetrics(co2, water, plastic, energy)
}

export function calculateChallengeImpact(challengeId: string): ImpactMetrics {
  // Challenges are high-value AI-generated activities
  let co2 = 1.2
  let water = 40
  let plastic = 0.8
  let energy = 0.6

  if (challengeId.includes('water') || challengeId.includes('tap') || challengeId.includes('6')) {
    water = 75
    co2 = 0.4
  } else if (challengeId.includes('climate') || challengeId.includes('13') || challengeId.includes('carbon')) {
    co2 = 2.8
    energy = 1.2
  } else if (challengeId.includes('waste') || challengeId.includes('12') || challengeId.includes('plastic')) {
    plastic = 1.8
    co2 = 0.8
  }

  return convertToEnvironmentalMetrics(co2, water, plastic, energy)
}
