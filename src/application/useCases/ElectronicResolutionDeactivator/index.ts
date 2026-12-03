import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ElectronicResolution } from '../../../domain/entities/ElectronicResolution.entity'
import {
  countActiveResolutions,
  deactivateResolutionInList,
  entityHasResolutionsArray
} from '../../../domain/services/entity/EntityElectronicResolution.service'
import { ElectronicResolutionsNotMigratedException } from '../../../domain/exceptions/entity/ElectronicResolutionsNotMigrated.exception'
import { LastActiveResolutionCannotBeDeactivatedException } from '../../../domain/exceptions/entity/LastActiveResolutionCannotBeDeactivated.exception'

export class ElectronicResolutionDeactivatorUseCase {
  private readonly _entityRepository: EntityRepository

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
  }

  /** Deactivates a single electronic resolution. */
  async run (entityId: string, resolutionId: string): Promise<ElectronicResolution[]> {
    const entity = await this._entityRepository.getById(entityId)
    if (entity === null) {
      throw new Error('Entidad no encontrada')
    }

    if (!entityHasResolutionsArray(entity) || entity.resolutions === undefined) {
      throw new ElectronicResolutionsNotMigratedException()
    }

    let targetDocumentType: ElectronicResolution['documentType'] | null = null
    let targetIsActive = false

    for (const resolution of entity.resolutions) {
      if (resolution.id === resolutionId) {
        targetDocumentType = resolution.documentType
        targetIsActive = resolution.active
        break
      }
    }

    if (targetDocumentType === null) {
      throw new Error('Resolución no encontrada')
    }

    if (targetIsActive && countActiveResolutions(entity.resolutions, targetDocumentType) <= 1) {
      throw new LastActiveResolutionCannotBeDeactivatedException()
    }

    const resolutions = deactivateResolutionInList(entity.resolutions, resolutionId)

    await this._entityRepository.saveResolutions(entity.id, resolutions)

    return resolutions
  }
}