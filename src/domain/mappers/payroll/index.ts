import { Third } from '../../entities/Third.entity'
import {
  PAYROLL_OVERTIME_KEYS,
  PayrollAccruedPlemsi,
  PayrollDeductionsPlemsi,
  PayrollOvertimeInput,
  PayrollOvertimePlemsi,
  PayrollPlemsi,
  PayrollRequest
} from '../../entities/Payroll.entity'
import { MissingPropertyException } from '../../exceptions/common/MissingProperty.exception'
import {
  assertDeductionsWithinAccrued,
  calculateAccruedSalary,
  calculateAccruedTotal,
  calculateDeductionsTotal
} from '../../services/payroll/PayrollCalculator.service'
import { toCentsString } from '../../services/utils/money.helper'

interface PayrollEmissionData {
  resolution: string
  prefix: string
  number: number
}

/** Maps request lines, returning undefined when there are none so the key is omitted from the payload. */
function mapLines<Input, Output> (lines: Input[] | undefined, mapLine: (line: Input) => Output): Output[] | undefined {
  if (lines === undefined || lines.length === 0) {
    return undefined
  }

  const mapped: Output[] = []
  for (const line of lines) {
    mapped.push(mapLine(line))
  }

  return mapped
}

function mapOvertimeLine (line: PayrollOvertimeInput): PayrollOvertimePlemsi {
  return { quantity: line.quantity, percentage: line.percentage, payment: toCentsString(line.payment) }
}

/** Splits the stored last names into first and second surname. */
function splitSurnames (lastname: string): { surname: string, secondSurname?: string } {
  const parts = lastname.trim().split(/\s+/)
  const surname = parts[0]
  if (parts.length === 1) {
    return { surname }
  }

  return { surname, secondSurname: parts.slice(1).join(' ') }
}

/** Builds the accrued block from the request lines. */
function mapAccrued (request: PayrollRequest, salary: number, accruedTotal: number): PayrollAccruedPlemsi {
  const input = request.accrued

  const accrued: PayrollAccruedPlemsi = {
    worked_days: input.workedDays,
    salary: toCentsString(salary),
    accrued_total: toCentsString(accruedTotal),
    common_vacation: mapLines(input.commonVacation, line => ({ quantity: line.quantity, payment: toCentsString(line.payment) })),
    paid_vacation: mapLines(input.paidVacation, line => ({ quantity: line.quantity, payment: toCentsString(line.payment) })),
    service_bonus: mapLines(input.serviceBonus, line => ({
      quantity: line.quantity,
      payment: toCentsString(line.payment),
      paymentNS: toCentsString(line.paymentNS)
    })),
    severance: mapLines(input.severance, line => ({
      percentage: line.percentage,
      payment: toCentsString(line.payment),
      interest_payment: toCentsString(line.interestPayment)
    })),
    work_disabilities: mapLines(input.workDisabilities, line => ({
      type: line.type,
      quantity: line.quantity,
      payment: toCentsString(line.payment)
    })),
    bonuses: mapLines(input.bonuses, line => ({
      salary_bonus: toCentsString(line.salaryBonus),
      non_salary_bonus: toCentsString(line.nonSalaryBonus)
    })),
    commissions: mapLines(input.commissions, line => ({ commission: toCentsString(line.commission) })),
    other_concepts: mapLines(input.otherConcepts, line => ({
      salary_concept: toCentsString(line.salaryConcept),
      non_salary_concept: toCentsString(line.nonSalaryConcept),
      description_concept: line.descriptionConcept
    }))
  }

  const transportationAllowance = Number(input.transportationAllowance ?? 0)
  if (transportationAllowance > 0) {
    accrued.transportation_allowance = toCentsString(transportationAllowance)
  }
  for (const key of PAYROLL_OVERTIME_KEYS) {
    accrued[key] = mapLines(input[key], mapOvertimeLine)
  }

  return accrued
}

/** Builds the deductions block from the request. */
function mapDeductions (request: PayrollRequest, deductionsTotal: number): PayrollDeductionsPlemsi {
  const input = request.deductions

  const deductions: PayrollDeductionsPlemsi = {
    eps_type_law_deductions_id: input.epsTypeLawDeductionId,
    eps_deduction: toCentsString(input.epsDeduction),
    pension_type_law_deductions_id: input.pensionTypeLawDeductionId,
    pension_deduction: toCentsString(input.pensionDeduction),
    orders: mapLines(input.orders, line => ({ description: line.description, deduction: toCentsString(line.deduction) })),
    deductions_total: toCentsString(deductionsTotal)
  }

  if (input.fondospTypeLawDeductionId !== undefined) {
    deductions.fondosp_type_law_deductions_id = input.fondospTypeLawDeductionId
    deductions.fondosp_deduction_SP = toCentsString(input.fondospDeduction)
  }
  if (input.withholdingAtSource !== undefined && input.withholdingAtSource > 0) {
    deductions.withholding_at_source = toCentsString(input.withholdingAtSource)
  }

  return deductions
}

/** Maps a payroll request and its worker third to the Plemsi individual payroll payload. */
export function payrollPlemsiMapper (request: PayrollRequest, worker: Third, emission: PayrollEmissionData): PayrollPlemsi {
  const profile = worker.workerProfile
  if (worker.isWorker !== true || profile === undefined) {
    throw new MissingPropertyException('workerProfile', 'El tercero no está registrado como trabajador')
  }
  if (worker.city === undefined || worker.city.code === '') {
    throw new MissingPropertyException('city', 'El trabajador no tiene municipio registrado')
  }
  if (worker.name === undefined || worker.lastname === undefined) {
    throw new MissingPropertyException('name', 'El trabajador debe tener nombre y apellidos registrados')
  }

  const settlementEndDate = request.period.settlementEndDate
  const [year, month] = settlementEndDate.split('-').map(Number)

  let baseSalary = profile.baseSalary
  if (request.salary !== undefined) {
    baseSalary = request.salary
  }

  const salary = calculateAccruedSalary(request, baseSalary)
  const accruedTotal = calculateAccruedTotal(request, salary)
  const deductionsTotal = calculateDeductionsTotal(request)
  assertDeductionsWithinAccrued(accruedTotal, deductionsTotal)

  const surnames = splitSurnames(worker.lastname)
  const plemsiWorker: PayrollPlemsi['worker'] = {
    type_worker_id: profile.typeWorkerId,
    sub_type_worker_id: profile.subTypeWorkerId,
    type_document_identification_id: Number(worker.documentType.code),
    worker_code: profile.workerCode,
    municipality_id: Number(worker.city.code),
    type_contract_id: profile.contractTypeId,
    high_risk_pension: profile.highRiskPension,
    identification_number: worker.document,
    surname: surnames.surname,
    second_surname: surnames.secondSurname,
    first_name: worker.name,
    fullname: `${worker.name} ${worker.lastname}`,
    address: worker.address,
    integral_salary: profile.integralSalary,
    salary: toCentsString(baseSalary)
  }

  let payment: PayrollPlemsi['payment'] = {
    payment_method_id: profile.paymentMethodId,
    bank_name: profile.bankName,
    account_type: profile.accountType,
    account_number: profile.accountNumber
  }
  if (request.payment !== undefined) {
    payment = {
      payment_method_id: request.payment.paymentMethodId,
      bank_name: request.payment.bankName,
      account_type: request.payment.accountType,
      account_number: request.payment.accountNumber
    }
  }

  return {
    resolution: emission.resolution,
    prefix: emission.prefix,
    number: emission.number,
    novelty: { novelty: false },
    worker: plemsiWorker,
    period_id: request.periodId,
    period: {
      admision_date: profile.admissionDate,
      settlement_start_date: request.period.settlementStartDate,
      settlement_end_date: settlementEndDate,
      worked_time: toCentsString(request.period.workedTime),
      issue_date: request.period.issueDate
    },
    payment_dates: request.paymentDates.map(paymentDate => ({ payment_date: paymentDate })),
    payrollPeriod: { year, month },
    payment,
    accrued: mapAccrued(request, salary, accruedTotal),
    deductions: mapDeductions(request, deductionsTotal)
  }
}
