import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { ElectronicResolutionCreatorUseCase } from '../../../../../application/useCases/ElectronicResolutionCreator'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Creates an electronic resolution for the session user's entity. */
export const createElectronicResolution = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser } = req.params
  const repository = new DynamoDBEntityRepository()
  const creatorUseCase = new ElectronicResolutionCreatorUseCase(repository)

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

    const resolutions = await creatorUseCase.run(session.data.user.entityId, req.body)
    res.status(201).json({
      message: 'La nueva resolución quedó activa. Las demás resoluciones de este documento quedaron inactivas.',
      data: resolutions
    })
  } catch (error) {
    next(error)
  }
}