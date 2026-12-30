import { Third } from '../../entities/Third.entity'
import { MissingPropertyException } from '../../exceptions/common/MissingProperty.exception'

/** Removes payroll-only data from a third. */
export function removeWorkerData (third: Third): Third {
  const publicThird: Third = { ...third }
  delete publicThird.isWorker
  delete publicThird.workerProfile
  return publicThird
}

/** Removes only the payroll profile, keeping the worker flag so payroll users can still list workers. */
export function removeWorkerProfile (third: Third): Third {
  const publicThird: Third = { ...third }
  delete publicThird.workerProfile
  return publicThird
}

/** Throws when a worker third has an incomplete payroll profile. Non-workers are not validated. */
export function assertValidWorkerData (third: Third): void {
  if (third.isWorker !== true) {
    return
  }

  const profile = third.workerProfile
  if (profile === undefined) {
    throw new MissingPropertyException('workerProfile', 'Faltan los datos de nómina del trabajador')
  }

  if (typeof profile.workerCode !== 'string' || profile.workerCode.trim() === '') {
    throw new MissingPropertyException('workerCode', 'Falta el código del trabajador')
  }
  if (!Number.isFinite(profile.typeWorkerId)) {
    throw new MissingPropertyException('typeWorkerId', 'Falta el tipo de trabajador')
  }
  if (!Number.isFinite(profile.subTypeWorkerId)) {
    throw new MissingPropertyException('subTypeWorkerId', 'Falta el subtipo de trabajador')
  }
  if (!Number.isFinite(profile.contractTypeId)) {
    throw new MissingPropertyException('contractTypeId', 'Falta el tipo de contrato')
  }
  if (typeof profile.admissionDate !== 'string' || profile.admissionDate === '') {
    throw new MissingPropertyException('admissionDate', 'Falta la fecha de ingreso')
  }
  if (!Number.isFinite(profile.baseSalary) || profile.baseSalary <= 0) {
    throw new MissingPropertyException('baseSalary', 'El salario base debe ser mayor a cero')
  }
  if (!Number.isFinite(profile.paymentMethodId)) {
    throw new MissingPropertyException('paymentMethodId', 'Falta el medio de pago')
  }
}
