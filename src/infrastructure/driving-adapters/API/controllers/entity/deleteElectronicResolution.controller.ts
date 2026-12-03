import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { ElectronicResolutionDeleterUseCase } from '../../../../../application/useCases/ElectronicResolutionDeleter'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Deletes an inactive electronic resolution from the session user's entity. */
export const deleteElectronicResolution = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser, resolutionId } = req.params
  const repository = new DynamoDBEntityRepository()
  const deleterUseCase = new ElectronicResolutionDeleterUseCase(repository)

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

    const resolutions = await deleterUseCase.run(session.data.user.entityId, resolutionId)
    res.json(resolutions)
  } catch (error) {
    next(error)
  }
}