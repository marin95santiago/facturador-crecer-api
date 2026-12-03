import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { ElectronicResolutionUpdaterUseCase } from '../../../../../application/useCases/ElectronicResolutionUpdater'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Updates an electronic resolution for the session user's entity. */
export const updateElectronicResolution = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser, resolutionId } = req.params
  const repository = new DynamoDBEntityRepository()
  const updaterUseCase = new ElectronicResolutionUpdaterUseCase(repository)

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

    const resolutions = await updaterUseCase.run(session.data.user.entityId, resolutionId, req.body)
    res.json(resolutions)
  } catch (error) {
    next(error)
  }
}