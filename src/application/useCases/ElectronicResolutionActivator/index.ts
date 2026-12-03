import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import {
  activateResolutionInList,
  entityHasResolutionsArray
} from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'

export class ElectronicResolutionActivatorUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Activates a resolution and deactivates the others of the same document type. */
  async run (entityId: string, resolutionId: string): Promise<ElectronicResolution[]> {
    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    const exists = entity.resolutions.some(resolution => resolution.id === resolutionId)
    if (!exists) {
      throw new Error('Resolución no encontrada')
    }

    const resolutions = activateResolutionInList(entity.resolutions, resolutionId)

    await this._entityRepository.saveResolutions(entity.id, resolutions)

    return resolutions
  }
}