import { Router } from 'express'
import { validateToken } from '../middlewares/tokenHandler.middleware'
import {
  createPayrollController,
  getPayrollController,
  getPayrollPaymentPeriodsController,
  getPayrollPdfController,
  getPayrollsController,
  getPayrollXmlController
} from '../controllers/index'

const route = Router()

route.get('/payment-periods', validateToken, getPayrollPaymentPeriodsController)
route.get('/', validateToken, getPayrollsController)
route.get('/:identifier/xml', validateToken, getPayrollXmlController)
route.get('/:identifier/pdf', validateToken, getPayrollPdfController)
route.get('/:identifier', validateToken, getPayrollController)
route.post('/', validateToken, createPayrollController)

export default route
