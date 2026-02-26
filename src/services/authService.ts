// Authentication service using Supabase Auth
import { supabase } from '@/lib/supabase'
import type { User as AppUser, LoginCredentials, RegisterCredentials } from '@/api/types'

export interface AuthResponse {
  user: AppUser | null
  error: Error | null
}

// Transform Supabase user to app user
function transformUser(supabaseUser: any, profile?: any): AppUser | null {
  if (!supabaseUser) return null
  
  return {
    id: supabaseUser.id,
    email: supabaseUser.email || '',
    fullName: profile?.full_name || supabaseUser.user_metadata?.full_name || '',
    avatarUrl: profile?.avatar_url || supabaseUser.user_metadata?.avatar_url || '',
    createdAt: supabaseUser.created_at || new Date().toISOString(),
    updatedAt: profile?.updated_at || new Date().toISOString(),
  }
}

export const authService = {
  // Sign up with email and password
  async register(credentials: RegisterCredentials): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email: credentials.email,
        password: credentials.password,
        options: {
          data: {
            full_name: credentials.fullName,
          },
        },
      })

      if (error) throw error

      // Create user profile in users table
      if (data.user) {
        const { error: profileError } = await supabase
          .from('users')
          .insert([{
            id: data.user.id,
            email: credentials.email,
            full_name: credentials.fullName,
            role: 'user',
          }] as any)

        if (profileError) {
          console.error('Error creating user profile:', profileError)
        }
      }

      return {
        user: transformUser(data.user, { full_name: credentials.fullName }),
        error: null,
      }
    } catch (error) {
      return { user: null, error: error as Error }
    }
  },

  // Sign in with email and password
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: credentials.email,
        password: credentials.password,
      })

      if (error) throw error

      // Fetch user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user?.id)
        .single()

      return {
        user: transformUser(data.user, profile),
        error: null,
      }
    } catch (error) {
      return { user: null, error: error as Error }
    }
  },

  // Sign out
  async logout(): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.auth.signOut()
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },

  // Get current session
  async getSession(): Promise<AuthResponse> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession()
      
      if (error) throw error
      if (!session?.user) return { user: null, error: null }

      // Fetch user profile
      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single()

      return {
        user: transformUser(session.user, profile),
        error: null,
      }
    } catch (error) {
      return { user: null, error: error as Error }
    }
  },

  // Reset password
  async resetPassword(email: string): Promise<{ error: Error | null }> {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (error) throw error
      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },

  // Update user profile
  async updateProfile(userId: string, updates: Partial<AppUser>): Promise<AuthResponse> {
    try {
      const updateData: Record<string, any> = {
        updated_at: new Date().toISOString(),
      }
      
      if (updates.fullName !== undefined) {
        updateData.full_name = updates.fullName
      }
      if (updates.avatarUrl !== undefined) {
        updateData.avatar_url = updates.avatarUrl
      }

      const { data, error } = await (supabase
        .from('users') as any)
        .update(updateData)
        .eq('id', userId)
        .select()
        .single()

      if (error) throw error

      return {
        user: transformUser(data, data),
        error: null,
      }
    } catch (error) {
      return { user: null, error: error as Error }
    }
  },

  // Subscribe to auth state changes
  onAuthStateChange(callback: (user: AppUser | null) => void) {
    return supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()
        
        callback(transformUser(session.user, profile))
      } else {
        callback(null)
      }
    })
  },
}

export default authService
