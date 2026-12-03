import { v4 as uuidv4 } from 'uuid'
import { Entity } from '../../entities/Entity.entity'
import {
  ElectronicResolution,
  ElectronicResolutionDocumentType
} from '../../entities/ElectronicResolution.entity'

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
