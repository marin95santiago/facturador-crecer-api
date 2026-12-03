export type ElectronicResolutionDocumentType =
  | 'invoice'
  | 'support_document'
  | 'credit_note'
  | 'credit_note_support_document'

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
