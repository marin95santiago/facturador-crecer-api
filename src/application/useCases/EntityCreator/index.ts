import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { ExistEntityByDocumentService } from '../../../domain/services/entity/ExistEntityByDocument.service'
import { EntityAlreadyExistException } from '../../../domain/exceptions/entity/EntityAlreadyExist.exception'
import { Entity } from '../../../domain/entities/Entity.entity'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'
import { buildResolutionsFromLegacyEntity } from '../../../domain/services/entity/EntityElectronicResolution.service'

const DEFAULT_SUPPORT_DOCUMENT_PREFIX = 'SETT'

export class EntityCreatorUseCase {
  private readonly _entityRepository: EntityRepository
  private readonly _existEntityByDocumentService: ExistEntityByDocumentService

  constructor (entityRepository: EntityRepository) {
    this._entityRepository = entityRepository
    this._existEntityByDocumentService = new ExistEntityByDocumentService(entityRepository)
  }

  /** Creates an entity and copies any flat resolution fields into resolutions once. */
  async run (body: Entity): Promise<Entity> {
    if (body.name === undefined || body.name === '') throw new MissingPropertyException('name')
    if (body.entityTypeCode === undefined || body.entityTypeCode === '') throw new MissingPropertyException('entityTypeCode')
    if (body.document === undefined || body.document === '') throw new MissingPropertyException('document')
    if (body.dv === undefined || body.dv === 0) throw new MissingPropertyException('dv')
    if (body.signatories === undefined || body.signatories.length === 0) throw new MissingPropertyException('signatories')

    const existEntity: boolean = await this._existEntityByDocumentService.run(body.document)
    if (existEntity) throw new EntityAlreadyExistException()

    if (body.planExpiredAt === undefined) {
      body.planExpiredAt = new Date().toISOString()
    }

    if (!Array.isArray(body.resolutions)) {
      let supportDocumentPrefix = DEFAULT_SUPPORT_DOCUMENT_PREFIX
      const configuredPrefix = process.env.PREFIX_SUPPORT_DOCUMENT_PLEMSI
      if (configuredPrefix !== undefined && configuredPrefix.trim() !== '') {
        supportDocumentPrefix = configuredPrefix.trim()
      }
      body.resolutions = buildResolutionsFromLegacyEntity(body, supportDocumentPrefix)
    }

    await this._entityRepository.save(body)

    return body
  }
}
