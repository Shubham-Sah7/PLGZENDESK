import { PrismaClient } from './generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// The local `prisma dev` database can only serve one connection reliably,
// so DATABASE_POOL_MAX=1 in development serialises queries. Leave it unset
// in production to use the driver's default pool size.
const poolMax = Number.parseInt(process.env.DATABASE_POOL_MAX ?? '', 10)

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      ...(poolMax > 0 ? { max: poolMax } : {}),
    }),
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

export default prisma
