// Health profiles service using Supabase
import { supabase } from '@/lib/supabase'
import type { HealthProfile, DietaryPreference } from '@/api/types'
import type { DbHealthProfile, DbProfileCondition, InsertTables, UpdateTables } from '@/types/database'

// Transform database profile to app profile
function transformProfile(dbProfile: DbHealthProfile, conditions: string[] = []): HealthProfile {
  return {
    id: dbProfile.id,
    userId: dbProfile.user_id,
    name: dbProfile.name,
    avatarUrl: dbProfile.avatar_url || undefined,
    isDefault: dbProfile.is_default,
    conditions: conditions,
    allergies: dbProfile.allergies || [],
    medications: dbProfile.medications || [],
    dietaryPreferences: dbProfile.dietary_preferences as DietaryPreference[] || [],
    age: dbProfile.age || undefined,
    weight: dbProfile.weight || undefined,
    height: dbProfile.height || undefined,
    pregnancyStatus: dbProfile.pregnancy_status || 'none',
    notes: dbProfile.notes || undefined,
    createdAt: dbProfile.created_at,
    updatedAt: dbProfile.updated_at,
  }
}

export const profileService = {
  // Get all profiles for a user
  async getProfilesByUserId(userId: string): Promise<{ data: HealthProfile[]; error: Error | null }> {
    try {
      const { data: profilesData, error: profileError } = await supabase
        .from('health_profiles')
        .select('*')
        .eq('user_id', userId)
        .order('is_default', { ascending: false })
        .order('name')

      if (profileError) throw profileError

      const profiles = profilesData as DbHealthProfile[] | null
      if (!profiles || profiles.length === 0) {
        return { data: [], error: null }
      }

      // Get all conditions for these profiles
      const profileIds = profiles.map(p => p.id)
      const { data: conditionsData, error: conditionsError } = await supabase
        .from('profile_conditions')
        .select('*')
        .in('profile_id', profileIds)

      if (conditionsError) throw conditionsError

      // Map conditions to profiles
      const conditions = conditionsData as DbProfileCondition[] | null
      const conditionsMap = new Map<string, string[]>()
      conditions?.forEach(c => {
        const existing = conditionsMap.get(c.profile_id) || []
        existing.push(c.condition_id)
        conditionsMap.set(c.profile_id, existing)
      })

      const transformedProfiles = profiles.map(p => 
        transformProfile(p, conditionsMap.get(p.id) || [])
      )

      return { data: transformedProfiles, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get single profile by ID
  async getProfileById(profileId: string): Promise<{ data: HealthProfile | null; error: Error | null }> {
    try {
      const { data: profileData, error: profileError } = await supabase
        .from('health_profiles')
        .select('*')
        .eq('id', profileId)
        .single()

      if (profileError) throw profileError
      const profile = profileData as DbHealthProfile

      // Get conditions for this profile
      const { data: conditionsData } = await supabase
        .from('profile_conditions')
        .select('condition_id')
        .eq('profile_id', profileId)

      const conditions = conditionsData as DbProfileCondition[] | null
      const conditionIds = conditions?.map(c => c.condition_id) || []

      return { data: transformProfile(profile, conditionIds), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Create new profile
  async createProfile(
    userId: string,
    data: Omit<HealthProfile, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ data: HealthProfile | null; error: Error | null }> {
    try {
      const insertData = {
        user_id: userId,
        name: data.name,
        avatar_url: data.avatarUrl || null,
        is_default: data.isDefault,
        allergies: data.allergies || [],
        medications: data.medications || [],
        dietary_preferences: data.dietaryPreferences || [],
        age: data.age || null,
        weight: data.weight || null,
        height: data.height || null,
        pregnancy_status: data.pregnancyStatus || 'none',
        notes: data.notes || null,
      }

      const { data: profileData, error: profileError } = await supabase
        .from('health_profiles')
        .insert(insertData as any)
        .select()
        .single()

      if (profileError) throw profileError
      const profile = profileData as DbHealthProfile

      // Add conditions if any
      if (data.conditions && data.conditions.length > 0) {
        const conditionInserts = data.conditions.map(conditionId => ({
          profile_id: profile.id,
          condition_id: conditionId,
        }))

        const { error: conditionsError } = await supabase
          .from('profile_conditions')
          .insert(conditionInserts as any)

        if (conditionsError) {
          console.error('Error adding conditions:', conditionsError)
        }
      }

      return { data: transformProfile(profile, data.conditions || []), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Update profile
  async updateProfile(
    profileId: string,
    updates: Partial<HealthProfile>
  ): Promise<{ data: HealthProfile | null; error: Error | null }> {
    try {
      const updateData: Record<string, any> = {}

      if (updates.name !== undefined) updateData.name = updates.name
      if (updates.avatarUrl !== undefined) updateData.avatar_url = updates.avatarUrl
      if (updates.isDefault !== undefined) updateData.is_default = updates.isDefault
      if (updates.allergies !== undefined) updateData.allergies = updates.allergies
      if (updates.medications !== undefined) updateData.medications = updates.medications
      if (updates.dietaryPreferences !== undefined) updateData.dietary_preferences = updates.dietaryPreferences
      if (updates.age !== undefined) updateData.age = updates.age
      if (updates.weight !== undefined) updateData.weight = updates.weight
      if (updates.height !== undefined) updateData.height = updates.height
      if (updates.pregnancyStatus !== undefined) updateData.pregnancy_status = updates.pregnancyStatus
      if (updates.notes !== undefined) updateData.notes = updates.notes

      const { data: profileData, error: profileError } = await (supabase
        .from('health_profiles') as any)
        .update(updateData)
        .eq('id', profileId)
        .select()
        .single()

      if (profileError) throw profileError
      const profile = profileData as DbHealthProfile

      // Update conditions if provided
      if (updates.conditions !== undefined) {
        // Delete existing conditions
        await supabase
          .from('profile_conditions')
          .delete()
          .eq('profile_id', profileId)

        // Insert new conditions
        if (updates.conditions.length > 0) {
          const conditionInserts = updates.conditions.map(conditionId => ({
            profile_id: profileId,
            condition_id: conditionId,
          }))

          await supabase.from('profile_conditions').insert(conditionInserts as any)
        }
      }

      // Get updated conditions
      const { data: conditionsData } = await supabase
        .from('profile_conditions')
        .select('condition_id')
        .eq('profile_id', profileId)

      const conditions = conditionsData as DbProfileCondition[] | null
      const conditionIds = conditions?.map(c => c.condition_id) || []

      return { data: transformProfile(profile, conditionIds), error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Delete profile
  async deleteProfile(profileId: string): Promise<{ error: Error | null }> {
    try {
      // Delete conditions first
      await supabase
        .from('profile_conditions')
        .delete()
        .eq('profile_id', profileId)

      // Delete recommendations
      await supabase
        .from('fish_recommendations')
        .delete()
        .eq('profile_id', profileId)

      // Delete dietitian notes
      await supabase
        .from('dietitian_notes')
        .delete()
        .eq('profile_id', profileId)

      // Delete profile
      const { error } = await supabase
        .from('health_profiles')
        .delete()
        .eq('id', profileId)

      if (error) throw error

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },

  // Set default profile for user
  async setDefaultProfile(userId: string, profileId: string): Promise<{ error: Error | null }> {
    try {
      // Remove default from all user profiles
      await (supabase
        .from('health_profiles') as any)
        .update({ is_default: false })
        .eq('user_id', userId)

      // Set new default
      const { error } = await (supabase
        .from('health_profiles') as any)
        .update({ is_default: true })
        .eq('id', profileId)

      if (error) throw error

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },

  // Create default profile for new user
  async createDefaultProfile(userId: string, userName: string): Promise<{ data: HealthProfile | null; error: Error | null }> {
    return this.createProfile(userId, {
      name: 'My Profile',
      isDefault: true,
      conditions: [],
      allergies: [],
      medications: [],
      dietaryPreferences: [],
      pregnancyStatus: 'none',
    })
  },
}

export default profileService
