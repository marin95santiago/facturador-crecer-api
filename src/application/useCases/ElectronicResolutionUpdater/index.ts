import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import { entityHasResolutionsArray, assertValidLastNumber } from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'

export interface UpdateElectronicResolutionPayload {
  resolutionNumber: string
  description: string
  prefix: string
  lastNumber?: number
  startDate?: string
  endDate?: string
}

export class ElectronicResolutionUpdaterUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Updates an electronic resolution without changing its active flag or document type. */
  async run (
    entityId: string,
    resolutionId: string,
    payload: UpdateElectronicResolutionPayload
  ): Promise<ElectronicResolution[]> {
    if (payload.resolutionNumber === undefined || payload.resolutionNumber.trim() === '') {
      throw new MissingPropertyException('resolutionNumber')
    }
    if (payload.description === undefined || payload.description.trim() === '') {
      throw new MissingPropertyException('description')
    }
    if (payload.prefix === undefined || payload.prefix.trim() === '') {
      throw new MissingPropertyException('prefix')
    }
    assertValidLastNumber(payload.lastNumber)

    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    let found = false
    const resolutions: ElectronicResolution[] = []

    for (const resolution of entity.resolutions) {
      if (resolution.id !== resolutionId) {
        resolutions.push(resolution)
        continue
      }

      found = true
      const updated: ElectronicResolution = {
        ...resolution,
        resolutionNumber: payload.resolutionNumber.trim(),
        description: payload.description.trim(),
        prefix: payload.prefix.trim()
      }

      if (payload.lastNumber !== undefined) {
        updated.lastNumber = payload.lastNumber
      }

      if (payload.startDate !== undefined) {
        if (payload.startDate.trim() === '') {
          delete updated.startDate
        } else {
          updated.startDate = payload.startDate.trim()
        }
      }

      if (payload.endDate !== undefined) {
        if (payload.endDate.trim() === '') {
          delete updated.endDate
        } else {
          updated.endDate = payload.endDate.trim()
        }
      }

      resolutions.push(updated)
    }

    if (!found) {
      throw new Error('Resolución no encontrada')
    }

    await this._entityRepository.saveResolutions(entity.id, resolutions)

    return resolutions
  }
}