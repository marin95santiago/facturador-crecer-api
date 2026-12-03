import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { entityHasResolutionsArray } from '../../../domain/services/entity/EntityElectronicResolution.service'

export interface EntityResolutionsCleanupSummary {
  entitiesCleaned: number
  entitiesSkipped: number
  entitiesFailed: number
  message: string
}

export class EntityResolutionsCleanupUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Removes legacy flat resolution attributes from entities that already have resolutions. */
  async run (): Promise<EntityResolutionsCleanupSummary> {
    const entities = await this._entityRepository.getAll()
    const summary: EntityResolutionsCleanupSummary = {
      entitiesCleaned: 0,
      entitiesSkipped: 0,
      entitiesFailed: 0,
      message: ''
    }

    for (const entity of entities) {
      if (!entityHasResolutionsArray(entity)) {
        summary.entitiesSkipped = summary.entitiesSkipped + 1
        continue
      }

      try {
        await this._entityRepository.removeLegacyResolutionAttributes(entity.id)
        summary.entitiesCleaned = summary.entitiesCleaned + 1
      } catch (error) {
        console.error('Failed to remove legacy resolution attributes', { entityId: entity.id, error })
        summary.entitiesFailed = summary.entitiesFailed + 1
      }
    }

    if (summary.entitiesFailed > 0) {
      summary.message = 'El borrado terminó con entidades que no se pudieron limpiar.'
    } else {
      summary.message = 'Se eliminaron los atributos planos de las entidades que ya tenían resolutions.'
    }
    return summary
  }
}
