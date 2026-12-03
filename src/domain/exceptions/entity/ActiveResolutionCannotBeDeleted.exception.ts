/** Thrown when an attempt is made to delete the active electronic resolution. */
export class ActiveResolutionCannotBeDeletedException extends Error {
  constructor () {
    super('No se puede eliminar una resolución activa')
  }
}