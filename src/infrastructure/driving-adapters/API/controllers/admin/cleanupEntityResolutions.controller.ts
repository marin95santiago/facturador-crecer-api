import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { EntityResolutionsCleanupUseCase } from '../../../../../application/useCases/EntityResolutionsCleanup'

/** Removes legacy flat resolution attributes from migrated entities. */
export const cleanupEntityResolutions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const repository = new DynamoDBEntityRepository()
  const cleanupUseCase = new EntityResolutionsCleanupUseCase(repository)

  try {
    const summary = await cleanupUseCase.run()
    res.json(summary)
  } catch (error) {
    next(error)
  }
}