// Fish species service using Supabase
import { supabase } from '@/lib/supabase'
import type { FishSpecies, FishNutrition, MercuryLevel, SafetyCategory } from '@/api/types'
import type { DbFishSpecies, DbFishNutrition, DbFishDiseaseSuitability } from '@/types/database'

// Transform database fish to app fish
function transformFish(dbFish: DbFishSpecies, dbNutrition?: DbFishNutrition): FishSpecies {
  return {
    id: dbFish.id,
    commonName: dbFish.common_name,
    scientificName: dbFish.scientific_name,
    imageUrl: dbFish.image_url || '/placeholder-fish.jpg',
    description: dbFish.description,
    nutrition: dbNutrition ? transformNutrition(dbNutrition) : getDefaultNutrition(),
    mercuryLevel: dbFish.mercury_level as MercuryLevel,
    safetyCategory: mapMercuryToSafety(dbFish.mercury_level),
    habitat: dbFish.habitat,
    season: dbFish.season || [],
    preparationMethods: dbFish.preparation_methods || [],
  }
}

function transformNutrition(dbNutrition: DbFishNutrition): FishNutrition {
  return {
    calories: dbNutrition.energy_kcal_100g,
    protein: dbNutrition.protein_g_100g,
    totalFat: dbNutrition.fat_g_100g,
    omega3: dbNutrition.omega3_g_100g * 1000, // Convert to mg
    omega6: 0,
    cholesterol: 0,
    sodium: dbNutrition.sodium_mg_100g,
    potassium: dbNutrition.potassium_mg_100g,
    iron: 0,
    calcium: dbNutrition.calcium_mg_100g,
    vitaminD: dbNutrition.vitamin_d_mcg_100g,
    vitaminB12: dbNutrition.vitamin_b12_mcg_100g,
    selenium: 0,
    mercury: 0,
  }
}

function getDefaultNutrition(): FishNutrition {
  return {
    calories: 0,
    protein: 0,
    totalFat: 0,
    omega3: 0,
    omega6: 0,
    cholesterol: 0,
    sodium: 0,
    potassium: 0,
    iron: 0,
    calcium: 0,
    vitaminD: 0,
    vitaminB12: 0,
    selenium: 0,
    mercury: 0,
  }
}

function mapMercuryToSafety(mercuryLevel: string): SafetyCategory {
  switch (mercuryLevel) {
    case 'very-low':
    case 'low':
      return 'safe'
    case 'moderate':
      return 'moderate'
    case 'high':
    case 'very-high':
      return 'avoid'
    default:
      return 'moderate'
  }
}

export interface FishDiseaseSuitability {
  fishId: string
  conditionId: string
  suitability: 'recommended' | 'moderate' | 'avoid'
  portionRecommendation: string
  clinicalRationale: string
  alternatives: string[]
}

export const fishService = {
  // Get all fish species with nutrition data
  async getAll(): Promise<{ data: FishSpecies[]; error: Error | null }> {
    try {
      const { data: fishData, error: fishError } = await supabase
        .from('fish_species')
        .select('*')
        .order('common_name')

      if (fishError) throw fishError

      const { data: nutritionData, error: nutritionError } = await supabase
        .from('fish_nutrition')
        .select('*')

      if (nutritionError) throw nutritionError

      const nutritionMap = new Map<string, DbFishNutrition>()
      const nutritions = nutritionData as DbFishNutrition[] | null
      nutritions?.forEach((n) => nutritionMap.set(n.fish_id, n))

      const fishes = fishData as DbFishSpecies[] | null
      const fish = fishes?.map((f) => transformFish(f, nutritionMap.get(f.id))) || []

      return { data: fish, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get fish by ID with nutrition
  async getById(id: string): Promise<{ data: FishSpecies | null; error: Error | null }> {
    try {
      const { data: fishData, error: fishError } = await supabase
        .from('fish_species')
        .select('*')
        .eq('id', id)
        .single()

      if (fishError) throw fishError

      const { data: nutritionData } = await supabase
        .from('fish_nutrition')
        .select('*')
        .eq('fish_id', id)
        .single()

      return { data: transformFish(fishData as DbFishSpecies, (nutritionData || undefined) as DbFishNutrition | undefined), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Search fish by name
  async searchByName(query: string): Promise<{ data: FishSpecies[]; error: Error | null }> {
    try {
      const { data: fishData, error } = await supabase
        .from('fish_species')
        .select('*')
        .or(`common_name.ilike.%${query}%,scientific_name.ilike.%${query}%,local_name.ilike.%${query}%`)

      if (error) throw error

      const { data: nutritionData } = await supabase.from('fish_nutrition').select('*')

      const nutritionMap = new Map<string, DbFishNutrition>()
      const nutritions = nutritionData as DbFishNutrition[] | null
      nutritions?.forEach((n) => nutritionMap.set(n.fish_id, n))

      const fishes = fishData as DbFishSpecies[] | null
      const fish = fishes?.map((f) => transformFish(f, nutritionMap.get(f.id))) || []

      return { data: fish, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get fish by mercury level
  async getByMercuryLevel(level: MercuryLevel): Promise<{ data: FishSpecies[]; error: Error | null }> {
    try {
      const { data: fishData, error } = await supabase
        .from('fish_species')
        .select('*')
        .eq('mercury_level', level)

      if (error) throw error

      const { data: nutritionData } = await supabase.from('fish_nutrition').select('*')

      const nutritionMap = new Map<string, DbFishNutrition>()
      const nutritions = nutritionData as DbFishNutrition[] | null
      nutritions?.forEach((n) => nutritionMap.set(n.fish_id, n))

      const fishes = fishData as DbFishSpecies[] | null
      const fish = fishes?.map((f) => transformFish(f, nutritionMap.get(f.id))) || []

      return { data: fish, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get disease suitability for a fish
  async getDiseaseSuitability(
    fishId: string
  ): Promise<{ data: FishDiseaseSuitability[]; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('fish_disease_suitability')
        .select('*')
        .eq('fish_id', fishId)

      if (error) throw error

      const suitabilityData = data as DbFishDiseaseSuitability[] | null
      const suitability: FishDiseaseSuitability[] =
        suitabilityData?.map((s) => ({
          fishId: s.fish_id,
          conditionId: s.condition_id,
          suitability: s.suitability as 'recommended' | 'moderate' | 'avoid',
          portionRecommendation: s.portion_recommendation,
          clinicalRationale: s.clinical_rationale,
          alternatives: s.alternatives || [],
        })) || []

      return { data: suitability, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get fish suitability for a specific condition
  async getSuitabilityForCondition(
    conditionId: string
  ): Promise<{ data: (FishDiseaseSuitability & { fish: FishSpecies })[]; error: Error | null }> {
    try {
      const { data: suitabilityData, error: suitabilityError } = await supabase
        .from('fish_disease_suitability')
        .select('*, fish_species(*)')
        .eq('condition_id', conditionId)

      if (suitabilityError) throw suitabilityError

      const { data: nutritionData } = await supabase.from('fish_nutrition').select('*')

      const nutritionMap = new Map<string, DbFishNutrition>()
      const nutritions = nutritionData as DbFishNutrition[] | null
      nutritions?.forEach((n) => nutritionMap.set(n.fish_id, n))

      const suitabilities = suitabilityData as (DbFishDiseaseSuitability & { fish_species: DbFishSpecies })[] | null
      const results =
        suitabilities?.map((s) => ({
          fishId: s.fish_id,
          conditionId: s.condition_id,
          suitability: s.suitability as 'recommended' | 'moderate' | 'avoid',
          portionRecommendation: s.portion_recommendation,
          clinicalRationale: s.clinical_rationale,
          alternatives: s.alternatives || [],
          fish: transformFish(s.fish_species, nutritionMap.get(s.fish_id)),
        })) || []

      return { data: results, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get multimorbidity recommendations
  async getMultimorbidityRecommendations(
    diseaseCombination: string
  ): Promise<{ data: any[]; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('fish_multimorbidity')
        .select('*, fish_species(*)')
        .eq('disease_combination', diseaseCombination)

      if (error) throw error

      return { data: data || [], error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get all fish suitability for multiple conditions (for profiles)
  async getSuitabilityForConditions(
    conditionIds: string[]
  ): Promise<{ data: Map<string, FishDiseaseSuitability[]>; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('fish_disease_suitability')
        .select('*')
        .in('condition_id', conditionIds)

      if (error) throw error

      const suitabilityMap = new Map<string, FishDiseaseSuitability[]>()
      const suitabilityData = data as DbFishDiseaseSuitability[] | null

      suitabilityData?.forEach((s) => {
        const existing = suitabilityMap.get(s.fish_id) || []
        existing.push({
          fishId: s.fish_id,
          conditionId: s.condition_id,
          suitability: s.suitability as 'recommended' | 'moderate' | 'avoid',
          portionRecommendation: s.portion_recommendation,
          clinicalRationale: s.clinical_rationale,
          alternatives: s.alternatives || [],
        })
        suitabilityMap.set(s.fish_id, existing)
      })

      return { data: suitabilityMap, error: null }
    } catch (error) {
      return { data: new Map(), error: error as Error }
    }
  },
}

export default fishService
