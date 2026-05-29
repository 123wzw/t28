import 'dotenv/config'
import { PrismaClient } from '../generated/prisma/client.js'
import crypto from 'crypto'

const prisma = new PrismaClient()

const subgraphSdls: Record<string, { v1: string; v2: string; v3: string }> = {
  users: {
    v1: `type User @key(fields: "id") {
  id: ID!
  name: String!
  email: String!
}

type Query {
  user(id: ID!): User
  users: [User!]!
}`,
    v2: `type User @key(fields: "id") {
  id: ID!
  name: String!
  email: String!
  avatar: String
}

type Query {
  user(id: ID!): User
  users: [User!]!
}`,
    v3: `type User @key(fields: "id") {
  id: ID!
  name: String!
  email: String!
  avatar: String
  role: UserRole!
}

enum UserRole {
  ADMIN
  MEMBER
  GUEST
}

type Query {
  user(id: ID!): User
  users: [User!]!
}`,
  },
  products: {
    v1: `type Product @key(fields: "id") {
  id: ID!
  name: String!
  price: Float!
}

type Query {
  product(id: ID!): Product
  products: [Product!]!
}`,
    v2: `type Product @key(fields: "id") {
  id: ID!
  name: String!
  price: Float!
  description: String
  category: String!
}

type Query {
  product(id: ID!): Product
  products: [Product!]!
}`,
    v3: `type Product @key(fields: "id") {
  id: ID!
  name: String!
  price: Float!
  description: String
  category: ProductCategory!
  inStock: Boolean!
}

enum ProductCategory {
  ELECTRONICS
  CLOTHING
  FOOD
  BOOKS
}

type Query {
  product(id: ID!): Product
  products(category: ProductCategory): [Product!]!
}`,
  },
  orders: {
    v1: `type Order @key(fields: "id") {
  id: ID!
  userId: ID!
  total: Float!
  status: OrderStatus!
}

enum OrderStatus {
  PENDING
  CONFIRMED
  SHIPPED
}

type Query {
  order(id: ID!): Order
  orders(userId: ID!): [Order!]!
}`,
    v2: `type Order @key(fields: "id") {
  id: ID!
  userId: ID!
  total: Float!
  status: OrderStatus!
  items: [OrderItem!]!
}

type OrderItem {
  productId: ID!
  quantity: Int!
  price: Float!
}

enum OrderStatus {
  PENDING
  CONFIRMED
  SHIPPED
  DELIVERED
}

type Query {
  order(id: ID!): Order
  orders(userId: ID!): [Order!]!
}`,
    v3: `type Order @key(fields: "id") {
  id: ID!
  userId: ID!
  total: Float!
  status: OrderStatus!
  items: [OrderItem!]!
  createdAt: String!
  shippingAddress: String
}

type OrderItem {
  productId: ID!
  quantity: Int!
  price: Float!
}

enum OrderStatus {
  PENDING
  CONFIRMED
  SHIPPED
  DELIVERED
  CANCELLED
}

type Query {
  order(id: ID!): Order
  orders(userId: ID!, status: OrderStatus): [Order!]!
}`,
  },
  reviews: {
    v1: `type Review @key(fields: "id") {
  id: ID!
  userId: ID!
  productId: ID!
  rating: Int!
  comment: String!
}

type Query {
  reviews(productId: ID!): [Review!]!
}`,
    v2: `type Review @key(fields: "id") {
  id: ID!
  userId: ID!
  productId: ID!
  rating: Int!
  comment: String!
  createdAt: String!
}

type Query {
  reviews(productId: ID!): [Review!]!
  review(id: ID!): Review
}`,
    v3: `type Review @key(fields: "id") {
  id: ID!
  userId: ID!
  productId: ID!
  rating: Int!
  comment: String!
  createdAt: String!
  helpful: Int!
}

type Query {
  reviews(productId: ID!): [Review!]!
  review(id: ID!): Review
}`,
  },
  inventory: {
    v1: `type Inventory @key(fields: "id") {
  id: ID!
  productId: ID!
  quantity: Int!
  warehouse: String!
}

type Query {
  inventory(productId: ID!): Inventory
}`,
    v2: `type Inventory @key(fields: "id") {
  id: ID!
  productId: ID!
  quantity: Int!
  warehouse: String!
  lastRestocked: String!
}

type Query {
  inventory(productId: ID!): Inventory
  inventories(warehouse: String!): [Inventory!]!
}`,
    v3: `type Inventory @key(fields: "id") {
  id: ID!
  productId: ID!
  quantity: Int!
  warehouse: String!
  lastRestocked: String!
  minThreshold: Int!
}

type Query {
  inventory(productId: ID!): Inventory
  inventories(warehouse: String!): [Inventory!]!
  lowStockAlerts: [Inventory!]!
}`,
  },
}

function makeChecksum(sdl: string): string {
  return crypto.createHash('md5').update(sdl).digest('hex')
}

async function main() {
  console.log('Seeding database...')

  await prisma.changeRecord.deleteMany()
  await prisma.schemaVersion.deleteMany()
  await prisma.subgraphConfig.deleteMany()
  await prisma.environment.deleteMany()

  const devEnv = await prisma.environment.create({
    data: { name: 'development', label: '开发环境', active: true },
  })
  const testEnv = await prisma.environment.create({
    data: { name: 'testing', label: '测试环境', active: false },
  })
  const prodEnv = await prisma.environment.create({
    data: { name: 'production', label: '生产环境', active: false },
  })

  const environments = [
    { env: devEnv, status: 'active', baseUrl: 'http://localhost:4001' },
    { env: testEnv, status: 'registered', baseUrl: 'http://localhost:4011' },
    { env: prodEnv, status: 'registered', baseUrl: 'http://localhost:4021' },
  ]

  const subgraphNames = ['users', 'products', 'orders', 'reviews', 'inventory']
  const changeTypes = ['ADDITION', 'REMOVAL', 'MODIFICATION']

  for (const { env, status, baseUrl } of environments) {
    for (const name of subgraphNames) {
      const sdlData = subgraphSdls[name]
      const url = `${baseUrl}/${name}`
      const now = new Date()

      const subgraph = await prisma.subgraphConfig.create({
        data: {
          name,
          environmentId: env.id,
          url,
          status,
          currentVersion: 'v3',
          lastUpdatedAt: now,
        },
      })

      for (const [versionKey, sdl] of Object.entries(sdlData)) {
        const createdAt = new Date(now.getTime() - (3 - parseInt(versionKey.replace('v', ''))) * 86400000)

        const prevVersion = versionKey === 'v1' ? null : `v${parseInt(versionKey.replace('v', '')) - 1}`
        const changeType = versionKey === 'v1' ? 'ADDITION' : changeTypes[parseInt(versionKey.replace('v', '')) - 1] || 'MODIFICATION'

        await prisma.schemaVersion.create({
          data: {
            subgraphConfigId: subgraph.id,
            version: versionKey,
            schemaSdl: sdl,
            checksum: makeChecksum(sdl),
            operator: 'system',
            createdAt,
            changeRecords: {
              create: {
                changeType,
                summary: versionKey === 'v1'
                  ? `Initial schema for ${name} subgraph`
                  : `Schema updated for ${name}: ${changeType.toLowerCase()} changes`,
                previousVersion: prevVersion,
                createdAt,
              },
            },
          },
        })
      }
    }
  }

  console.log('Seed completed successfully!')
}

main()
  .catch((e) => {
    console.error('Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
