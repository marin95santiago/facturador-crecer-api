import path from 'path'
import * as dotenv from 'dotenv'
import axios, { AxiosRequestConfig, AxiosResponse, isAxiosError } from 'axios'
import { PayrollPlemsi } from '../../entities/Payroll.entity'

dotenv.config({
  path: path.resolve(__dirname, '../../../../.env')
})

const URL_PLEMSI = process.env.URL_PLEMSI || ''
const PAYROLL_PATH = '/epayroll/individual'

export class PayrollPlemsiService {
  /** Emits an individual payroll in Plemsi. */
  async create (payroll: PayrollPlemsi, apiKey: string): Promise<AxiosResponse> {
    try {
      return await axios.post(`${URL_PLEMSI}${PAYROLL_PATH}`, payroll, this.buildConfig(apiKey))
    } catch (error) {
      throw this.buildError(error)
    }
  }

  /** Gets one individual payroll by CUNE or consecutive (prefix + number). */
  async getOne (identifier: string, apiKey: string): Promise<AxiosResponse> {
    return await this.get(`${PAYROLL_PATH}/one/${encodeURIComponent(identifier)}`, apiKey)
  }

  /** Gets the raw Plemsi response with the payroll XML. Response shape is pending validation in test. */
  async getXml (identifier: string, apiKey: string): Promise<AxiosResponse> {
    return await this.get(`${PAYROLL_PATH}/one/xml/${encodeURIComponent(identifier)}`, apiKey)
  }

  /** Gets the raw Plemsi response with the payroll PDF. Response shape is pending validation in test. */
  async getPdf (identifier: string, apiKey: string): Promise<AxiosResponse> {
    return await this.get(`${PAYROLL_PATH}/one/pdf/${encodeURIComponent(identifier)}`, apiKey)
  }

  /** Lists the individual payrolls issued in one month, paginated. */
  async listByMonth (year: number, month: number, page: number, perPage: number, apiKey: string): Promise<AxiosResponse> {
    return await this.get(`${PAYROLL_PATH}/${year}/${month}`, apiKey, { page, perPage })
  }

  private buildConfig (apiKey: string, params?: Record<string, number>): AxiosRequestConfig {
    return { params, headers: { Authorization: `Bearer ${apiKey}` } }
  }

  /** Runs an authenticated GET against Plemsi and converts failures into domain errors. */
  private async get (path: string, apiKey: string, params?: Record<string, number>): Promise<AxiosResponse> {
    try {
      return await axios.get(`${URL_PLEMSI}${path}`, this.buildConfig(apiKey, params))
    } catch (error) {
      throw this.buildError(error)
    }
  }

  /** Converts an axios failure into an Error carrying the Plemsi response body. */
  private buildError (error: unknown): Error {
    if (isAxiosError(error)) {
      console.error('Plemsi payroll request failed', { status: error.response?.status, data: error.response?.data })
      return new Error(JSON.stringify(error.response?.data))
    }

    console.error('Unexpected payroll error', { error })
    return new Error('Error en el facturador de Plemsi')
  }
}
