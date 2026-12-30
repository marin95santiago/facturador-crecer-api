import { Third } from '../../../domain/entities/Third.entity'
import { ThirdRepository } from '../../../domain/repositories/Third.repository'
import { ExistThirdByDocumentService } from '../../../domain/services/third/ExistThirdByDocument.service'
import { AlreadyExistException } from '../../../domain/exceptions/common/AlreadyExist.exception'
import { assertThirdRequiredFields } from '../../../domain/services/third/ThirdRequiredFields.service'
import { assertValidWorkerData, removeWorkerData } from '../../../domain/services/third/ThirdWorkerData.service'

export class ThirdCreatorUseCase {
  private readonly _thirdRepository: ThirdRepository
  private readonly _existItemByCode: ExistThirdByDocumentService

  constructor(thirdRepository: ThirdRepository) {
    this._thirdRepository = thirdRepository
    this._existItemByCode = new ExistThirdByDocumentService(thirdRepository)
  }

  /** Creates a third. Worker data is kept only when the user can manage it. */
  async run (body: Third, canManageWorker: boolean): Promise<Third> {
    let third = body
    if (canManageWorker) {
      assertValidWorkerData(third)
    } else {
      third = removeWorkerData(body)
    }
    if (third.isWorker !== true) {
      third = removeWorkerData(third)
    }
    assertThirdRequiredFields(third)

    const existItem: boolean = await this._existItemByCode.run(third.document, third.entityId)
    if (existItem) throw new AlreadyExistException('Third')

    await this._thirdRepository.save(third)

    return third
  }
}
