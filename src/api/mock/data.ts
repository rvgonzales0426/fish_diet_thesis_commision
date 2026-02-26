import type {
  User,
  FishSpecies,
  FishRecommendation,
  HealthCondition,
  HealthProfile,
  UserHealthProfile,
  ImageUpload,
  IdentificationResult,
  Patient,
  DietitianNote,
  RecommendationSummary,
} from '@/api/types'

// ========================================
// Mock Users
// ========================================
export const mockUsers: User[] = [
  {
    id: 'u1',
    email: 'maria@example.com',
    fullName: 'Maria Santos',
    avatarUrl: '',
    createdAt: '2025-06-01T00:00:00Z',
    updatedAt: '2025-12-15T00:00:00Z',
  },
]

export const mockCurrentUser: User = mockUsers[0]

// ========================================
// Mock Health Profiles (examples for demo)
// ========================================
export const mockHealthProfiles: HealthProfile[] = [
  {
    id: 'profile-u1-default',
    userId: 'u1',
    name: 'My Profile',
    isDefault: true,
    conditions: ['hc1', 'hc2'], // Hypertension, Type 2 Diabetes
    allergies: ['shellfish'],
    medications: ['Metformin', 'Lisinopril'],
    dietaryPreferences: ['low-sodium', 'low-mercury'],
    age: 45,
    weight: 68,
    height: 165,
    pregnancyStatus: 'none',
    createdAt: '2025-06-01T00:00:00Z',
    updatedAt: '2026-01-15T00:00:00Z',
  },
  {
    id: 'profile-u1-patient1',
    userId: 'u1',
    name: 'Patient John',
    isDefault: false,
    conditions: ['hc3', 'hc4'], // Chronic Kidney Disease, Heart Disease
    allergies: [],
    medications: ['Atorvastatin'],
    dietaryPreferences: ['high-omega3', 'low-sodium'],
    age: 62,
    weight: 82,
    height: 178,
    pregnancyStatus: 'none',
    notes: 'Patient prefers grilled fish. Avoid high-potassium options.',
    createdAt: '2025-09-15T00:00:00Z',
    updatedAt: '2026-01-10T00:00:00Z',
  },
  {
    id: 'profile-u1-mom',
    userId: 'u1',
    name: 'Mom',
    isDefault: false,
    conditions: ['hc7'], // Hypothyroidism
    allergies: [],
    medications: ['Levothyroxine'],
    dietaryPreferences: ['high-omega3'],
    age: 68,
    weight: 60,
    height: 160,
    pregnancyStatus: 'none',
    notes: 'Selenium-rich fish beneficial for thyroid.',
    createdAt: '2025-11-01T00:00:00Z',
    updatedAt: '2025-12-20T00:00:00Z',
  },
]

// ========================================
// Mock Health Conditions
// ========================================
export const mockHealthConditions: HealthCondition[] = [
  { id: 'hc1', name: 'Hypertension', category: 'cardiovascular', description: 'High blood pressure requiring low-sodium diet', icon: '❤️' },
  { id: 'hc2', name: 'Type 2 Diabetes', category: 'metabolic', description: 'Insulin resistance requiring controlled carb intake', icon: '🩸' },
  { id: 'hc3', name: 'Chronic Kidney Disease', category: 'renal', description: 'Reduced kidney function requiring protein/potassium monitoring', icon: '🫘' },
  { id: 'hc4', name: 'Heart Disease', category: 'cardiovascular', description: 'Cardiovascular condition benefiting from omega-3', icon: '🫀' },
  { id: 'hc5', name: 'Gout', category: 'metabolic', description: 'Excess uric acid requiring purine restriction', icon: '🦴' },
  { id: 'hc6', name: 'Rheumatoid Arthritis', category: 'autoimmune', description: 'Autoimmune inflammation may benefit from omega-3', icon: '🤲' },
  { id: 'hc7', name: 'Hypothyroidism', category: 'metabolic', description: 'Underactive thyroid benefiting from selenium-rich fish', icon: '🦋' },
  { id: 'hc8', name: 'Asthma', category: 'respiratory', description: 'Chronic airway condition potentially improved by omega-3', icon: '🌬️' },
  { id: 'hc9', name: 'IBS', category: 'gastrointestinal', description: 'Irritable bowel syndrome requiring careful food choices', icon: '🫃' },
  { id: 'hc10', name: 'Multiple Sclerosis', category: 'neurological', description: 'Neurological condition with anti-inflammatory dietary needs', icon: '🧠' },
]

// ========================================
// Mock Health Profile
// ========================================
export const mockHealthProfile: UserHealthProfile = {
  id: 'hp1',
  userId: 'u1',
  name: 'My Health Profile',
  isDefault: true,
  conditions: ['hc1', 'hc4'],
  allergies: ['shellfish'],
  medications: ['Lisinopril', 'Aspirin'],
  dietaryPreferences: ['low-sodium', 'high-omega3'],
  age: 52,
  weight: 68,
  height: 160,
  pregnancyStatus: 'none',
  createdAt: '2025-12-01T00:00:00Z',
  updatedAt: '2025-12-15T00:00:00Z',
}

// ========================================
// Mock Fish Species
// ========================================
export const mockFishSpecies: FishSpecies[] = [
  {
    id: 'fs1',
    commonName: 'Salmon (Atlantic)',
    scientificName: 'Salmo salar',
    imageUrl: '/mock/salmon.jpg',
    description: 'Rich in omega-3 fatty acids, excellent for heart health. Farm-raised and wild varieties available.',
    nutrition: {
      calories: 208, protein: 20.4, totalFat: 13.4, omega3: 2260, omega6: 620,
      cholesterol: 55, sodium: 59, potassium: 363, iron: 0.8, calcium: 12,
      vitaminD: 526, vitaminB12: 3.2, selenium: 36.5, mercury: 0.022,
    },
    mercuryLevel: 'very-low',
    safetyCategory: 'safe',
    habitat: 'North Atlantic, Pacific',
    season: ['year-round'],
    preparationMethods: ['baked', 'grilled', 'steamed', 'poached'],
  },
  {
    id: 'fs2',
    commonName: 'Tilapia',
    scientificName: 'Oreochromis niloticus',
    imageUrl: '/mock/tilapia.jpg',
    description: 'Mild-flavored freshwater fish, widely farmed. Lower in omega-3 than cold-water fish.',
    nutrition: {
      calories: 128, protein: 26.2, totalFat: 2.7, omega3: 240, omega6: 210,
      cholesterol: 57, sodium: 56, potassium: 302, iron: 0.7, calcium: 14,
      vitaminD: 124, vitaminB12: 1.6, selenium: 54.4, mercury: 0.013,
    },
    mercuryLevel: 'very-low',
    safetyCategory: 'safe',
    habitat: 'Freshwater, Tropical',
    season: ['year-round'],
    preparationMethods: ['pan-fried', 'baked', 'steamed', 'grilled'],
  },
  {
    id: 'fs3',
    commonName: 'Tuna (Yellowfin)',
    scientificName: 'Thunnus albacares',
    imageUrl: '/mock/tuna.jpg',
    description: 'Popular deep-sea fish with moderate mercury levels. Limit consumption frequency.',
    nutrition: {
      calories: 144, protein: 23.4, totalFat: 4.9, omega3: 1290, omega6: 180,
      cholesterol: 47, sodium: 45, potassium: 441, iron: 0.8, calcium: 4,
      vitaminD: 82, vitaminB12: 2.1, selenium: 90.6, mercury: 0.354,
    },
    mercuryLevel: 'moderate',
    safetyCategory: 'moderate',
    habitat: 'Tropical and Subtropical Oceans',
    season: ['spring', 'summer'],
    preparationMethods: ['seared', 'grilled', 'raw (sashimi)'],
  },
  {
    id: 'fs4',
    commonName: 'Sardines',
    scientificName: 'Sardina pilchardus',
    imageUrl: '/mock/sardines.jpg',
    description: 'Small, nutrient-dense fish packed with omega-3, calcium, and vitamin D. Very low mercury.',
    nutrition: {
      calories: 208, protein: 24.6, totalFat: 11.5, omega3: 1480, omega6: 110,
      cholesterol: 142, sodium: 505, potassium: 397, iron: 2.9, calcium: 382,
      vitaminD: 193, vitaminB12: 8.9, selenium: 52.7, mercury: 0.013,
    },
    mercuryLevel: 'very-low',
    safetyCategory: 'safe',
    habitat: 'Mediterranean, Atlantic',
    season: ['spring', 'summer', 'fall'],
    preparationMethods: ['canned', 'grilled', 'baked'],
  },
  {
    id: 'fs5',
    commonName: 'Swordfish',
    scientificName: 'Xiphias gladius',
    imageUrl: '/mock/swordfish.jpg',
    description: 'Large predatory fish with HIGH mercury levels. Should be avoided by sensitive populations.',
    nutrition: {
      calories: 172, protein: 28.0, totalFat: 5.7, omega3: 870, omega6: 200,
      cholesterol: 66, sodium: 81, potassium: 418, iron: 0.5, calcium: 5,
      vitaminD: 558, vitaminB12: 1.7, selenium: 57.4, mercury: 0.995,
    },
    mercuryLevel: 'very-high',
    safetyCategory: 'avoid',
    habitat: 'Tropical and Temperate Oceans',
    season: ['summer', 'fall'],
    preparationMethods: ['grilled', 'broiled'],
  },
  {
    id: 'fs6',
    commonName: 'Mackerel (Atlantic)',
    scientificName: 'Scomber scombrus',
    imageUrl: '/mock/mackerel.jpg',
    description: 'Excellent omega-3 source, lower mercury than King Mackerel. Great for heart health.',
    nutrition: {
      calories: 262, protein: 23.9, totalFat: 17.8, omega3: 2670, omega6: 440,
      cholesterol: 75, sodium: 90, potassium: 314, iron: 1.6, calcium: 12,
      vitaminD: 643, vitaminB12: 8.7, selenium: 44.1, mercury: 0.050,
    },
    mercuryLevel: 'low',
    safetyCategory: 'safe',
    habitat: 'North Atlantic',
    season: ['fall', 'winter'],
    preparationMethods: ['smoked', 'grilled', 'baked', 'canned'],
  },
  {
    id: 'fs7',
    commonName: 'Bangus (Milkfish)',
    scientificName: 'Chanos chanos',
    imageUrl: '/mock/bangus.jpg',
    description: 'Popular in Southeast Asia. Good protein source, moderate omega-3, very low mercury.',
    nutrition: {
      calories: 148, protein: 22.4, totalFat: 6.7, omega3: 680, omega6: 290,
      cholesterol: 52, sodium: 72, potassium: 292, iron: 0.6, calcium: 51,
      vitaminD: 100, vitaminB12: 2.8, selenium: 33, mercury: 0.015,
    },
    mercuryLevel: 'very-low',
    safetyCategory: 'safe',
    habitat: 'Indo-Pacific, Freshwater/Brackish',
    season: ['year-round'],
    preparationMethods: ['fried', 'grilled', 'sinigang', 'smoked'],
  },
  {
    id: 'fs8',
    commonName: 'King Mackerel',
    scientificName: 'Scomberomorus cavalla',
    imageUrl: '/mock/king-mackerel.jpg',
    description: 'Large mackerel species with HIGH mercury. Avoid frequent consumption.',
    nutrition: {
      calories: 134, protein: 20.3, totalFat: 5.4, omega3: 1200, omega6: 260,
      cholesterol: 58, sodium: 158, potassium: 401, iron: 0.5, calcium: 11,
      vitaminD: 200, vitaminB12: 9.5, selenium: 36.5, mercury: 0.730,
    },
    mercuryLevel: 'high',
    safetyCategory: 'avoid',
    habitat: 'Western Atlantic',
    season: ['summer'],
    preparationMethods: ['grilled', 'smoked'],
  },
]

// ========================================
// Mock Recommendations
// ========================================
export const mockRecommendations: FishRecommendation[] = [
  {
    id: 'r1', userId: 'u1', speciesId: 'fs1', species: mockFishSpecies[0],
    safetyCategory: 'safe', servingSize: '100-150g', frequencyPerWeek: 3, frequencyPerMonth: 12,
    preparationTips: ['Bake at 200°C for 15 min', 'Avoid deep frying', 'Season with herbs instead of salt'],
    warnings: [], alternatives: ['Mackerel (Atlantic)', 'Sardines'],
    reasoning: 'Excellent omega-3 content supports cardiovascular health. Very low mercury.',
    createdAt: '2025-12-01T00:00:00Z',
  },
  {
    id: 'r2', userId: 'u1', speciesId: 'fs3', species: mockFishSpecies[2],
    safetyCategory: 'moderate', servingSize: '85-100g', frequencyPerWeek: 1, frequencyPerMonth: 3,
    preparationTips: ['Grill or sear lightly', 'Avoid raw consumption if immunocompromised'],
    warnings: ['Moderate mercury — limit to 1 serving/week', 'Monitor with your physician'],
    alternatives: ['Salmon', 'Sardines'],
    reasoning: 'Good omega-3 but moderate mercury requires limited consumption with hypertension.',
    createdAt: '2025-12-01T00:00:00Z',
  },
  {
    id: 'r3', userId: 'u1', speciesId: 'fs5', species: mockFishSpecies[4],
    safetyCategory: 'avoid', servingSize: 'N/A', frequencyPerWeek: 0, frequencyPerMonth: 0,
    preparationTips: [],
    warnings: ['Very high mercury (0.995 ppm)', 'Contraindicated for hypertension and heart disease', 'Can exacerbate cardiovascular symptoms'],
    alternatives: ['Salmon', 'Mackerel (Atlantic)', 'Bangus'],
    reasoning: 'Very high mercury level is dangerous for patients with cardiovascular conditions.',
    createdAt: '2025-12-01T00:00:00Z',
  },
  {
    id: 'r4', userId: 'u1', speciesId: 'fs4', species: mockFishSpecies[3],
    safetyCategory: 'safe', servingSize: '100-120g', frequencyPerWeek: 4, frequencyPerMonth: 16,
    preparationTips: ['Bake or grill whole', 'Rinse canned sardines to reduce sodium'],
    warnings: ['High sodium in canned varieties — rinse before eating'],
    alternatives: ['Salmon', 'Mackerel (Atlantic)'],
    reasoning: 'Outstanding omega-3 and calcium content. Very low mercury. Note: high sodium in canned form.',
    createdAt: '2025-12-01T00:00:00Z',
  },
  {
    id: 'r5', userId: 'u1', speciesId: 'fs7', species: mockFishSpecies[6],
    safetyCategory: 'safe', servingSize: '120-150g', frequencyPerWeek: 3, frequencyPerMonth: 12,
    preparationTips: ['Grill or bake with minimal oil', 'Use vinegar-based marinade'],
    warnings: [], alternatives: ['Tilapia', 'Salmon'],
    reasoning: 'Locally available, affordable, very low mercury. Good protein for heart patients.',
    createdAt: '2025-12-01T00:00:00Z',
  },
]

export const mockRecommendationSummary: RecommendationSummary = {
  safe: mockRecommendations.filter(r => r.safetyCategory === 'safe'),
  moderate: mockRecommendations.filter(r => r.safetyCategory === 'moderate'),
  avoid: mockRecommendations.filter(r => r.safetyCategory === 'avoid'),
  totalAnalyzed: 5,
  lastUpdated: '2025-12-15T00:00:00Z',
}

// ========================================
// Mock Identification Result
// ========================================
export const mockIdentificationResult: IdentificationResult = {
  id: 'ir1',
  imageId: 'img1',
  predictions: [
    { speciesId: 'fs1', speciesName: 'Salmon (Atlantic)', confidence: 0.94 },
    { speciesId: 'fs6', speciesName: 'Mackerel (Atlantic)', confidence: 0.04 },
    { speciesId: 'fs3', speciesName: 'Tuna (Yellowfin)', confidence: 0.02 },
  ],
  processingTime: 1240,
  createdAt: '2025-12-15T10:30:00Z',
}

// ========================================
// Mock Upload History
// ========================================
export const mockUploadHistory: ImageUpload[] = [
  {
    id: 'img1', previewUrl: '/mock/salmon.jpg', status: 'complete', progress: 100,
    result: mockIdentificationResult, createdAt: '2025-12-15T10:30:00Z',
  },
  {
    id: 'img2', previewUrl: '/mock/tilapia.jpg', status: 'complete', progress: 100,
    result: {
      id: 'ir2', imageId: 'img2',
      predictions: [{ speciesId: 'fs2', speciesName: 'Tilapia', confidence: 0.91 }],
      processingTime: 980, createdAt: '2025-12-14T08:15:00Z',
    },
    createdAt: '2025-12-14T08:15:00Z',
  },
]

// ========================================
// Mock Patients (for Dietitian)
// ========================================
export const mockPatients: Patient[] = [
  {
    id: 'p1', user: mockUsers[0], healthProfile: mockHealthProfile,
    assignedDietitianId: 'd1', recommendations: mockRecommendations,
    notes: [
      { id: 'n1', patientId: 'p1', dietitianId: 'd1', content: 'Patient is following low-sodium diet well. Continue monitoring blood pressure.', type: 'general', createdAt: '2025-12-10T00:00:00Z' },
      { id: 'n2', patientId: 'p1', dietitianId: 'd1', content: 'Recommend increasing sardine intake for calcium.', type: 'recommendation', createdAt: '2025-12-12T00:00:00Z' },
    ],
    status: 'active', lastVisit: '2025-12-12T00:00:00Z',
  },
]
