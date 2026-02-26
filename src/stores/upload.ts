import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ImageUpload, IdentificationResult, FishPrediction } from '@/api/types'
import { uploadService } from '@/services/uploadService'
import { fishService } from '@/services/fishService'

export const useUploadStore = defineStore('upload', () => {
  const uploadHistory = ref<ImageUpload[]>([])
  const currentUpload = ref<ImageUpload | null>(null)
  const isProcessing = ref(false)
  const error = ref<string | null>(null)

  async function uploadImage(file: File, userId: string): Promise<ImageUpload | null> {
    error.value = null
    const id = 'img-' + Date.now()
    const previewUrl = URL.createObjectURL(file)

    const upload: ImageUpload = {
      id,
      file,
      previewUrl,
      status: 'uploading',
      progress: 0,
      createdAt: new Date().toISOString(),
    }

    currentUpload.value = upload
    uploadHistory.value.unshift(upload)

    try {
      // Simulate upload progress
      for (let i = 0; i <= 100; i += 20) {
        await new Promise(resolve => setTimeout(resolve, 100))
        upload.progress = i
      }

      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await uploadService.uploadImage(userId, file)
      
      if (uploadError || !uploadData) {
        upload.status = 'error'
        error.value = uploadError?.message || 'Upload failed'
        return null
      }

      // Update local upload with Supabase data
      upload.id = uploadData.id
      upload.previewUrl = uploadData.previewUrl
      upload.status = 'processing'
      isProcessing.value = true

      // Simulate AI processing (in production, this would call a real ML endpoint)
      await new Promise(resolve => setTimeout(resolve, 1500))

      // Generate mock result for demo (in production, would use actual YOLOv8 results)
      const result = await generateIdentificationResult(uploadData.id, userId)
      upload.result = result
      upload.status = 'complete'

      return upload
    } catch (e: any) {
      upload.status = 'error'
      error.value = e.message || 'Upload failed'
      return null
    } finally {
      isProcessing.value = false
    }
  }

  async function generateIdentificationResult(imageId: string, userId: string): Promise<IdentificationResult> {
    // Get all fish from database
    const { data: allFish } = await fishService.getAll()
    
    // Randomly pick a fish for demo (in production, would use actual YOLOv8 model)
    const randomFish = allFish[Math.floor(Math.random() * allFish.length)]
    const predictions: FishPrediction[] = [
      { 
        speciesId: randomFish?.id || '', 
        speciesName: randomFish?.commonName || 'Unknown Fish', 
        confidence: 0.88 + Math.random() * 0.1 
      },
    ]

    const processingTime = 800 + Math.random() * 800

    // Save result to Supabase
    const { data: savedResult, error: saveError } = await uploadService.saveIdentificationResult(
      imageId,
      userId,
      predictions,
      processingTime
    )

    if (savedResult) {
      return savedResult
    }

    // Return local result if save failed
    return {
      id: 'ir-' + Date.now(),
      imageId,
      predictions,
      processingTime,
      createdAt: new Date().toISOString(),
    }
  }

  async function loadHistory(userId: string) {
    error.value = null
    try {
      const { data, error: fetchError } = await uploadService.getUploadHistory(userId)
      if (fetchError) {
        error.value = fetchError.message
        return
      }
      uploadHistory.value = data
    } catch (e: any) {
      error.value = e.message || 'Failed to load history'
    }
  }

  async function clearHistory(userId: string) {
    error.value = null
    try {
      const { error: clearError } = await uploadService.clearHistory(userId)
      if (clearError) {
        error.value = clearError.message
        return
      }
      uploadHistory.value = []
    } catch (e: any) {
      error.value = e.message || 'Failed to clear history'
    }
  }

  async function removeUpload(id: string) {
    error.value = null
    try {
      const { error: deleteError } = await uploadService.deleteUpload(id)
      if (deleteError) {
        error.value = deleteError.message
        return
      }
      const idx = uploadHistory.value.findIndex(u => u.id === id)
      if (idx !== -1) uploadHistory.value.splice(idx, 1)
    } catch (e: any) {
      error.value = e.message || 'Failed to delete upload'
    }
  }

  return {
    uploadHistory,
    currentUpload,
    isProcessing,
    error,
    uploadImage,
    loadHistory,
    clearHistory,
    removeUpload,
  }
})
