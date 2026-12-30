import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { PayrollGetterFromPlemsiUseCase } from '../../../../../application/useCases/PayrollGetterFromPlemsi'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'
import { MissingPropertyException } from '../../../../../domain/exceptions/common/MissingProperty.exception'

/** Lists the payrolls issued in a month (query: year, month, page, perPage). */
export const getPayrolls = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { sessionUser } = req.params
  const { year, month, page, perPage } = req.query

  const payrollGetterUseCase = new PayrollGetterFromPlemsiUseCase(new DynamoDBEntityRepository())

  try {
    const session = JSON.parse(sessionUser)
    const doesSuperAdminHavePermission = true
    const havePermission = validatePermission(permissionsList.payroll.list, session.data.user.permissions, doesSuperAdminHavePermission)
    if (!havePermission) throw new PermissionNotAvailableException()

    const yearNumber = Number(year)
    const monthNumber = Number(month)
    if (!Number.isInteger(yearNumber) || !Number.isInteger(monthNumber) || monthNumber < 1 || monthNumber > 12) {
      throw new MissingPropertyException('period', 'El año y el mes son obligatorios')
    }

    // Invalid or missing pagination values fall back to the use case defaults
    let pageNumber: number | undefined = Number(page)
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      pageNumber = undefined
    }
    let perPageNumber: number | undefined = Number(perPage)
    if (!Number.isInteger(perPageNumber) || perPageNumber < 1) {
      perPageNumber = undefined
    }

    const payrolls = await payrollGetterUseCase.list(session.data.user.entityId, yearNumber, monthNumber, pageNumber, perPageNumber)
    res.json(payrolls)
  } catch (error) {
    return next(error)
  }
}
