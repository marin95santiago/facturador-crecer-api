import { AxiosResponse } from 'axios'
import { EntityRepository } from '../../../domain/repositories/Entity.repository'
import { GetEntityByIdService } from '../../../domain/services/entity/GetEntityById.service'
import { PayrollPlemsiService } from '../../../domain/services/payroll/PayrollPlemsi.service'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'
import { UnhandledException } from '../../../domain/exceptions/common/Unhandled.exception'

const DEFAULT_PAGE = 1
const DEFAULT_PER_PAGE = 30

export class PayrollGetterFromPlemsiUseCase {
  private readonly _payrollPlemsiService: PayrollPlemsiService
  private readonly _getEntityByIdService: GetEntityByIdService

  constructor (entityRepository: EntityRepository) {
    this._payrollPlemsiService = new PayrollPlemsiService()
    this._getEntityByIdService = new GetEntityByIdService(entityRepository)
  }

  /** Lists the payrolls issued by the entity in one month. Page and page size fall back to defaults. */
  async list (entityId: string, year: number, month: number, page?: number, perPage?: number): Promise<AxiosResponse['data']> {
    return await this.fetchFromPlemsi(entityId, 'list payrolls', { year, month }, async apiKey => {
      return await this._payrollPlemsiService.listByMonth(year, month, page ?? DEFAULT_PAGE, perPage ?? DEFAULT_PER_PAGE, apiKey)
    })
  }

  /** Gets one payroll by CUNE or consecutive. */
  async getOne (entityId: string, identifier: string): Promise<AxiosResponse['data']> {
    return await this.fetchFromPlemsi(entityId, 'get payroll', { identifier }, async apiKey => {
      return await this._payrollPlemsiService.getOne(identifier, apiKey)
    })
  }

  /** Gets the raw Plemsi response with the XML of one payroll. */
  async getXml (entityId: string, identifier: string): Promise<AxiosResponse['data']> {
    return await this.fetchFromPlemsi(entityId, 'get payroll XML', { identifier }, async apiKey => {
      return await this._payrollPlemsiService.getXml(identifier, apiKey)
    })
  }

  /** Gets the raw Plemsi response with the PDF of one payroll. */
  async getPdf (entityId: string, identifier: string): Promise<AxiosResponse['data']> {
    return await this.fetchFromPlemsi(entityId, 'get payroll PDF', { identifier }, async apiKey => {
      return await this._payrollPlemsiService.getPdf(identifier, apiKey)
    })
  }

  /** Runs a Plemsi call with the entity key, logging context and wrapping failures. */
  private async fetchFromPlemsi (
    entityId: string,
    action: string,
    context: Record<string, unknown>,
    call: (apiKey: string) => Promise<AxiosResponse>
  ): Promise<AxiosResponse['data']> {
    const apiKey = await this.getApiKey(entityId)
    try {
      const response = await call(apiKey)
      return response.data
    } catch (error) {
      console.error(`Failed to ${action}`, { entityId, ...context, error })
      throw new UnhandledException(`Nómina electrónica, error: ${error}`)
    }
  }

  /** Returns the Plemsi key of the entity or fails when it is missing. */
  private async getApiKey (entityId: string): Promise<string> {
    const entity = await this._getEntityByIdService.run(entityId)
    if (entity === null) {
      throw new MissingPropertyException('entityId', 'No se encontró la entidad')
    }
    if (entity.apiKeyPlemsi === undefined || entity.apiKeyPlemsi === '') {
      throw new MissingPropertyException('apiKeyPlemsi', 'La entidad no tiene la clave de Plemsi configurada')
    }

    return entity.apiKeyPlemsi
  }
}
