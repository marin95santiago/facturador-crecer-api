import { Router } from 'express'
import { validateToken } from '../middlewares/tokenHandler.middleware'
import {
  activateElectronicResolutionController,
  createElectronicResolutionController,
  createEntityController,
  deactivateElectronicResolutionController,
  deleteElectronicResolutionController,
  getAllEntitiesController,
  getElectronicResolutionsController,
  getEntityByIdController,
  updateElectronicResolutionController
} from '../controllers/index'

const route = Router()

route.post('', validateToken, createEntityController)
route.get('/filter', validateToken, getEntityByIdController)
route.get('', validateToken, getAllEntitiesController)
route.get('/resolutions', validateToken, getElectronicResolutionsController)
route.post('/resolutions', validateToken, createElectronicResolutionController)
route.put('/resolutions/:resolutionId', validateToken, updateElectronicResolutionController)
route.delete('/resolutions/:resolutionId', validateToken, deleteElectronicResolutionController)
route.post('/resolutions/:resolutionId/activate', validateToken, activateElectronicResolutionController)
route.post('/resolutions/:resolutionId/deactivate', validateToken, deactivateElectronicResolutionController)

export default route
