import { MissingPropertyException } from './MissingProperty.exception'

/** A property is present but its value is not valid. Handled as a bad request like a missing property. */
export class InvalidPropertyException extends MissingPropertyException {}
