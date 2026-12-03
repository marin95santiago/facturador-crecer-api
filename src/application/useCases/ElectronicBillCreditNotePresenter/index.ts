import { PlemsiDocumentService } from '../../../domain/services/electronicBill/PlemsiDocument.service'
import { RecordSubscriptionDocumentService } from '../../../domain/services/subscription/RecordSubscriptionDocument.service'
import { DynamoDBEntityRepository } from '../../../infrastructure/implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { DynamoDBSubscriptionRepository } from '../../../infrastructure/implementations/AWS/dynamoDB/DynamoDBSubscriptionRepository'
import { UnhandledException } from '../../../domain/exceptions/common/Unhandled.exception'
import {
  applyLastNumberAfterEmission,
  getEmissionResolutionConfig,
  getNextDocumentNumber
} from '../../../domain/services/entity/EntityElectronicResolution.service'

/** Presents a credit note for an electronic invoice and stores the next consecutive after Plemsi accepts it. */
export class ElectronicBillCreditNotePresenterUseCase {
  private readonly _plemsiDocumentService: PlemsiDocumentService

  constructor () {
    this._plemsiDocumentService = new PlemsiDocumentService()
  }

  /** Presents a credit note for the given invoice number using the invoice prefix when provided. */
  async run (entityId: string, billNumber: number, invoicePrefix?: string): Promise<unknown> {
    const dynamoDBEntityRepository = new DynamoDBEntityRepository()

    const entity = await dynamoDBEntityRepository.getById(entityId)
    if (!entity) {
      throw new Error('Entidad no encontrada')
    }

    const emissionConfig = getEmissionResolutionConfig(entity, 'credit_note')
    if (emissionConfig === null) {
      throw new Error('No hay una resolución activa de nota crédito configurada para esta entidad')
    }

    const invoiceData = await this._plemsiDocumentService.getElectronicInvoice(entity, billNumber, invoicePrefix)

    if (!invoiceData) {
      throw new UnhandledException('Factura electrónica no encontrada')
    }

    const creditNoteData = await this._plemsiDocumentService.buildCreditNoteFromInvoice(invoiceData.data, entity)
    const creditNoteNumber = getNextDocumentNumber(emissionConfig.lastNumber)
    const resolutions = applyLastNumberAfterEmission(entity, 'credit_note', creditNoteNumber)
    await dynamoDBEntityRepository.saveResolutions(entity.id, resolutions)

    try {
      const recordSubscriptionDocumentService = new RecordSubscriptionDocumentService(new DynamoDBSubscriptionRepository())
      await recordSubscriptionDocumentService.run(entityId)
    } catch (error) {
      console.error('Failed to record subscription document', { entityId, error })
    }

    return creditNoteData
  }
}

