import { Third } from '../../../domain/entities/Third.entity'
import { ThirdRepository } from '../../../domain/repositories/Third.repository'
import { DoesNotExistException } from '../../../domain/exceptions/common/DoesNotExist.exception'
import { MissingPropertyException } from '../../../domain/exceptions/common/MissingProperty.exception'
import { assertThirdRequiredFields } from '../../../domain/services/third/ThirdRequiredFields.service'
import { assertValidWorkerData, removeWorkerData } from '../../../domain/services/third/ThirdWorkerData.service'

export class ThirdUpdaterUseCase {
  private readonly _thirdRepository: ThirdRepository

  constructor(thirdRepository: ThirdRepository) {
    this._thirdRepository = thirdRepository
  }

  /** Updates a third. Without worker permission, the stored worker data is preserved untouched. */
  async run (body: Third, canManageWorker: boolean): Promise<Third> {
    if (body.document === undefined || body.document === '') throw new MissingPropertyException('document')

    const existingThird = await this._thirdRepository.getByDocument(body.document, body.entityId)
    if (existingThird === null) throw new DoesNotExistException('Third')

    let third = body
    if (canManageWorker) {
      assertValidWorkerData(third)
    } else {
      third = removeWorkerData(body)
      if (existingThird.isWorker === true) {
        third.isWorker = true
        third.workerProfile = existingThird.workerProfile
      }
    }
    if (third.isWorker !== true) {
      third = removeWorkerData(third)
    }
    assertThirdRequiredFields(third)

    await this._thirdRepository.update(third)

    return third
  }
}
