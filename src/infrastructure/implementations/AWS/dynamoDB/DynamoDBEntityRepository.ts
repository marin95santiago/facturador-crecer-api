import path from 'path'
import * as dotenv from 'dotenv'
import { AttributeValue, DynamoDBClient, PutItemCommand, ScanCommand, GetItemCommand, UpdateItemCommand, DeleteItemCommand } from '@aws-sdk/client-dynamodb'
import { marshall } from '@aws-sdk/util-dynamodb'
import { ElectronicResolution } from 'domain/entities/ElectronicResolution.entity'
import { Entity } from 'domain/entities/Entity.entity'
import { EntityRepository } from '../../../../domain/repositories/Entity.repository'
import { parseElectronicResolutionsFromItem } from './parseElectronicResolutions'

dotenv.config({
  path: path.resolve(__dirname, '../../../../../.env')
})

export class DynamoDBEntityRepository implements EntityRepository {
  private readonly client = new DynamoDBClient({ region: 'us-east-1' })
  private readonly _environment: string = process.env.ENVIRONMENT || ''
  private readonly _project: string = process.env.PROJECT || ''
  private readonly _table: string = 'Entities'

  async save(entity: Entity): Promise<Entity> {
    await this.putEntity(entity)
    return entity
  }

  /** Returns every entity in the table. */
  async getAll (): Promise<Entity[]> {
    const tableName = `${this._project}-${this._environment}-${this._table}`
    const ids: string[] = []
    let lastEvaluatedKey: Record<string, AttributeValue> | undefined

    do {
      const params: {
        TableName: string
        ExclusiveStartKey?: Record<string, AttributeValue>
      } = {
        TableName: tableName
      }

      if (lastEvaluatedKey !== undefined) {
        params.ExclusiveStartKey = lastEvaluatedKey
      }

      const response = await this.client.send(new ScanCommand(params))
      const items = response.Items ?? []

      for (const item of items) {
        if (item.id?.S === undefined || item.id.S === '') {
          throw new Error('Found an entity item without id while scanning Entities')
        }
        ids.push(item.id.S)
      }

      lastEvaluatedKey = response.LastEvaluatedKey
    } while (lastEvaluatedKey !== undefined)

    const entities: Entity[] = []

    for (const id of ids) {
      const entity = await this.getById(id)
      if (entity !== null) {
        entities.push(entity)
      }
    }

    return entities
  }

  /*
  async getAll(): Promise<Entity[]> {
    const params = {
      TableName: `${this._project}-${this._environment}-Users`
    }
    const response = await this.client.send(new ScanCommand(params))

    const items = (response.Items !== undefined) ? response.Items : []

    const users = items.map((item: any) => {
      return {
        id: item.id.S ?? '',
        email: item.email.S ?? '',
        name: item.name.S ?? '',
        lastname: item.lastname.S ?? '',
        entityId: item.entityId.S ?? '',
        state: item.state.S ?? '',      
        permissions: item.permissions.L !== undefined
          ? item.permissions.L.map((permission: { S: string | undefined }) => {
            if (permission.S !== undefined) {
              return permission.S
            } else {
              return ''
            }
          })
          : ['']
      }
    })

    return users
  }
  */
  async getById(id: string): Promise<Entity | null> {
    const params = {
      TableName: `${this._project}-${this._environment}-${this._table}`,
      Key: marshall({
        id
      }, {
        removeUndefinedValues: true
      })
    }
    const response = await this.client.send(new GetItemCommand(params))

    const item = (response.Item !== undefined) ? response.Item : null

    if (item === null) return null
    const entity = {
      id: item.id.S ?? '',
      name: item.name.S ?? '',
      entityTypeCode: item.entityTypeCode.S ?? '',
      document: item.document.S ?? '',
      dv: item.dv ? Number(item.dv.N) : 0,
      address: item.address?.M !== undefined
        ?
          {
            description: item.address.M.description.S ?? '',
            city: item.address.M.city.M !== undefined 
              ?
                {
                  code: item.address.M.city.M.code.S ?? '',
                  description: item.address.M.city.M.description.S ?? ''
                }
              : { code: '', description: '' },
          }
        : undefined,
      email: item.email.S ?? '',
      phone: item.phone.S ?? '',
      apiKeyPlemsi: item.apiKeyPlemsi.S ?? undefined,
      state: item.state.S ?? '',
      signatories: item.signatories.L !== undefined
        ? item.signatories.L.map(signatory => {
          if (signatory.M !== undefined) {
            return {
              name: signatory.M.name.S ?? '',
              lastname: signatory.M.lastname.S ?? '',
              document: signatory.M.document.S ?? '',
              documentType: {
                code: signatory.M.documentType?.M?.code?.S ?? '',
                description: signatory.M.documentType?.M?.description?.S ?? '',
              }
            }
          } else {
            return {
              name: '',
              lastname: '',
              document: '',
              documentType: {
                code: '',
                description: ''
              }
            }
          }
        })
        : undefined,
      planExpiredAt: item.planExpiredAt?.S ?? undefined,
      resolutions: parseElectronicResolutionsFromItem(item)
    }

    return entity
  }

  async getByDocument(document: string): Promise<Entity | null> {
    const params = {
      TableName: `${this._project}-${this._environment}-${this._table}`,
      FilterExpression: 'document = :document',
      ExpressionAttributeValues: marshall({
        ':document': document
      },
      {
        removeUndefinedValues: true
      })
    }
    const response = await this.client.send(new ScanCommand(params))

    const item = (response.Items !== undefined && response.Items.length > 0) ? response.Items[0] : null

    if (item === null) return null

    const entity = {
      id: item.id.S ?? '',
      name: item.name.S ?? '',
      entityTypeCode: item.entityTypeCode.S ?? '',
      document: item.document.S ?? '',
      dv: item.dv ? Number(item.dv.N) : 0,
      address: item.address?.M !== undefined
        ?
          {
            description: item.address.M.description.S ?? '',
            city: item.address.M.city?.M !== undefined 
              ?
                {
                  code: item.address.M.city.M.code.S ?? '',
                  description: item.address.M.city.M.description.S ?? ''
                }
              : { code: '', description: '' },
          }
        : undefined,
      email: item.email.S ?? '',
      phone: item.phone.S ?? '',
      apiKeyPlemsi: item.apiKeyPlemsi.S ?? undefined,
      state: item.state.S ?? '',
      signatories: item.signatories.L !== undefined
        ? item.signatories.L.map(signatory => {
          if (signatory.M !== undefined) {
            return {
              name: signatory.M.name.S ?? '',
              lastname: signatory.M.lastname.S ?? '',
              document: signatory.M.document.S ?? '',
              documentType: {
                code: signatory.M.documentType?.M?.code?.S ?? '',
                description: signatory.M.documentType?.M?.description?.S ?? '',
              }
            }
          } else {
            return {
              name: '',
              lastname: '',
              document: '',
              documentType: {
                code: '',
                description: ''
              }
            }
          }
        })
        : undefined,
      planExpiredAt: item.planExpiredAt?.S ?? undefined,
      resolutions: parseElectronicResolutionsFromItem(item)
    }

    return entity
  }
  
  async update(entity: Entity): Promise<Entity> {
    await this.putEntity(entity)
    return entity
  }

  /** Writes the entity and keeps stored attributes that this model does not map. */
  private async putEntity(entity: Entity): Promise<void> {
    const tableName = `${this._project}-${this._environment}-${this._table}`
    const item = marshall({
      id: entity.id ?? '',
      name: entity.name ?? '',
      entityTypeCode: entity.entityTypeCode ?? '',
      document: entity.document ?? '',
      dv: entity.dv ? Number(entity.dv) : 0,
      signatories: entity.signatories ?? undefined,
      address: entity.address ?? undefined,
      email: entity.email ?? '',
      phone: entity.phone ?? undefined,
      apiKeyPlemsi: entity.apiKeyPlemsi ?? undefined,
      state: entity.state ?? '',
      planExpiredAt: entity.planExpiredAt ?? undefined,
      resolutions: entity.resolutions ?? undefined
    }, { removeUndefinedValues: true })

    const current = await this.client.send(new GetItemCommand({
      TableName: tableName,
      Key: marshall({ id: entity.id ?? '' })
    }))

    if (current.Item !== undefined) {
      for (const attributeName of Object.keys(current.Item)) {
        if (item[attributeName] === undefined) {
          item[attributeName] = current.Item[attributeName]
        }
      }
    }

    await this.client.send(new PutItemCommand({
      TableName: tableName,
      Item: item
    }))
  }

  /** Writes only the resolutions array and leaves flat resolution attributes unchanged. */
  async saveResolutions (entityId: string, resolutions: ElectronicResolution[]): Promise<void> {
    const params = {
      TableName: `${this._project}-${this._environment}-${this._table}`,
      Key: marshall({
        id: entityId
      }),
      UpdateExpression: 'SET resolutions = :resolutions',
      ExpressionAttributeValues: marshall({
        ':resolutions': resolutions
      }, { removeUndefinedValues: true })
    }
    await this.client.send(new UpdateItemCommand(params))
  }

  /** Removes legacy flat resolution attributes without touching the resolutions array. */
  async removeLegacyResolutionAttributes (entityId: string): Promise<void> {
    const params = {
      TableName: `${this._project}-${this._environment}-${this._table}`,
      Key: marshall({
        id: entityId
      }),
      UpdateExpression: 'REMOVE resolution, resolutionText, prefix, lastElectronicBillNumber, resolutionDS, resolutionTextDS, lastSupportDocumentNumber, resolutionNC, resolutionTextNC, prefixNC, lastCreditNumber, resolutionNCDS, resolutionTextNCDS, prefixNCDS, lastCreditSupportDocumentNumber'
    }
    await this.client.send(new UpdateItemCommand(params))
  }

  /** Deletes an entity by id. */
  async delete (id: string): Promise<void> {
    const params = {
      TableName: `${this._project}-${this._environment}-${this._table}`,
      Key: marshall({
        id
      })
    }
    await this.client.send(new DeleteItemCommand(params))
  }
}
