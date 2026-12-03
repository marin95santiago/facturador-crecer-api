/** Thrown when the only active resolution of a document type would be deactivated. */
export class LastActiveResolutionCannotBeDeactivatedException extends Error {
  constructor () {
    super('No se puede inactivar la única resolución activa de este tipo de documento')
  }
}
