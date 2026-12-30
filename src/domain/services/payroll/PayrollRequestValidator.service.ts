import { PayrollRequest } from '../../entities/Payroll.entity'
import { InvalidPropertyException } from '../../exceptions/common/InvalidProperty.exception'
import { MissingPropertyException } from '../../exceptions/common/MissingProperty.exception'
import { findPayrollPaymentPeriodById, PayrollPaymentPeriod } from './PayrollPaymentPeriod.service'

const CALENDAR_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isRecord (value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function assertFiniteNumber (value: unknown, property: string, message: string): asserts value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new InvalidPropertyException(property, message)
  }
}

function assertCalendarDate (value: unknown, property: string, message: string): void {
  if (typeof value !== 'string' || !CALENDAR_DATE_PATTERN.test(value)) {
    throw new InvalidPropertyException(property, message)
  }
}

function resolvePaymentPeriod (periodId: unknown): PayrollPaymentPeriod {
  assertFiniteNumber(periodId, 'periodId', 'El periodo de pago no es válido')
  const paymentPeriod = findPayrollPaymentPeriodById(periodId)
  if (paymentPeriod === undefined) {
    throw new InvalidPropertyException('periodId', 'El periodo de pago no es válido')
  }
  return paymentPeriod
}

/** Fails fast when the untrusted request body lacks the blocks the payroll mapper depends on. */
export function assertValidPayrollRequest (request: PayrollRequest): void {
  if (typeof request.workerDocument !== 'string' || request.workerDocument === '') {
    throw new MissingPropertyException('workerDocument', 'Falta el documento del trabajador')
  }
  const paymentPeriod = resolvePaymentPeriod(request.periodId)

  if (!isRecord(request.period)) {
    throw new MissingPropertyException('period', 'Faltan los datos del periodo')
  }
  assertCalendarDate(request.period.settlementStartDate, 'settlementStartDate', 'La fecha inicial de liquidación no es válida')
  assertCalendarDate(request.period.settlementEndDate, 'settlementEndDate', 'La fecha final de liquidación no es válida')
  assertCalendarDate(request.period.issueDate, 'issueDate', 'La fecha de emisión no es válida')
  assertFiniteNumber(request.period.workedTime, 'workedTime', 'El tiempo laborado no es válido')

  if (!Array.isArray(request.paymentDates) || request.paymentDates.length === 0) {
    throw new MissingPropertyException('paymentDates', 'Ingrese al menos una fecha de pago')
  }
  for (const paymentDate of request.paymentDates) {
    assertCalendarDate(paymentDate, 'paymentDates', 'Una fecha de pago no es válida')
  }

  if (!isRecord(request.accrued)) {
    throw new MissingPropertyException('accrued', 'Faltan los devengados')
  }
  assertFiniteNumber(request.accrued.workedDays, 'workedDays', 'Los días trabajados no son válidos')
  if (request.accrued.workedDays > paymentPeriod.maxWorkedDays) {
    throw new InvalidPropertyException(
      'workedDays',
      `Los días trabajados no pueden superar ${paymentPeriod.maxWorkedDays} para periodo ${paymentPeriod.label.toLowerCase()}`
    )
  }

  if (!isRecord(request.deductions)) {
    throw new MissingPropertyException('deductions', 'Faltan las deducciones')
  }
  assertFiniteNumber(request.deductions.epsTypeLawDeductionId, 'epsTypeLawDeductionId', 'El tipo de deducción de salud no es válido')
  assertFiniteNumber(request.deductions.epsDeduction, 'epsDeduction', 'El valor de salud no es válido')
  assertFiniteNumber(request.deductions.pensionTypeLawDeductionId, 'pensionTypeLawDeductionId', 'El tipo de deducción de pensión no es válido')
  assertFiniteNumber(request.deductions.pensionDeduction, 'pensionDeduction', 'El valor de pensión no es válido')
}
