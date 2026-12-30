/** Payroll data of a third who is also a worker. Visible only with the worker-manage permission. */
export interface WorkerProfile {
  workerCode: string
  typeWorkerId: number
  subTypeWorkerId: number
  contractTypeId: number
  admissionDate: string
  baseSalary: number
  integralSalary: boolean
  highRiskPension: boolean
  paymentMethodId: number
  bankName?: string
  accountType?: string
  accountNumber?: string
}

export interface Third {
  isWorker?: boolean
  workerProfile?: WorkerProfile
  entityId: string
  document: string
  dv?: string
  documentType: {
    code: string
    description: string
  }
  organizationType: {
    code: string
    description: string
  }
  liabilityType: {
    code: string
    description: string
  }
  regimeType: {
    code: string
    description: string
  }
  name?: string
  lastname?: string
  businessName?: string
  phone: string
  address: string
  city?: {
    code: string
    description: string
  }
  email: string
}