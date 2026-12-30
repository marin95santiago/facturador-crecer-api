import { AxiosResponse } from 'axios'
import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { SubscriptionRepository } from '../../../domain/repositories/Subscription.repository'
import { ThirdRepository } from '../../../domain/repositories/Third.repository'
import { PayrollRequest } from '../../../domain/entities/Payroll.entity'
import { GetEntityByIdService } from '../../../domain/services/entity/GetEntityById.service'
import { RecordSubscriptionDocumentService } from '../../../domain/services/subscription/RecordSubscriptionDocument.service'
import { PayrollPlemsiService } from '../../../domain/services/payroll/PayrollPlemsi.service'
import {
  applyLastNumberAfterEmission,
  getEmissionResolutionConfig,
  getNextDocumentNumber
} from '../../../domain/services/entity/EntityElectronicResolution.service'
import { payrollPlemsiMapper } from '../../../domain/mappers/payroll'
import { assertValidPayrollRequest } from '../../../domain/services/payroll/PayrollRequestValidator.service'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'
import { UnhandledException } from '../../../domain/exceptions/common/Unhandled.exception'

export class PayrollCreatorUseCase {
  private readonly _entityRepository: EntityRepository
  private readonly _thirdRepository: ThirdRepository
  private readonly _payrollPlemsiService: PayrollPlemsiService
  private readonly _getEntityByIdService: GetEntityByIdService
  private readonly _recordSubscriptionDocumentService: RecordSubscriptionDocumentService

  constructor (
    entityRepository: EntityRepository,
    subscriptionRepository: SubscriptionRepository,
    thirdRepository: ThirdRepository
  ) {
    this._entityRepository = entityRepository
    this._thirdRepository = thirdRepository
    this._payrollPlemsiService = new PayrollPlemsiService()
    this._getEntityByIdService = new GetEntityByIdService(entityRepository)
    this._recordSubscriptionDocumentService = new RecordSubscriptionDocumentService(subscriptionRepository)
  }

  /** Emits an individual payroll in Plemsi, then advances the consecutive and counts the document. */
  async run (request: PayrollRequest): Promise<{ data: AxiosResponse['data'], number: number }> {
    assertValidPayrollRequest(request)

    const entity = await this._getEntityByIdService.run(request.entityId)
    if (entity === null) {
      throw new MissingPropertyException('entityId', 'No se encontró la entidad')
    }
    if (entity.apiKeyPlemsi === undefined || entity.apiKeyPlemsi === '') {
      throw new MissingPropertyException('apiKeyPlemsi', 'La entidad no tiene la clave de Plemsi configurada')
    }

    const emissionConfig = getEmissionResolutionConfig(entity, 'payroll')
    if (emissionConfig === null) {
      throw new MissingPropertyException('resolution', 'No hay una resolución activa de nómina electrónica configurada para esta entidad')
    }

    const worker = await this._thirdRepository.getByDocument(request.workerDocument, request.entityId)
    if (worker === null) {
      throw new MissingPropertyException('workerDocument', 'No se encontró el trabajador')
    }

    const number = getNextDocumentNumber(emissionConfig.lastNumber)
    const payroll = payrollPlemsiMapper(request, worker, {
      resolution: emissionConfig.resolution,
      prefix: emissionConfig.prefix,
      number
    })

    let response: AxiosResponse
    try {
      response = await this._payrollPlemsiService.create(payroll, entity.apiKeyPlemsi)

      // Plemsi payroll response shape is not documented: only an explicit success=false is a rejection
      if (response.data?.success === false) {
        throw new Error(JSON.stringify(response.data))
      }
    } catch (error) {
      console.error('Failed to emit payroll', { entityId: entity.id, number, error })
      throw new UnhandledException(`Nómina electrónica, error: ${error}`)
    }

    // The payroll already exists in Plemsi: a persistence failure must not look like a failed emission
    try {
      const resolutions = applyLastNumberAfterEmission(entity, 'payroll', number)
      await this._entityRepository.saveResolutions(entity.id, resolutions)
    } catch (error) {
      console.error('Payroll emitted but the consecutive was not saved', { entityId: entity.id, number, error })
      throw new UnhandledException(`La nómina ${number} se emitió, pero no se pudo actualizar el consecutivo. Actualícelo manualmente antes de emitir otra`)
    }

    try {
      await this._recordSubscriptionDocumentService.run(entity.id)
    } catch (error) {
      console.error('Failed to record subscription document', { entityId: entity.id, error })
    }

    return { data: response.data, number }
  }
}
