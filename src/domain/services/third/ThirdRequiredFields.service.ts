import { Third } from '../../entities/Third.entity'
import { MissingPropertyException } from '../../exceptions/common/MissingProperty.exception'

/** Throws when a third lacks the data required to be stored. Workers do not need invoice tax data. */
export function assertThirdRequiredFields (third: Third): void {
  if (third.document === undefined || third.document === '') throw new MissingPropertyException('document')
  if (third.documentType === undefined) throw new MissingPropertyException('documentType')

  if (third.isWorker !== true) {
    if (third.organizationType === undefined) throw new MissingPropertyException('organizationType')
    if (third.liabilityType === undefined) throw new MissingPropertyException('liabilityType')
    if (third.regimeType === undefined) throw new MissingPropertyException('regimeType')
  }
  if (third.address === undefined) throw new MissingPropertyException('address')
  if (third.email === undefined || third.email === '') throw new MissingPropertyException('email')
}
