import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { PlemsiDocumentService } from '../../../../../domain/services/electronicBill/PlemsiDocument.service'
import { validatePermission } from '../../utils'
import permissionsList from '../../permission.json'
import { PermissionNotAvailableException } from '../../../../../domain/exceptions/common/PermissionNotAvailable.exception'

/** Returns the Plemsi AttachedDocument XML for an electronic invoice by CUDE. */
export const getElectronicInvoiceXML = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { cude, sessionUser } = req.params

  const dynamoDBEntityRepository = new DynamoDBEntityRepository()
  const plemsiDocumentService = new PlemsiDocumentService()

  try {
    const session = JSON.parse(sessionUser)
    const doesSuperAdminHavePermission = true
    const havePermission = validatePermission(
      permissionsList.electronic_bill.view,
      session.data.user.permissions,
      doesSuperAdminHavePermission
    )
    if (!havePermission) {
      throw new PermissionNotAvailableException()
    }

    if (!cude || typeof cude !== 'string' || cude.trim() === '') {
      res.status(400).json({ success: false, message: 'CUDE de factura requerido' })
      return
    }

    const entity = await dynamoDBEntityRepository.getById(session.data.user.entityId)
    if (!entity) {
      throw new Error('Entidad no encontrada')
    }

    const result = await plemsiDocumentService.getElectronicInvoiceXml(entity, cude)

    res.setHeader('Content-Type', 'application/xml')
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`)
    res.setHeader('Content-Length', result.buffer.length)
    res.end(result.buffer)
  } catch (error) {
    return next(error)
  }
}