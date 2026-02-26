// Recommendations service using Supabase
import { supabase } from '@/lib/supabase'
import type { FishRecommendation, FishSpecies, SafetyCategory, RecommendationSummary } from '@/api/types'
import type { DbFishRecommendation, DbFishSpecies, DbFishNutrition } from '@/types/database'
import { fishService } from './fishService'

// Transform database recommendation to app recommendation
function transformRecommendation(
  dbRec: DbFishRecommendation,
  fish: FishSpecies
): FishRecommendation {
  return {
    id: dbRec.id,
    userId: dbRec.user_id,
    speciesId: dbRec.fish_id,
    species: fish,
    safetyCategory: dbRec.safety_category as SafetyCategory,
    servingSize: dbRec.serving_size,
    frequencyPerWeek: dbRec.frequency_per_week,
    frequencyPerMonth: dbRec.frequency_per_month,
    preparationTips: dbRec.preparation_tips || [],
    warnings: dbRec.warnings || [],
    alternatives: dbRec.alternatives || [],
    reasoning: dbRec.reasoning,
    createdAt: dbRec.created_at,
  }
}

export const recommendationService = {
  // Get all recommendations for a user/profile
  async getRecommendations(
    userId: string,
    profileId?: string
  ): Promise<{ data: FishRecommendation[]; error: Error | null }> {
    try {
      let query = supabase
        .from('fish_recommendations')
        .select('*')
        .eq('user_id', userId)

      if (profileId) {
        query = query.eq('profile_id', profileId)
      }

      const { data: recommendations, error } = await query.order('created_at', { ascending: false })

      if (error) throw error

      if (!recommendations || recommendations.length === 0) {
        return { data: [], error: null }
      }

      const recsData = recommendations as any[]

      // Get all fish data
      const { data: allFish } = await fishService.getAll()
      const fishMap = new Map<string, FishSpecies>()
      allFish?.forEach(f => fishMap.set(f.id, f))

      const transformedRecs = recsData
        .map(rec => {
          const fish = fishMap.get(rec.fish_id)
          if (!fish) return null
          return transformRecommendation(rec, fish)
        })
        .filter(Boolean) as FishRecommendation[]

      return { data: transformedRecs, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Generate recommendations for a profile based on health conditions
  async generateRecommendations(
    userId: string,
    profileId: string
  ): Promise<{ data: FishRecommendation[]; error: Error | null }> {
    try {
      // Get profile conditions
      const { data: conditionsDataRaw, error: conditionsError } = await supabase
        .from('profile_conditions')
        .select('condition_id')
        .eq('profile_id', profileId)

      if (conditionsError) throw conditionsError

      const conditionsData = conditionsDataRaw as any[]
      const conditionIds = conditionsData?.map(c => c.condition_id) || []

      // Get all fish
      const { data: allFish, error: fishError } = await fishService.getAll()
      if (fishError) throw fishError

      // Get suitability data for conditions
      let suitabilityData: any[] = []
      if (conditionIds.length > 0) {
        const { data, error } = await supabase
          .from('fish_disease_suitability')
          .select('*')
          .in('condition_id', conditionIds)

        if (error) throw error
        suitabilityData = (data as any[]) || []
      }

      // Check for multimorbidity recommendations if multiple conditions
      let multimorbidityData: any[] = []
      if (conditionIds.length > 1) {
        // Get condition names for combination lookup
        const { data: conditionNamesRaw } = await supabase
          .from('health_conditions')
          .select('id, name')
          .in('id', conditionIds)

        const conditionNames = conditionNamesRaw as any[]

        if (conditionNames && conditionNames.length >= 2) {
          // Sort names to create consistent combination string
          const sortedNames = conditionNames.map(c => c.name).sort()
          const combination = sortedNames.join(' + ')

          const { data } = await supabase
            .from('fish_multimorbidity')
            .select('*')
            .eq('disease_combination', combination)

          multimorbidityData = (data as any[]) || []
        }
      }

      // Create recommendations for each fish
      const newRecommendations: FishRecommendation[] = []

      for (const fish of allFish) {
        // Check multimorbidity first if available
        const multiRec = multimorbidityData.find(m => m.fish_id === fish.id)
        if (multiRec) {
          const recommendation = createRecommendationFromSuitability(
            userId,
            profileId,
            fish,
            multiRec.suitability,
            multiRec.portion_recommendation,
            multiRec.clinical_rationale,
            multiRec.alternatives || []
          )
          newRecommendations.push(recommendation)
          continue
        }

        // Otherwise, aggregate single disease suitabilities
        const fishSuitabilities = suitabilityData.filter(s => s.fish_id === fish.id)
        
        if (fishSuitabilities.length > 0) {
          // Determine overall safety: worst case among conditions
          const safetyCategory = determineSafety(fishSuitabilities)
          const mostRestrictive = fishSuitabilities.find(s => s.suitability === safetyCategory) || fishSuitabilities[0]

          const recommendation = createRecommendationFromSuitability(
            userId,
            profileId,
            fish,
            safetyCategory,
            mostRestrictive.portion_recommendation,
            combineClinicalRationale(fishSuitabilities),
            mostRestrictive.alternatives || []
          )
          newRecommendations.push(recommendation)
        } else {
          // No specific restrictions - base on mercury level
          const safetyCategory = fish.mercuryLevel === 'very-low' || fish.mercuryLevel === 'low'
            ? 'safe'
            : fish.mercuryLevel === 'moderate'
              ? 'moderate'
              : 'avoid'

          const recommendation = createRecommendationFromSuitability(
            userId,
            profileId,
            fish,
            safetyCategory,
            safetyCategory === 'safe' ? '100-150g, 2-3x/week' : safetyCategory === 'moderate' ? '80-100g, 1x/week' : '0g',
            `Based on mercury level: ${fish.mercuryLevel}`,
            []
          )
          newRecommendations.push(recommendation)
        }
      }

      // Delete existing recommendations for this profile
      await supabase
        .from('fish_recommendations')
        .delete()
        .eq('user_id', userId)
        .eq('profile_id', profileId)

      // Insert new recommendations
      const inserts = newRecommendations.map(rec => ({
        user_id: userId,
        profile_id: profileId,
        fish_id: rec.speciesId,
        safety_category: rec.safetyCategory,
        serving_size: rec.servingSize,
        frequency_per_week: rec.frequencyPerWeek,
        frequency_per_month: rec.frequencyPerMonth,
        preparation_tips: rec.preparationTips,
        warnings: rec.warnings,
        alternatives: rec.alternatives,
        reasoning: rec.reasoning,
      }))

      if (inserts.length > 0) {
        await supabase.from('fish_recommendations').insert(inserts as any)
      }

      return { data: newRecommendations, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get recommendation summary
  async getSummary(
    userId: string,
    profileId?: string
  ): Promise<{ data: RecommendationSummary | null; error: Error | null }> {
    try {
      const { data: recommendations, error } = await this.getRecommendations(userId, profileId)

      if (error) throw error

      const summary: RecommendationSummary = {
        safe: recommendations.filter(r => r.safetyCategory === 'safe'),
        moderate: recommendations.filter(r => r.safetyCategory === 'moderate'),
        avoid: recommendations.filter(r => r.safetyCategory === 'avoid'),
        totalAnalyzed: recommendations.length,
        lastUpdated: new Date().toISOString(),
      }

      return { data: summary, error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Get recommendation by ID
  async getById(recommendationId: string): Promise<{ data: FishRecommendation | null; error: Error | null }> {
    try {
      const { data: recRaw, error } = await supabase
        .from('fish_recommendations')
        .select('*')
        .eq('id', recommendationId)
        .single()

      if (error) throw error
      const rec = recRaw as any

      const { data: fish } = await fishService.getById(rec.fish_id)
      if (!fish) throw new Error('Fish not found')

      return { data: transformRecommendation(rec, fish), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Get recommendation by species for a profile
  async getBySpecies(
    userId: string,
    profileId: string,
    fishId: string
  ): Promise<{ data: FishRecommendation | null; error: Error | null }> {
    try {
      const { data: recRaw, error } = await supabase
        .from('fish_recommendations')
        .select('*')
        .eq('user_id', userId)
        .eq('profile_id', profileId)
        .eq('fish_id', fishId)
        .single()

      if (error) throw error
      const rec = recRaw as any

      const { data: fish } = await fishService.getById(rec.fish_id)
      if (!fish) throw new Error('Fish not found')

      return { data: transformRecommendation(rec, fish), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },
}

// Helper functions
function determineSafety(suitabilities: any[]): SafetyCategory {
  // If any condition says avoid, avoid
  if (suitabilities.some(s => s.suitability === 'avoid')) return 'avoid'
  // If any condition says moderate, moderate
  if (suitabilities.some(s => s.suitability === 'moderate')) return 'moderate'
  // Otherwise safe
  return 'safe'
}

function combineClinicalRationale(suitabilities: any[]): string {
  const rationales = suitabilities
    .map(s => s.clinical_rationale)
    .filter(Boolean)
    .slice(0, 3)
  return rationales.join(' ')
}

function createRecommendationFromSuitability(
  userId: string,
  profileId: string,
  fish: FishSpecies,
  suitability: string,
  portionRecommendation: string,
  clinicalRationale: string,
  alternatives: string[]
): FishRecommendation {
  const safetyCategory = suitability === 'suitable' ? 'safe' : suitability as SafetyCategory
  
  // Parse portion recommendation
  const { servingSize, frequencyPerWeek, frequencyPerMonth } = parsePortionRecommendation(
    portionRecommendation,
    safetyCategory
  )

  // Generate warnings
  const warnings: string[] = []
  if (safetyCategory === 'avoid') {
    warnings.push('Not recommended for your health conditions')
  } else if (safetyCategory === 'moderate') {
    warnings.push('Consume in moderation')
    warnings.push('Monitor your response')
  }

  // Generate preparation tips based on safety
  const preparationTips = getPreparationTips(fish, safetyCategory)

  return {
    id: `rec-${Date.now()}-${fish.id}`,
    userId,
    speciesId: fish.id,
    species: fish,
    safetyCategory,
    servingSize,
    frequencyPerWeek,
    frequencyPerMonth,
    preparationTips,
    warnings,
    alternatives,
    reasoning: clinicalRationale,
    createdAt: new Date().toISOString(),
  }
}

function parsePortionRecommendation(
  portionRec: string,
  safetyCategory: SafetyCategory
): { servingSize: string; frequencyPerWeek: number; frequencyPerMonth: number } {
  if (safetyCategory === 'avoid' || portionRec === '0 g' || portionRec === '0g') {
    return { servingSize: 'N/A', frequencyPerWeek: 0, frequencyPerMonth: 0 }
  }

  // Parse strings like "100-120 g, 2-3×/week"
  const match = portionRec.match(/(\d+[-–]?\d*)\s*g?,?\s*(\d+[-–]?\d*)?\s*[×x]?\/?(week|month)?/i)

  let servingSize = '100g'
  let frequencyPerWeek = safetyCategory === 'safe' ? 3 : 1
  let frequencyPerMonth = frequencyPerWeek * 4

  if (match) {
    servingSize = match[1] ? `${match[1]}g` : '100g'
    
    if (match[2]) {
      const freqMatch = match[2].match(/(\d+)/g)
      if (freqMatch) {
        const freq = parseInt(freqMatch[0])
        if (match[3]?.toLowerCase() === 'month') {
          frequencyPerMonth = freq
          frequencyPerWeek = Math.ceil(freq / 4)
        } else {
          frequencyPerWeek = freq
          frequencyPerMonth = freq * 4
        }
      }
    }
  }

  return { servingSize, frequencyPerWeek, frequencyPerMonth }
}

function getPreparationTips(fish: FishSpecies, safetyCategory: SafetyCategory): string[] {
  const tips: string[] = []

  if (safetyCategory === 'avoid') {
    return []
  }

  // General healthy preparation tips
  tips.push('Prefer grilling, baking, or steaming over frying')
  
  if (safetyCategory === 'moderate') {
    tips.push('Keep portions small')
    tips.push('Avoid adding salt during cooking')
  } else {
    tips.push('Use herbs and spices instead of salt')
  }

  if (fish.preparationMethods && fish.preparationMethods.length > 0) {
    tips.push(`Best methods: ${fish.preparationMethods.slice(0, 3).join(', ')}`)
  }

  return tips
}

export default recommendationService
