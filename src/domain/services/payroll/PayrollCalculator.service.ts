import { PAYROLL_OVERTIME_KEYS, PayrollRequest } from '../../entities/Payroll.entity'
import { InvalidPropertyException } from '../../exceptions/common/InvalidProperty.exception'
import { roundToCents } from '../utils/money.helper'

/** Days a monthly salary is divided into to prorate it by worked days. */
export const DAYS_PER_PAYROLL_MONTH = 30

/** Sums the given numeric fields of every line, rounding each value to cents first. */
function sumLines<Line> (lines: Line[] | undefined, fields: Array<keyof Line>): number {
  if (lines === undefined) {
    return 0
  }

  let total = 0
  for (const line of lines) {
    for (const field of fields) {
      total = total + roundToCents(Number(line[field] ?? 0))
    }
  }

  return total
}

/** Salary accrued in the period: the one sent by the client or the base salary prorated by worked days. */
export function calculateAccruedSalary (request: PayrollRequest, baseSalary: number): number {
  const { salary, workedDays } = request.accrued
  if (salary !== undefined) {
    return roundToCents(salary)
  }

  return roundToCents(baseSalary / DAYS_PER_PAYROLL_MONTH * workedDays)
}

/** Total accrued: salary plus every concept line of the request. */
export function calculateAccruedTotal (request: PayrollRequest, salary: number): number {
  const accrued = request.accrued

  let total = salary + roundToCents(Number(accrued.transportationAllowance ?? 0))
  for (const key of PAYROLL_OVERTIME_KEYS) {
    total = total + sumLines(accrued[key], ['payment'])
  }

  total = total +
    sumLines(accrued.commonVacation, ['payment']) +
    sumLines(accrued.paidVacation, ['payment']) +
    sumLines(accrued.serviceBonus, ['payment', 'paymentNS']) +
    sumLines(accrued.severance, ['payment', 'interestPayment']) +
    sumLines(accrued.workDisabilities, ['payment']) +
    sumLines(accrued.bonuses, ['salaryBonus', 'nonSalaryBonus']) +
    sumLines(accrued.commissions, ['commission']) +
    sumLines(accrued.otherConcepts, ['salaryConcept', 'nonSalaryConcept'])

  return roundToCents(total)
}

/** Total deducted. The solidarity fund only counts when its law type is sent, as it is omitted otherwise. */
export function calculateDeductionsTotal (request: PayrollRequest): number {
  const deductions = request.deductions

  let total = roundToCents(deductions.epsDeduction) +
    roundToCents(deductions.pensionDeduction) +
    sumLines(deductions.orders, ['deduction']) +
    roundToCents(Number(deductions.withholdingAtSource ?? 0))
  if (deductions.fondospTypeLawDeductionId !== undefined) {
    total = total + roundToCents(Number(deductions.fondospDeduction ?? 0))
  }

  return roundToCents(total)
}

/** Rejects a payroll whose deductions exceed what the worker accrued. */
export function assertDeductionsWithinAccrued (accruedTotal: number, deductionsTotal: number): void {
  if (deductionsTotal > accruedTotal) {
    throw new InvalidPropertyException('deductions', 'Las deducciones no pueden superar los devengados')
  }
}
