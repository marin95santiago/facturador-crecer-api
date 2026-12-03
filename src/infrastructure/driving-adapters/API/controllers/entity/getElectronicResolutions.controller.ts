import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { ElectronicResolutionGetterUseCase } from '../../../../../application/useCases/ElectronicResolutionGetter'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Lists electronic resolutions for the session user's entity. */
export const getElectronicResolutions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser } = req.params
  const repository = new DynamoDBEntityRepository()
  const getterUseCase = new ElectronicResolutionGetterUseCase(repository)

  try {
    const session = JSON.parse(sessionUser)
    const havePermission = validatePermission(
      permissionsList.control_user,
      session.data.user.permissions,
      false
    )

    if (!havePermission) {
      throw new PermissionNotAvailableException()
    }

    const resolutions = await getterUseCase.run(session.data.user.entityId)
    res.json(resolutions)
  } catch (error) {
    next(error)
  }
}