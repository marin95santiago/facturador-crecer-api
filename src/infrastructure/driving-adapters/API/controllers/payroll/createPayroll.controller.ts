import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { DynamoDBSubscriptionRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBSubscriptionRepository'
import { DynamoDBThirdRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBThirdRepository'
import { PayrollCreatorUseCase } from '../../../../../application/useCases/PayrollCreator'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Emits an individual payroll for a worker of the session entity. */
export const createPayroll = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser } = req.params

  const payrollCreatorUseCase = new PayrollCreatorUseCase(
    new DynamoDBEntityRepository(),
    new DynamoDBSubscriptionRepository(),
    new DynamoDBThirdRepository()
  )

  try {
    const session = JSON.parse(sessionUser)
    const doesSuperAdminHavePermission = true
    const havePermission = validatePermission(permissionsList.payroll.create, session.data.user.permissions, doesSuperAdminHavePermission)
    if (!havePermission) throw new PermissionNotAvailableException()

    const payrollCreated = await payrollCreatorUseCase.run({
      ...req.body,
      entityId: session.data.user.entityId
    })

    res.json(payrollCreated)
  } catch (error) {
    return next(error)
  }
}
