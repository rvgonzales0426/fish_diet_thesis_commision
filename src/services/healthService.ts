// Health conditions service using Supabase
import { supabase } from '@/lib/supabase'
import type { HealthCondition, HealthConditionCategory } from '@/api/types'
import type { DbHealthCondition } from '@/types/database'

// Transform database condition to app condition
function transformCondition(dbCondition: DbHealthCondition): HealthCondition {
  return {
    id: dbCondition.id,
    name: dbCondition.name,
    category: dbCondition.category as HealthConditionCategory,
    description: dbCondition.description,
    icon: dbCondition.icon,
  }
}

export const healthService = {
  // Get all health conditions
  async getAllConditions(): Promise<{ data: HealthCondition[]; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('health_conditions')
        .select('*')
        .order('name')

      if (error) throw error

      const conditions = data?.map(transformCondition) || []
      return { data: conditions, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get condition by ID
  async getConditionById(id: string): Promise<{ data: HealthCondition | null; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('health_conditions')
        .select('*')
        .eq('id', id)
        .single()

      if (error) throw error

      return { data: transformCondition(data), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Get conditions by category
  async getConditionsByCategory(
    category: HealthConditionCategory
  ): Promise<{ data: HealthCondition[]; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('health_conditions')
        .select('*')
        .eq('category', category)
        .order('name')

      if (error) throw error

      const conditions = data?.map(transformCondition) || []
      return { data: conditions, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get conditions by IDs
  async getConditionsByIds(ids: string[]): Promise<{ data: HealthCondition[]; error: Error | null }> {
    try {
      if (ids.length === 0) return { data: [], error: null }

      const { data, error } = await supabase
        .from('health_conditions')
        .select('*')
        .in('id', ids)

      if (error) throw error

      const conditions = data?.map(transformCondition) || []
      return { data: conditions, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Search conditions
  async searchConditions(query: string): Promise<{ data: HealthCondition[]; error: Error | null }> {
    try {
      const { data, error } = await supabase
        .from('health_conditions')
        .select('*')
        .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
        .order('name')

      if (error) throw error

      const conditions = data?.map(transformCondition) || []
      return { data: conditions, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },
}

export default healthService
