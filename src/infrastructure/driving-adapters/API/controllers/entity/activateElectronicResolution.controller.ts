import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { ElectronicResolutionActivatorUseCase } from '../../../../../application/useCases/ElectronicResolutionActivator'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Activates an electronic resolution for the session user's entity. */
export const activateElectronicResolution = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser, resolutionId } = req.params
  const repository = new DynamoDBEntityRepository()
  const activatorUseCase = new ElectronicResolutionActivatorUseCase(repository)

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

    const resolutions = await activatorUseCase.run(session.data.user.entityId, resolutionId)
    res.json({
      message: 'La resolución quedó activa. Las demás resoluciones de este documento quedaron inactivas.',
      data: resolutions
    })
  } catch (error) {
    next(error)
  }
}