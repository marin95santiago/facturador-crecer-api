/** Supported Plemsi payroll period (period_id) with UI validation for worked days. */
export interface PayrollPaymentPeriod {
  id: number
  label: string
  maxWorkedDays: number
}

/** Plemsi ids: 1 Semanal, 4 Quincenal, 5 Mensual (see payrollPeriod common list). */
const PAYROLL_PAYMENT_PERIODS: PayrollPaymentPeriod[] = [
  { id: 1, label: 'Semanal', maxWorkedDays: 7 },
  { id: 4, label: 'Quincenal', maxWorkedDays: 15 },
  { id: 5, label: 'Mensual', maxWorkedDays: 30 }
]

/** Returns every payroll payment period defined in code (no Plemsi catalog fetch). */
export function listPayrollPaymentPeriods (): PayrollPaymentPeriod[] {
  return [...PAYROLL_PAYMENT_PERIODS]
}

/** Resolves a period by Plemsi period_id, or undefined when the id is not supported. */
export function findPayrollPaymentPeriodById (periodId: number): PayrollPaymentPeriod | undefined {
  for (const period of PAYROLL_PAYMENT_PERIODS) {
    if (period.id === periodId) {
      return period
    }
  }
  return undefined
}