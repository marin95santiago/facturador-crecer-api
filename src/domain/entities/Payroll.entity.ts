/** Plemsi keys of the overtime and surcharge groups (day, night, and Sunday/holiday variants). */
export const PAYROLL_OVERTIME_KEYS = ['HEDs', 'HENs', 'HRNs', 'HEDDFs', 'HRDDFs', 'HENDFs', 'HRNDFs'] as const

export type PayrollOvertimeKey = typeof PAYROLL_OVERTIME_KEYS[number]

/** Overtime or surcharge line. Amounts are strings with 2 decimals, as Plemsi expects. */
export interface PayrollOvertimePlemsi {
  quantity: number
  percentage: number
  payment: string
}

export interface PayrollVacationPlemsi {
  quantity: number
  payment: string
}

export interface PayrollServiceBonusPlemsi {
  quantity: number
  payment: string
  paymentNS?: string
}

export interface PayrollSeverancePlemsi {
  percentage: number
  payment: string
  interest_payment: string
}

export interface PayrollWorkDisabilityPlemsi {
  type: number
  quantity: number
  payment: string
}

export interface PayrollBonusPlemsi {
  salary_bonus?: string
  non_salary_bonus?: string
}

export interface PayrollCommissionPlemsi {
  commission: string
}

export interface PayrollOtherConceptPlemsi {
  salary_concept?: string
  non_salary_concept?: string
  description_concept: string
}

export interface PayrollOrderDeductionPlemsi {
  description: string
  deduction: string
}

export interface PayrollAccruedPlemsi extends Partial<Record<PayrollOvertimeKey, PayrollOvertimePlemsi[]>> {
  worked_days: number
  salary: string
  transportation_allowance?: string
  common_vacation?: PayrollVacationPlemsi[]
  paid_vacation?: PayrollVacationPlemsi[]
  service_bonus?: PayrollServiceBonusPlemsi[]
  severance?: PayrollSeverancePlemsi[]
  work_disabilities?: PayrollWorkDisabilityPlemsi[]
  bonuses?: PayrollBonusPlemsi[]
  commissions?: PayrollCommissionPlemsi[]
  other_concepts?: PayrollOtherConceptPlemsi[]
  accrued_total: string
}

export interface PayrollDeductionsPlemsi {
  eps_type_law_deductions_id: number
  eps_deduction: string
  pension_type_law_deductions_id: number
  pension_deduction: string
  fondosp_type_law_deductions_id?: number
  fondosp_deduction_SP?: string
  orders?: PayrollOrderDeductionPlemsi[]
  withholding_at_source?: string
  deductions_total: string
}

export interface PayrollWorkerPlemsi {
  type_worker_id: number
  sub_type_worker_id: number
  type_document_identification_id: number
  worker_code: string
  municipality_id: number
  type_contract_id: number
  high_risk_pension: boolean
  identification_number: string
  surname: string
  second_surname?: string
  first_name: string
  fullname: string
  address: string
  integral_salary: boolean
  salary: string
}

/** Individual payroll payload sent to Plemsi `POST /epayroll/individual`. */
export interface PayrollPlemsi {
  resolution: string
  prefix: string
  number: number
  novelty: {
    novelty: boolean
    /** Only for adjustment notes: Plemsi rejects the key on a regular payroll. */
    uuid?: string
  }
  worker: PayrollWorkerPlemsi
  period_id: number
  period: {
    admision_date: string
    settlement_start_date: string
    settlement_end_date: string
    worked_time: string
    issue_date: string
  }
  payment_dates: Array<{ payment_date: string }>
  payrollPeriod: {
    year: number
    month: number
  }
  payment: {
    payment_method_id: number
    bank_name?: string
    account_type?: string
    account_number?: string
  }
  accrued: PayrollAccruedPlemsi
  deductions: PayrollDeductionsPlemsi
}

/** Overtime or surcharge line received from the client. Amounts are plain numbers. */
export interface PayrollOvertimeInput {
  quantity: number
  percentage: number
  payment: number
}

export interface PayrollVacationInput {
  quantity: number
  payment: number
}

export interface PayrollServiceBonusInput {
  quantity: number
  payment: number
  paymentNS?: number
}

export interface PayrollSeveranceInput {
  percentage: number
  payment: number
  interestPayment: number
}

export interface PayrollWorkDisabilityInput {
  type: number
  quantity: number
  payment: number
}

export interface PayrollBonusInput {
  salaryBonus?: number
  nonSalaryBonus?: number
}

export interface PayrollCommissionInput {
  commission: number
}

export interface PayrollOtherConceptInput {
  salaryConcept?: number
  nonSalaryConcept?: number
  descriptionConcept: string
}

export interface PayrollOrderDeductionInput {
  description: string
  deduction: number
}

/** Individual payroll request sent by the client. Worker data comes from the stored third. */
export interface PayrollRequest {
  entityId: string
  workerDocument: string
  /** Overrides the base salary of the worker profile for this payroll. */
  salary?: number
  periodId: number
  period: {
    settlementStartDate: string
    settlementEndDate: string
    workedTime: number
    issueDate: string
  }
  paymentDates: string[]
  /** Overrides the payment data of the worker profile for this payroll. */
  payment?: {
    paymentMethodId: number
    bankName?: string
    accountType?: string
    accountNumber?: string
  }
  accrued: Partial<Record<PayrollOvertimeKey, PayrollOvertimeInput[]>> & {
    workedDays: number
    /** Salary paid in the period. Defaults to base salary / 30 * worked days. */
    salary?: number
    transportationAllowance?: number
    commonVacation?: PayrollVacationInput[]
    paidVacation?: PayrollVacationInput[]
    serviceBonus?: PayrollServiceBonusInput[]
    severance?: PayrollSeveranceInput[]
    workDisabilities?: PayrollWorkDisabilityInput[]
    bonuses?: PayrollBonusInput[]
    commissions?: PayrollCommissionInput[]
    otherConcepts?: PayrollOtherConceptInput[]
  }
  deductions: {
    epsTypeLawDeductionId: number
    epsDeduction: number
    pensionTypeLawDeductionId: number
    pensionDeduction: number
    fondospTypeLawDeductionId?: number
    fondospDeduction?: number
    orders?: PayrollOrderDeductionInput[]
    withholdingAtSource?: number
  }
}
