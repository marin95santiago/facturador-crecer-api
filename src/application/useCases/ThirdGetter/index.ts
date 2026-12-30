import { Third } from '../../../domain/entities/Third.entity'
import { ThirdRepository } from '../../../domain/repositories/Third.repository'
import { removeWorkerProfile } from '../../../domain/services/third/ThirdWorkerData.service'

export class ThirdGetterUseCase {
  private readonly _thirdRepository: ThirdRepository

  constructor (thirdRepository: ThirdRepository) {
    this._thirdRepository = thirdRepository
  }

  /** Lists thirds. Worker data is returned only when the user can manage it. */
  async run (entityId: string, canManageWorker: boolean, limit?: number, lastEvaluatedKey?: any): Promise<{ lastEvaluatedKey: any, thirds: Third[] }> {
    const response: { lastEvaluatedKey: any, thirds: Third[] } = await this._thirdRepository.getAll(entityId, limit, lastEvaluatedKey)
    if (canManageWorker) {
      return response
    }

    const thirds: Third[] = []
    for (const third of response.thirds) {
      thirds.push(removeWorkerProfile(third))
    }

    return { lastEvaluatedKey: response.lastEvaluatedKey, thirds }
  }
}
