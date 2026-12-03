import { NextFunction, Request, Response } from 'express'
import { DynamoDBEntityRepository } from '../../../../implementations/AWS/dynamoDB/DynamoDBEntityRepository'
import { EntityResolutionsMigratorUseCase } from '../../../../../application/useCases/EntityResolutionsMigrator'

/** Copies legacy resolution attributes into entity.resolutions for every entity. */
export const migrateEntityResolutions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const repository = new DynamoDBEntityRepository()
  const migratorUseCase = new EntityResolutionsMigratorUseCase(repository)

  try {
    const summary = await migratorUseCase.run()
    res.json(summary)
  } catch (error) {
    console.error('Failed to migrate entity resolutions', { error })
    next(error)
  }
}
