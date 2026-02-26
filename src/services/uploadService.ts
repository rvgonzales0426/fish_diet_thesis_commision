// Upload and identification service using Supabase
import { supabase } from '@/lib/supabase'
import type { ImageUpload, IdentificationResult, FishPrediction } from '@/api/types'

export const uploadService = {
  // Upload image to Supabase storage
  async uploadImage(
    userId: string,
    file: File
  ): Promise<{ data: ImageUpload | null; error: Error | null }> {
    try {
      // Generate unique filename
      const timestamp = Date.now()
      const extension = file.name.split('.').pop() || 'jpg'
      const storagePath = `${userId}/${timestamp}.${extension}`

      // Upload to Supabase storage
      const { data: storageData, error: storageError } = await supabase.storage
        .from('fish-images')
        .upload(storagePath, file, {
          cacheControl: '3600',
          upsert: false,
        })

      if (storageError) throw storageError

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('fish-images')
        .getPublicUrl(storagePath)

      // Create record in database
      const { data: upload, error: dbError } = await supabase
        .from('image_uploads')
        .insert({
          user_id: userId,
          image_url: urlData.publicUrl,
          storage_path: storagePath,
          status: 'processing',
        } as any)
        .select()
        .single()

      if (dbError) throw dbError

      const uploadData = upload as any
      const imageUpload: ImageUpload = {
        id: uploadData.id,
        previewUrl: urlData.publicUrl,
        status: 'processing',
        progress: 100,
        createdAt: uploadData.created_at,
      }

      return { data: imageUpload, error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Save identification result
  async saveIdentificationResult(
    imageId: string,
    userId: string,
    predictions: FishPrediction[],
    processingTimeMs: number
  ): Promise<{ data: IdentificationResult | null; error: Error | null }> {
    try {
      // Create identification result
      const { data: result, error: resultError } = await supabase
        .from('identification_results')
        .insert({
          image_id: imageId,
          user_id: userId,
          processing_time_ms: processingTimeMs,
          model_version: 'yolov8s-seg-v1',
        } as any)
        .select()
        .single()

      if (resultError) throw resultError

      const resultData = result as any

      // Save predictions
      const predictionInserts = predictions.map(pred => ({
        result_id: resultData.id,
        fish_id: pred.speciesId || null,
        species_name: pred.speciesName,
        confidence: pred.confidence,
        bounding_box: pred.boundingBox ? JSON.stringify(pred.boundingBox) : null,
      }))

      await supabase.from('fish_predictions').insert(predictionInserts as any)

      // Update image status
      await (supabase
        .from('image_uploads') as any)
        .update({ status: 'complete' })
        .eq('id', imageId)

      const identificationResult: IdentificationResult = {
        id: resultData.id,
        imageId: imageId,
        predictions: predictions,
        processingTime: processingTimeMs,
        createdAt: resultData.created_at,
      }

      return { data: identificationResult, error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Get upload history for a user
  async getUploadHistory(
    userId: string,
    limit: number = 20
  ): Promise<{ data: ImageUpload[]; error: Error | null }> {
    try {
      const { data: uploadsData, error } = await supabase
        .from('image_uploads')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)

      if (error) throw error

      const uploads = uploadsData as any[]

      // Get identification results for completed uploads
      const completedIds = uploads
        ?.filter(u => u.status === 'complete')
        .map(u => u.id) || []

      let resultsMap = new Map<string, IdentificationResult>()

      if (completedIds.length > 0) {
        const { data: resultsData } = await supabase
          .from('identification_results')
          .select('*, fish_predictions(*)')
          .in('image_id', completedIds)

        const results = resultsData as any[]

        results?.forEach(r => {
          const predictions: FishPrediction[] = r.fish_predictions?.map((p: any) => ({
            speciesId: p.fish_id || '',
            speciesName: p.species_name,
            confidence: p.confidence,
            boundingBox: p.bounding_box ? JSON.parse(p.bounding_box) : undefined,
          })) || []

          resultsMap.set(r.image_id, {
            id: r.id,
            imageId: r.image_id,
            predictions,
            processingTime: r.processing_time_ms,
            createdAt: r.created_at,
          })
        })
      }

      const imageUploads: ImageUpload[] = uploads?.map(u => ({
        id: u.id,
        previewUrl: u.image_url,
        status: u.status,
        progress: u.status === 'complete' ? 100 : 50,
        result: resultsMap.get(u.id),
        createdAt: u.created_at,
      })) || []

      return { data: imageUploads, error: null }
    } catch (error) {
      return { data: [], error: error as Error }
    }
  },

  // Get identification result for an image
  async getIdentificationResult(
    imageId: string
  ): Promise<{ data: IdentificationResult | null; error: Error | null }> {
    try {
      const { data: resultData, error } = await supabase
        .from('identification_results')
        .select('*, fish_predictions(*)')
        .eq('image_id', imageId)
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          // No result found yet
          return { data: null, error: null }
        }
        throw error
      }

      const result = resultData as any

      const predictions: FishPrediction[] = result.fish_predictions?.map((p: any) => ({
        speciesId: p.fish_id || '',
        speciesName: p.species_name,
        confidence: p.confidence,
        boundingBox: p.bounding_box ? JSON.parse(p.bounding_box) : undefined,
      })) || []

      const identificationResult: IdentificationResult = {
        id: result.id,
        imageId: result.image_id,
        predictions,
        processingTime: result.processing_time_ms,
        createdAt: result.created_at,
      }

      return { data: identificationResult, error: null }
    } catch (error) {
      return { data: null, error: error as Error }
    }
  },

  // Delete upload
  async deleteUpload(uploadId: string): Promise<{ error: Error | null }> {
    try {
      // Get upload to get storage path
      const { data: uploadData, error: fetchError } = await supabase
        .from('image_uploads')
        .select('storage_path')
        .eq('id', uploadId)
        .single()

      if (fetchError) throw fetchError

      const upload = uploadData as any

      // Delete from storage
      if (upload?.storage_path) {
        await supabase.storage.from('fish-images').remove([upload.storage_path])
      }

      // Delete predictions
      const { data: resultData } = await supabase
        .from('identification_results')
        .select('id')
        .eq('image_id', uploadId)
        .single()

      const result = resultData as any

      if (result) {
        await supabase.from('fish_predictions').delete().eq('result_id', result.id)
        await supabase.from('identification_results').delete().eq('id', result.id)
      }

      // Delete upload record
      const { error } = await supabase.from('image_uploads').delete().eq('id', uploadId)

      if (error) throw error

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },

  // Clear all uploads for a user
  async clearHistory(userId: string): Promise<{ error: Error | null }> {
    try {
      // Get all uploads
      const { data: uploadsData } = await supabase
        .from('image_uploads')
        .select('id, storage_path')
        .eq('user_id', userId)

      const uploads = uploadsData as any[]

      if (uploads && uploads.length > 0) {
        // Delete from storage
        const storagePaths = uploads.map(u => u.storage_path).filter(Boolean)
        if (storagePaths.length > 0) {
          await supabase.storage.from('fish-images').remove(storagePaths)
        }

        // Delete predictions and results
        const uploadIds = uploads.map(u => u.id)
        
        const { data: resultsData } = await supabase
          .from('identification_results')
          .select('id')
          .in('image_id', uploadIds)

        const results = resultsData as any[]

        if (results && results.length > 0) {
          const resultIds = results.map(r => r.id)
          await supabase.from('fish_predictions').delete().in('result_id', resultIds)
          await supabase.from('identification_results').delete().in('id', resultIds)
        }

        // Delete uploads
        await supabase.from('image_uploads').delete().eq('user_id', userId)
      }

      return { error: null }
    } catch (error) {
      return { error: error as Error }
    }
  },
}

export default uploadService
