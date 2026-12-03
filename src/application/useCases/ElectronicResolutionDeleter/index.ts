import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import { entityHasResolutionsArray } from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ActiveResolutionCannotBeDeletedException } from '../../../domain/exceptions/entity/ActiveResolutionCannotBeDeleted.exception'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'

export class ElectronicResolutionDeleterUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Deletes an inactive electronic resolution from the entity. */
  async run (entityId: string, resolutionId: string): Promise<ElectronicResolution[]> {
    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    const target = entity.resolutions.find(resolution => resolution.id === resolutionId)
    if (target === undefined) {
      throw new Error('Resolución no encontrada')
    }

    if (target.active) {
      throw new ActiveResolutionCannotBeDeletedException()
    }

    const resolutions: ElectronicResolution[] = []
    for (const resolution of entity.resolutions) {
      if (resolution.id !== resolutionId) {
        resolutions.push(resolution)
      }
    }

    await this._entityRepository.saveResolutions(entity.id, resolutions)

    return resolutions
  }
}