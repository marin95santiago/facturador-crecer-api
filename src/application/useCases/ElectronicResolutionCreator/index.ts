import { v4 as uuidv4 } from 'uuid'
import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import {
  entityHasResolutionsArray,
  isElectronicResolutionDocumentType,
  assertValidLastNumber,
  prependCreatedResolution
} from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'

export interface CreateElectronicResolutionPayload {
  resolutionNumber: string
  description: string
  prefix: string
  lastNumber?: number
  startDate?: string
  endDate?: string
  documentType: ElectronicResolution['documentType']
}

export class ElectronicResolutionCreatorUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Creates an electronic resolution and marks it as the active one for its document type. */
  async run (entityId: string, payload: CreateElectronicResolutionPayload): Promise<ElectronicResolution[]> {
    if (payload.resolutionNumber === undefined || payload.resolutionNumber.trim() === '') {
      throw new MissingPropertyException('resolutionNumber')
    }
    if (payload.description === undefined || payload.description.trim() === '') {
      throw new MissingPropertyException('description')
    }
    if (payload.prefix === undefined || payload.prefix.trim() === '') {
      throw new MissingPropertyException('prefix')
    }
    if (payload.documentType === undefined) {
      throw new MissingPropertyException('documentType')
    }
    if (!isElectronicResolutionDocumentType(payload.documentType)) {
      throw new MissingPropertyException('documentType', 'El tipo de documento no es válido')
    }
    assertValidLastNumber(payload.lastNumber)

    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity)) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    const newResolution: ElectronicResolution = {
      id: uuidv4(),
      resolutionNumber: payload.resolutionNumber.trim(),
      description: payload.description.trim(),
      prefix: payload.prefix.trim(),
      documentType: payload.documentType,
      active: true
    }

    if (payload.lastNumber !== undefined) {
      newResolution.lastNumber = payload.lastNumber
    }

    if (payload.startDate !== undefined && payload.startDate.trim() !== '') {
      newResolution.startDate = payload.startDate.trim()
    }

    if (payload.endDate !== undefined && payload.endDate.trim() !== '') {
      newResolution.endDate = payload.endDate.trim()
    }

    const resolutions = prependCreatedResolution(entity.resolutions, newResolution)

    await this._entityRepository.saveResolutions(entity.id, resolutions)

    return resolutions
  }
}