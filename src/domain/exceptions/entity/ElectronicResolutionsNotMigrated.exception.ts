/** Thrown when resolution management is requested before legacy data was migrated. */
export class ElectronicResolutionsNotMigratedException extends Error {
  constructor () {
    super('Las resoluciones electrónicas de la entidad aún no fueron migradas')
  }
}