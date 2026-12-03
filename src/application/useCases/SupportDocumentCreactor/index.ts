import path from 'path'
import * as dotenv from 'dotenv'
import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { SubscriptionRepository } from '../../../domain/repositories/Subscription.repository'
import { GetEntityByIdService } from '../../../domain/services/entity/GetEntityById.service'
import { RecordSubscriptionDocumentService } from '../../../domain/services/subscription/RecordSubscriptionDocument.service'
import { UnhandledException } from '../../../domain/exceptions/common/Unhandled.exception'
import { supportDocumentPlemsiMapper } from '../../../domain/mappers/supportDocument'
import { SupportDocumentPlemsiService } from '../../../domain/services/supportDocument/supportDocumentPlemsi.service'
import { AxiosResponse } from 'axios'
import {
  applyLastNumberAfterEmission,
  getEmissionResolutionConfig,
  getNextDocumentNumber
} from '../../../domain/services/entity/EntityElectronicResolution.service'

dotenv.config({
  path: path.resolve(__dirname, '../../../../.env')
})

const PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE = process.env.PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE || ''

export class SupportDocumentCreatorUseCase {
  private readonly _entityRepository: EntityRepository
  private readonly _billPlemsiService: SupportDocumentPlemsiService
  private readonly _getEntityByIdService: GetEntityByIdService
  private readonly _recordSubscriptionDocumentService: RecordSubscriptionDocumentService

  constructor (entityRepository: EntityRepository, subscriptionRepository: SubscriptionRepository) {
    this._entityRepository = entityRepository
    this._billPlemsiService = new SupportDocumentPlemsiService()
    this._getEntityByIdService = new GetEntityByIdService(entityRepository)
    this._recordSubscriptionDocumentService = new RecordSubscriptionDocumentService(subscriptionRepository)
  }

  /** Creates a support document in Plemsi and updates the consecutive when the emission is accepted. */
  async run (bill: any): Promise<{ data: AxiosResponse, entityInformation: { apikey: string, number: number }}> {
    try {
      const entity = await this._getEntityByIdService.run(bill.entityId || '')
      if (entity) {
        const emissionConfig = getEmissionResolutionConfig(entity, 'support_document')
        if (emissionConfig === null) {
          throw 'No hay una resolución activa de documento soporte configurada para esta entidad'
        }

        const number = getNextDocumentNumber(emissionConfig.lastNumber)
        bill.number = number
        const dataPlemsi = supportDocumentPlemsiMapper(bill, {
          resolution: emissionConfig.resolution,
          resolutionText: emissionConfig.resolutionText,
          prefix: emissionConfig.prefix
        })

        // Validate and create bill on DIAN
        const response = await this._billPlemsiService.run(dataPlemsi, entity.apiKeyPlemsi ?? '')

        if (response.data.success || response.data.errCode === PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE) {
          const resolutions = applyLastNumberAfterEmission(entity, 'support_document', number)
          await this._entityRepository.saveResolutions(entity.id, resolutions)

          try {
            await this._recordSubscriptionDocumentService.run(entity.id)
          } catch (error) {
            console.error('Failed to record subscription document', { entityId: entity.id, error })
          }

          const regex = /(https?:\/\/[^\s]+)/g
          const matches = response.data.data.QRCode.match(regex)
          let url = undefined
          if (matches !== null && matches.length > 0) {
            url = matches[0]
          }
          return { data: {...response.data, preview: url }, entityInformation: { apikey: entity.apiKeyPlemsi ?? '', number: number }}
        } else {
          throw 'Error al crear el documento soporte ante la DIAN'
        }
      } else {
        throw 'No se encontró la entidad'
      }
  
    } catch (error) {
      throw new UnhandledException(`Documento soporte, error: ${error}`)
    }
  }
}
