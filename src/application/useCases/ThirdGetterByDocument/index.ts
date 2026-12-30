import { Third } from '../../../domain/entities/Third.entity'
import { ThirdRepository } from '../../../domain/repositories/Third.repository'
import { removeWorkerProfile } from '../../../domain/services/third/ThirdWorkerData.service'

export class ThirdGetterByDocumentUseCase {
  private readonly _thirdRepository: ThirdRepository

  constructor (thirdRepository: ThirdRepository) {
    this._thirdRepository = thirdRepository
  }

  /**
   * Return third by document
   * @param document {string}
   * @returns {Third | null}
   */
  async run (document: string, entityId: string, canManageWorker: boolean): Promise<Third | null> {
    const third = await this._thirdRepository.getByDocument(document, entityId)
    if (third === null || canManageWorker) {
      return third
    }

    return removeWorkerProfile(third)
  }
}
