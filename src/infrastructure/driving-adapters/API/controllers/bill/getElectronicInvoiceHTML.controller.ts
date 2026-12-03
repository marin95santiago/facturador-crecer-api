import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { PlemsiDocumentService } from '../../../../../domain/services/electronicBill/PlemsiDocument.service'
import { generateElectronicInvoiceHTML } from '../../../../../domain/services/utils/pdf.helper'

/** Returns the electronic invoice HTML for a number, using the query prefix when it is present. */
export const getElectronicInvoiceHTML = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const { number: invoiceNumber } = req.params
  const { sessionUser } = req.params
  const { prefix: invoicePrefix } = req.query

  const dynamoDBEntityRepository = new DynamoDBEntityRepository()
  const plemsiDocumentService = new PlemsiDocumentService()

  try {
    const session = JSON.parse(sessionUser)
    const parsedInvoiceNumber = parseInt(invoiceNumber)

    if (isNaN(parsedInvoiceNumber)) {
      throw new Error(`Número de factura inválido: ${invoiceNumber}`)
    }

    const entity = await dynamoDBEntityRepository.getById(session.data.user.entityId)
    if (!entity) {
      throw new Error('Entidad no encontrada')
    }

    let prefixParam: string | undefined
    if (typeof invoicePrefix === 'string' && invoicePrefix.trim() !== '') {
      prefixParam = invoicePrefix.trim()
    }

    const invoiceData = await plemsiDocumentService.getElectronicInvoice(entity, parsedInvoiceNumber, prefixParam)
    const htmlContent = await generateElectronicInvoiceHTML(invoiceData, entity)

    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Content-Disposition', `inline; filename="factura-${invoiceNumber}.html"`)

    res.send(htmlContent)
  } catch (error) {
    console.error('Failed to build electronic invoice HTML', { invoiceNumber, error })
    return next(error)
  }
}
