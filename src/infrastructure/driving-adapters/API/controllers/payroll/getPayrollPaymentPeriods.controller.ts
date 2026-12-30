import { NextFunction, Request, Response } from 'express'
import { listPayrollPaymentPeriods } from '../../../../../domain/services/payroll/PayrollPaymentPeriod.service'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Lists supported payroll payment periods and their max worked days. */
export const getPayrollPaymentPeriods = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser } = req.params

  try {
    const session = JSON.parse(sessionUser)
    const doesSuperAdminHavePermission = true
    const havePermission = validatePermission(permissionsList.payroll.create, session.data.user.permissions, doesSuperAdminHavePermission)
    if (!havePermission) {
      throw new PermissionNotAvailableException()
    }

    res.json(listPayrollPaymentPeriods())
  } catch (error) {
    return next(error)
  }
}