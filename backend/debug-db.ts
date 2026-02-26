import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const cards = await prisma.card.findMany({ 
    orderBy: { createdAt: 'desc' }, 
    take: 3 
  })
  console.log('--- Latest 3 Cards ---')
  console.log(JSON.stringify(cards, null, 2))
}

main()
  .catch(e => console.error(e))
  .finally(async () => {
    await prisma.$disconnect()
  })
