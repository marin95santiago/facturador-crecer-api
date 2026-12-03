import { v4 as uuidv4 } from 'uuid'
import { Entity } from '../../entities/Entity.entity'
import {
  ElectronicResolution,
  ElectronicResolutionDocumentType,
  EmissionResolutionConfig
} from '../../entities/ElectronicResolution.entity'
import { MissingPropertyException } from '../../exceptions/common/MissingProperty.exception'

export interface LegacyResolutionSnapshot {
  documentType: ElectronicResolutionDocumentType
  resolutionNumber: string
  description: string
  prefix: string
  lastNumber?: number
}

function hasResolutionNumber(value: string | undefined): boolean {
  if (value === undefined) {
    return false
  }

  if (value.trim() === '') {
    return false
  }

  return true
}

function snapshotFromValues(
  documentType: ElectronicResolutionDocumentType,
  resolutionNumber: string | undefined,
  description: string | undefined,
  prefix: string,
  lastNumber: number | undefined
): LegacyResolutionSnapshot | null {
  if (!hasResolutionNumber(resolutionNumber)) {
    return null
  }

  const snapshot: LegacyResolutionSnapshot = {
    documentType,
    resolutionNumber: resolutionNumber ?? '',
    description: description ?? '',
    prefix
  }

  if (lastNumber !== undefined) {
    snapshot.lastNumber = lastNumber
  }

  return snapshot
}

/** Returns whether the entity already stores resolutions in the new array field. */
export function entityHasResolutionsArray(entity: Entity): boolean {
  return Array.isArray(entity.resolutions)
}

/** Reads the legacy flat resolution slots that can be copied into the array. */
export function readLegacyResolutionSnapshots(
  entity: Entity,
  supportDocumentPrefix: string
): LegacyResolutionSnapshot[] {
  const snapshots: LegacyResolutionSnapshot[] = []
  const invoice = snapshotFromValues(
    'invoice',
    entity.resolution,
    entity.resolutionText,
    entity.prefix ?? '',
    entity.lastElectronicBillNumber
  )
  const supportDocument = snapshotFromValues(
    'support_document',
    entity.resolutionDS,
    entity.resolutionTextDS,
    supportDocumentPrefix,
    entity.lastSupportDocumentNumber
  )
  const creditNote = snapshotFromValues(
    'credit_note',
    entity.resolutionNC,
    entity.resolutionTextNC,
    entity.prefixNC ?? '',
    entity.lastCreditNumber
  )
  const creditNoteSupportDocument = snapshotFromValues(
    'credit_note_support_document',
    entity.resolutionNCDS,
    entity.resolutionTextNCDS,
    entity.prefixNCDS ?? '',
    entity.lastCreditSupportDocumentNumber
  )

  if (invoice !== null) {
    snapshots.push(invoice)
  }
  if (supportDocument !== null) {
    snapshots.push(supportDocument)
  }
  if (creditNote !== null) {
    snapshots.push(creditNote)
  }
  if (creditNoteSupportDocument !== null) {
    snapshots.push(creditNoteSupportDocument)
  }

  return snapshots
}

/** Copies legacy flat resolution attributes into electronic resolutions. */
export function buildResolutionsFromLegacyEntity(
  entity: Entity,
  supportDocumentPrefix: string
): ElectronicResolution[] {
  const resolutions: ElectronicResolution[] = []
  const snapshots = readLegacyResolutionSnapshots(entity, supportDocumentPrefix)

  for (const snapshot of snapshots) {
    const resolution: ElectronicResolution = {
      id: uuidv4(),
      resolutionNumber: snapshot.resolutionNumber,
      description: snapshot.description,
      prefix: snapshot.prefix,
      documentType: snapshot.documentType,
      active: true
    }

    if (snapshot.lastNumber !== undefined) {
      resolution.lastNumber = snapshot.lastNumber
    }

    resolutions.push(resolution)
  }

  return resolutions
}

/** Returns whether the value is one of the supported resolution document types. */
export function isElectronicResolutionDocumentType(value: string): value is ElectronicResolutionDocumentType {
  if (value === 'invoice') {
    return true
  }
  if (value === 'support_document') {
    return true
  }
  if (value === 'credit_note') {
    return true
  }
  if (value === 'credit_note_support_document') {
    return true
  }

  return false
}

/** Rejects a consecutive that is missing, infinite, or negative. */
export function assertValidLastNumber(lastNumber: number | undefined): void {
  if (lastNumber === undefined) {
    return
  }

  if (!Number.isFinite(lastNumber) || lastNumber < 0) {
    throw new MissingPropertyException('lastNumber', 'El último consecutivo debe ser un número mayor o igual a cero')
  }
}

/** Returns the active resolution for a document type, if any. */
export function getActiveResolution(
  entity: Entity,
  documentType: ElectronicResolutionDocumentType
): ElectronicResolution | null {
  if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
    return null
  }

  for (const resolution of entity.resolutions) {
    if (resolution.documentType === documentType && resolution.active) {
      return resolution
    }
  }

  return null
}

/** Resolves emission settings from the active resolution. Flat attributes are ignored. */
export function getEmissionResolutionConfig(
  entity: Entity,
  documentType: ElectronicResolutionDocumentType
): EmissionResolutionConfig | null {
  const active = getActiveResolution(entity, documentType)
  if (active === null) {
    return null
  }

  const config: EmissionResolutionConfig = {
    resolution: active.resolutionNumber,
    resolutionText: active.description,
    prefix: active.prefix
  }

  if (active.lastNumber !== undefined) {
    config.lastNumber = active.lastNumber
  }

  return config
}

/** Computes the next document number from the active resolution consecutive. */
export function getNextDocumentNumber(lastNumber: number | undefined): number {
  if (lastNumber !== undefined) {
    return Number(lastNumber + 1)
  }

  return 0
}

/** Returns the resolutions array with the active consecutive updated after a successful emission. */
export function applyLastNumberAfterEmission(
  entity: Entity,
  documentType: ElectronicResolutionDocumentType,
  number: number
): ElectronicResolution[] {
  if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
    return []
  }

  const resolutions: ElectronicResolution[] = []

  for (const resolution of entity.resolutions) {
    if (resolution.documentType === documentType && resolution.active) {
      resolutions.push({ ...resolution, lastNumber: number })
    } else {
      resolutions.push(resolution)
    }
  }

  return resolutions
}

/** Counts active resolutions of one document type. */
export function countActiveResolutions(
  resolutions: ElectronicResolution[],
  documentType: ElectronicResolutionDocumentType
): number {
  let count = 0

  for (const resolution of resolutions) {
    if (resolution.documentType === documentType && resolution.active) {
      count = count + 1
    }
  }

  return count
}

/** Sets one resolution active and deactivates the others of the same document type. */
export function activateResolutionInList(
  resolutions: ElectronicResolution[],
  resolutionId: string
): ElectronicResolution[] {
  let targetType: ElectronicResolutionDocumentType | null = null

  for (const resolution of resolutions) {
    if (resolution.id === resolutionId) {
      targetType = resolution.documentType
      break
    }
  }

  if (targetType === null) {
    return resolutions
  }

  const updated: ElectronicResolution[] = []

  for (const resolution of resolutions) {
    if (resolution.documentType !== targetType) {
      updated.push(resolution)
      continue
    }

    let active = false
    if (resolution.id === resolutionId) {
      active = true
    }

    updated.push({ ...resolution, active })
  }

  return updated
}

/** Deactivates a single resolution by id. */
export function deactivateResolutionInList(
  resolutions: ElectronicResolution[],
  resolutionId: string
): ElectronicResolution[] {
  const updated: ElectronicResolution[] = []

  for (const resolution of resolutions) {
    if (resolution.id === resolutionId) {
      updated.push({ ...resolution, active: false })
    } else {
      updated.push(resolution)
    }
  }

  return updated
}

/** Applies create rules: the new resolution becomes the only active one for its document type. */
export function prependCreatedResolution(
  resolutions: ElectronicResolution[] | undefined,
  newResolution: ElectronicResolution
): ElectronicResolution[] {
  const current = resolutions ?? []
  const updated: ElectronicResolution[] = [{ ...newResolution, active: true }]

  for (const resolution of current) {
    if (resolution.documentType === newResolution.documentType) {
      updated.push({ ...resolution, active: false })
    } else {
      updated.push(resolution)
    }
  }

  return updated
}
