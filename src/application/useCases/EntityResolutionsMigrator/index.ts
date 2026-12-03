import { Entity } from '../../../domain/entities/Entity.entity'
import {
  ElectronicResolution,
  ElectronicResolutionDocumentType
} from '../../../domain/entities/ElectronicResolution.entity'
import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import {
  buildResolutionsFromLegacyEntity,
  entityHasResolutionsArray,
  LegacyResolutionSnapshot,
  readLegacyResolutionSnapshots
} from '../../../domain/services/entity/EntityElectronicResolution.service'

const DEFAULT_SUPPORT_DOCUMENT_PREFIX = 'SETT'

export type EntityResolutionMigrationStatus = 'created' | 'skipped' | 'empty' | 'failed'

export interface MigratedResolutionSummary {
  documentType: ElectronicResolutionDocumentType
  documentTypeLabel: string
  resolutionNumber: string
  prefix: string
  lastNumber?: number
  active: boolean
}

export interface EntityResolutionMigrationResult {
  id: string
  name: string
  document: string
  status: EntityResolutionMigrationStatus
  matchesLegacy: boolean
  legacy: LegacyResolutionSnapshot[]
  resolutions: MigratedResolutionSummary[]
  warnings: string[]
}

export interface EntityResolutionsMigrationSummary {
  ready: boolean
  message: string
  supportDocumentPrefix: string
  supportDocumentPrefixSource: 'environment' | 'default'
  entitiesUpdated: number
  entitiesSkipped: number
  entitiesEmpty: number
  entitiesFailed: number
  resolutionsCreated: number
  resolutionsCreatedByType: Record<string, number>
  warningCount: number
  notes: string[]
  entities: EntityResolutionMigrationResult[]
}

function documentTypeLabel(documentType: ElectronicResolutionDocumentType): string {
  if (documentType === 'invoice') {
    return 'Factura electrónica'
  }
  if (documentType === 'support_document') {
    return 'Documento soporte'
  }
  if (documentType === 'credit_note') {
    return 'Nota crédito'
  }

  return 'Nota crédito documento soporte'
}

function resolveSupportDocumentPrefix(): { prefix: string, source: 'environment' | 'default' } {
  const configured = process.env.PREFIX_SUPPORT_DOCUMENT_PLEMSI
  if (configured !== undefined && configured.trim() !== '') {
    return {
      prefix: configured.trim(),
      source: 'environment'
    }
  }

  return {
    prefix: DEFAULT_SUPPORT_DOCUMENT_PREFIX,
    source: 'default'
  }
}

function toResolutionSummary(resolution: ElectronicResolution): MigratedResolutionSummary {
  const summary: MigratedResolutionSummary = {
    documentType: resolution.documentType,
    documentTypeLabel: documentTypeLabel(resolution.documentType),
    resolutionNumber: resolution.resolutionNumber,
    prefix: resolution.prefix,
    active: resolution.active
  }

  if (resolution.lastNumber !== undefined) {
    summary.lastNumber = resolution.lastNumber
  }

  return summary
}

function sameLastNumber(left: number | undefined, right: number | undefined): boolean {
  if (left === undefined && right === undefined) {
    return true
  }

  return left === right
}

function activeResolutions(
  resolutions: ElectronicResolution[],
  documentType: ElectronicResolutionDocumentType
): ElectronicResolution[] {
  const matches: ElectronicResolution[] = []

  for (const resolution of resolutions) {
    if (resolution.documentType === documentType && resolution.active) {
      matches.push(resolution)
    }
  }

  return matches
}

/** Compares the stored resolutions with the legacy flat attributes. */
function resolutionsMatchLegacy(
  resolutions: ElectronicResolution[],
  snapshots: LegacyResolutionSnapshot[]
): boolean {
  if (resolutions.length !== snapshots.length) {
    return false
  }

  for (const snapshot of snapshots) {
    const matches = activeResolutions(resolutions, snapshot.documentType)
    if (matches.length !== 1) {
      return false
    }

    const resolution = matches[0]
    if (resolution.resolutionNumber !== snapshot.resolutionNumber) {
      return false
    }
    if (resolution.prefix !== snapshot.prefix) {
      return false
    }
    if (!sameLastNumber(resolution.lastNumber, snapshot.lastNumber)) {
      return false
    }
  }

  return true
}

/** Warns when a consecutive exists without a resolution number to copy. */
function pushOrphanWarnings(entity: Entity, resolutions: ElectronicResolution[], warnings: string[]): boolean {
  let foundOrphan = false

  if (entity.lastElectronicBillNumber !== undefined && activeResolutions(resolutions, 'invoice').length === 0) {
    warnings.push('Hay último consecutivo de factura y no hay número de resolución de factura para copiar.')
    foundOrphan = true
  }
  if (entity.lastSupportDocumentNumber !== undefined && activeResolutions(resolutions, 'support_document').length === 0) {
    warnings.push('Hay último consecutivo de documento soporte y no hay número de resolución para copiar.')
    foundOrphan = true
  }
  if (entity.lastCreditNumber !== undefined && activeResolutions(resolutions, 'credit_note').length === 0) {
    warnings.push('Hay último consecutivo de nota crédito y no hay número de resolución para copiar.')
    foundOrphan = true
  }
  if (entity.lastCreditSupportDocumentNumber !== undefined && activeResolutions(resolutions, 'credit_note_support_document').length === 0) {
    warnings.push('Hay último consecutivo de nota crédito de documento soporte y no hay número de resolución para copiar.')
    foundOrphan = true
  }

  return foundOrphan
}

function pushResolutionWarnings(
  resolutions: ElectronicResolution[],
  supportDocumentPrefixSource: 'environment' | 'default',
  warnings: string[]
): void {
  for (const resolution of resolutions) {
    const label = documentTypeLabel(resolution.documentType)
    if (resolution.prefix.trim() === '') {
      warnings.push(`La resolución de ${label} ${resolution.resolutionNumber} quedó sin prefijo.`)
    }
    if (resolution.documentType === 'support_document' && supportDocumentPrefixSource === 'default') {
      warnings.push(`El prefijo de documento soporte (${resolution.prefix}) salió del valor por defecto ${DEFAULT_SUPPORT_DOCUMENT_PREFIX} porque PREFIX_SUPPORT_DOCUMENT_PLEMSI no está definido.`)
    }
  }
}

export class EntityResolutionsMigratorUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Copies legacy flat resolution attributes into entity.resolutions and reports every entity. */
  async run (): Promise<EntityResolutionsMigrationSummary> {
    const supportDocumentPrefix = resolveSupportDocumentPrefix()
    const entities = await this._entityRepository.getAll()
    const summary: EntityResolutionsMigrationSummary = {
      ready: false,
      message: '',
      supportDocumentPrefix: supportDocumentPrefix.prefix,
      supportDocumentPrefixSource: supportDocumentPrefix.source,
      entitiesUpdated: 0,
      entitiesSkipped: 0,
      entitiesEmpty: 0,
      entitiesFailed: 0,
      resolutionsCreated: 0,
      resolutionsCreatedByType: {},
      warningCount: 0,
      notes: [
        'Los atributos planos no se modifican ni se borran.',
        'La facturación sigue leyendo los atributos planos.',
        'Una entidad que ya tiene resolutions no se vuelve a copiar. Si el resultado no coincide, hay que borrar ese atributo y ejecutar de nuevo.'
      ],
      entities: []
    }

    for (const entity of entities) {
      const result = await this.migrateEntity(entity, supportDocumentPrefix.prefix, supportDocumentPrefix.source)
      summary.entities.push(result)
      summary.warningCount = summary.warningCount + result.warnings.length

      if (result.status === 'created') {
        summary.entitiesUpdated = summary.entitiesUpdated + 1
        summary.resolutionsCreated = summary.resolutionsCreated + result.resolutions.length
        for (const resolution of result.resolutions) {
          const current = summary.resolutionsCreatedByType[resolution.documentType] ?? 0
          summary.resolutionsCreatedByType[resolution.documentType] = current + 1
        }
      } else if (result.status === 'empty') {
        summary.entitiesEmpty = summary.entitiesEmpty + 1
        summary.entitiesUpdated = summary.entitiesUpdated + 1
      } else if (result.status === 'skipped') {
        summary.entitiesSkipped = summary.entitiesSkipped + 1
      } else {
        summary.entitiesFailed = summary.entitiesFailed + 1
      }
    }

    summary.ready = this.isReady(summary)
    if (summary.ready) {
      summary.message = 'Todas las entidades quedaron con resolutions y sin advertencias.'
    } else {
      summary.message = 'La copia terminó, pero hay entidades para revisar antes de la fase 2. ready es false.'
    }

    return summary
  }

  /** Copies one entity and records warnings without stopping the rest of the run. */
  private async migrateEntity(
    entity: Entity,
    supportDocumentPrefix: string,
    supportDocumentPrefixSource: 'environment' | 'default'
  ): Promise<EntityResolutionMigrationResult> {
    const legacy = readLegacyResolutionSnapshots(entity, supportDocumentPrefix)
    const result: EntityResolutionMigrationResult = {
      id: entity.id,
      name: entity.name,
      document: entity.document,
      status: 'failed',
      matchesLegacy: false,
      legacy,
      resolutions: [],
      warnings: []
    }

    try {
      if (entityHasResolutionsArray(entity) && entity.resolutions !== undefined) {
        result.status = 'skipped'
        for (const resolution of entity.resolutions) {
          result.resolutions.push(toResolutionSummary(resolution))
        }
        result.matchesLegacy = resolutionsMatchLegacy(entity.resolutions, legacy)
        if (entity.resolutions.length === 0) {
          result.warnings.push('Ya tenía resolutions vacío. No se volvió a copiar.')
        }
        if (!result.matchesLegacy) {
          result.warnings.push('resolutions no coincide con los atributos planos. Esta corrida no lo volvió a copiar.')
        }
        pushResolutionWarnings(entity.resolutions, supportDocumentPrefixSource, result.warnings)
        return result
      }

      const resolutions = buildResolutionsFromLegacyEntity(entity, supportDocumentPrefix)
      await this._entityRepository.saveResolutions(entity.id, resolutions)

      for (const resolution of resolutions) {
        result.resolutions.push(toResolutionSummary(resolution))
      }
      result.matchesLegacy = resolutionsMatchLegacy(resolutions, legacy)
      const foundOrphan = pushOrphanWarnings(entity, resolutions, result.warnings)
      if (foundOrphan) {
        result.matchesLegacy = false
      }
      pushResolutionWarnings(resolutions, supportDocumentPrefixSource, result.warnings)

      if (resolutions.length === 0) {
        result.status = 'empty'
        result.warnings.push('No había resoluciones planas para copiar. Se guardó resolutions como arreglo vacío.')
      } else {
        result.status = 'created'
      }

      if (!result.matchesLegacy) {
        result.warnings.push('Lo guardado en resolutions no coincide con los atributos planos.')
      }

      return result
    } catch (error) {
      console.error('Failed to migrate entity resolutions', { entityId: entity.id, error })
      result.status = 'failed'
      result.matchesLegacy = false
      result.warnings.push('No se pudo guardar resolutions.')
      if (error instanceof Error && error.message !== '') {
        result.warnings.push(error.message)
      }
      return result
    }
  }

  /** Ready means every entity was copied, matches the flat attributes, and has no warnings. */
  private isReady(summary: EntityResolutionsMigrationSummary): boolean {
    if (summary.entitiesFailed > 0) {
      return false
    }
    if (summary.warningCount > 0) {
      return false
    }

    for (const entity of summary.entities) {
      if (!entity.matchesLegacy) {
        return false
      }
    }

    return true
  }
}
