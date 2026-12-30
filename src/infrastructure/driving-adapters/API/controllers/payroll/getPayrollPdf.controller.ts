import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { PayrollGetterFromPlemsiUseCase } from '../../../../../application/useCases/PayrollGetterFromPlemsi'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Returns the raw Plemsi response with the payroll PDF. */
export const getPayrollPdf = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser, identifier } = req.params

  const payrollGetterUseCase = new PayrollGetterFromPlemsiUseCase(new DynamoDBEntityRepository())

  try {
    const session = JSON.parse(sessionUser)
    const doesSuperAdminHavePermission = true
    const havePermission = validatePermission(permissionsList.payroll.view, session.data.user.permissions, doesSuperAdminHavePermission)
    if (!havePermission) throw new PermissionNotAvailableException()

    res.json(await payrollGetterUseCase.getPdf(session.data.user.entityId, identifier))
  } catch (error) {
    return next(error)
  }
}
