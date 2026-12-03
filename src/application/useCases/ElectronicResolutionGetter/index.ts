import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import { entityHasResolutionsArray } from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'

export class ElectronicResolutionGetterUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Lists electronic resolutions for the entity. */
  async run (entityId: string): Promise<ElectronicResolution[]> {
    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    return entity.resolutions
  }
}