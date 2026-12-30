import { AttributeValue } from '@aws-sdk/client-dynamodb'
import {
  ElectronicResolution,
  ElectronicResolutionDocumentType
} from 'domain/entities/ElectronicResolution.entity'
import { isElectronicResolutionDocumentType } from '../../../../domain/services/entity/EntityElectronicResolution.service'

function isDocumentType(value: string | undefined): value is ElectronicResolutionDocumentType {
  if (value === undefined) {
    return false
  }

  return isElectronicResolutionDocumentType(value)
}

/** Reads the resolutions array from a DynamoDB entity item. Missing attribute stays undefined. */
export function parseElectronicResolutionsFromItem(
  item: Record<string, AttributeValue>
): ElectronicResolution[] | undefined {
  if (item.resolutions?.L === undefined) {
    return undefined
  }

  const resolutions: ElectronicResolution[] = []

  for (const entry of item.resolutions.L) {
    const resolutionItem = entry.M
    if (resolutionItem === undefined) {
      continue
    }

    const documentType = resolutionItem.documentType?.S
    if (!isDocumentType(documentType)) {
      continue
    }

    const resolution: ElectronicResolution = {
      id: resolutionItem.id?.S ?? '',
      resolutionNumber: resolutionItem.resolutionNumber?.S ?? '',
      description: resolutionItem.description?.S ?? '',
      prefix: resolutionItem.prefix?.S ?? '',
      documentType,
      active: false
    }

    if (resolutionItem.active?.BOOL === true) {
      resolution.active = true
    }

    if (resolutionItem.lastNumber?.N !== undefined) {
      resolution.lastNumber = Number(resolutionItem.lastNumber.N)
    }

    if (resolutionItem.startDate?.S !== undefined) {
      resolution.startDate = resolutionItem.startDate.S
    }

    if (resolutionItem.endDate?.S !== undefined) {
      resolution.endDate = resolutionItem.endDate.S
    }

    resolutions.push(resolution)
  }

  return resolutions
}
