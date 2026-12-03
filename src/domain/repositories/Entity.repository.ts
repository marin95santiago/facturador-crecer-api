import { ElectronicResolution } from 'domain/entities/ElectronicResolution.entity'
import { Entity } from 'domain/entities/Entity.entity'

export interface EntityRepository {
  save: (entity: Entity) => Promise<Entity>
  getAll: () => Promise<Entity[]>
  getById: (id: string) => Promise<Entity | null>
  getByDocument: (document: string) => Promise<Entity | null>
  update: (entity: Entity) => Promise<Entity>
  /** Writes only the resolutions array. Flat resolution attributes stay unchanged. */
  saveResolutions: (entityId: string, resolutions: ElectronicResolution[]) => Promise<void>
  /** Removes legacy flat resolution attributes. The resolutions array stays in place. */
  removeLegacyResolutionAttributes: (entityId: string) => Promise<void>
  delete: (id: string) => Promise<void>
}
