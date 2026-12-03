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

const PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE = process.env.PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE || ''

/** Presents a support-document credit note in Plemsi for the given support document CUDE. */
export class SupportDocumentCreditNotePresenterUseCase {
  /** Runs the NCDS presentation flow and updates the entity consecutive on success. */
  async run(entityId: string, cude: string): Promise<unknown> {
    const dynamoDBEntityRepository = new DynamoDBEntityRepository()
    const plemsiDocumentService = new PlemsiDocumentService()

    const entity = await dynamoDBEntityRepository.getById(entityId)
    if (!entity) {
      throw new Error('Entidad no encontrada')
    }

    const emissionConfig = getEmissionResolutionConfig(entity, 'credit_note_support_document')
    if (emissionConfig === null) {
      throw new Error('No hay una resolución activa de nota crédito de documento soporte configurada para esta entidad')
    }

    const supportDocumentResponse = await plemsiDocumentService.getElectronicSupportDocument(entity, cude)
    const supportDocumentData = supportDocumentResponse?.data as Record<string, unknown> | undefined

    if (!supportDocumentData) {
      throw new UnhandledException('Documento soporte no encontrado')
    }

    const creditNoteNumber = getNextDocumentNumber(emissionConfig.lastNumber)

    const creditNoteResponse = await plemsiDocumentService.buildCreditNoteSupportDocumentFromSupportDocument(
      supportDocumentData,
      entity,
      creditNoteNumber
    ) as { success?: boolean; errCode?: string }

    const plemsiAccepted = creditNoteResponse.success === true ||
      creditNoteResponse.errCode === PLEMSI_ERROR_BILL_STILL_PENDING_EMIT_CODE

    if (!plemsiAccepted) {
      throw new Error('Error al presentar la nota crédito de documento soporte ante la DIAN')
    }

    const resolutions = applyLastNumberAfterEmission(entity, 'credit_note_support_document', creditNoteNumber)
    await dynamoDBEntityRepository.saveResolutions(entity.id, resolutions)

    try {
      const recordSubscriptionDocumentService = new RecordSubscriptionDocumentService(new DynamoDBSubscriptionRepository())
      await recordSubscriptionDocumentService.run(entityId)
    } catch (error) {
      console.error('Failed to record subscription document', { entityId, error })
    }

    return creditNoteResponse
  }
}
