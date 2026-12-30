export const ELECTRONIC_RESOLUTION_DOCUMENT_TYPES = [
  'invoice',
  'support_document',
  'credit_note',
  'credit_note_support_document',
  'payroll'
] as const

export type ElectronicResolutionDocumentType = typeof ELECTRONIC_RESOLUTION_DOCUMENT_TYPES[number]

export interface ElectronicResolution {
  id: string
  resolutionNumber: string
  description: string
  prefix: string
  lastNumber?: number
  startDate?: string
  endDate?: string
  documentType: ElectronicResolutionDocumentType
  active: boolean
}

export interface EmissionResolutionConfig {
  resolution: string
  resolutionText: string
  prefix: string
  lastNumber?: number
}
