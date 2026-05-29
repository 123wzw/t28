import { Router, type Request, type Response } from 'express'
import { prisma } from '../lib/prisma.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const [environmentCount, subgraphCount, schemaVersionCount, changeRecordCount, activeEnvironment] =
      await Promise.all([
        prisma.environment.count(),
        prisma.subgraphConfig.count(),
        prisma.schemaVersion.count(),
        prisma.changeRecord.count(),
        prisma.environment.findFirst({
          where: { active: true },
          include: {
            _count: {
              select: { subgraphs: true },
            },
          },
        }),
      ])

    const recentChanges = await prisma.changeRecord.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        schemaVersion: {
          include: {
            subgraphConfig: {
              select: { name: true },
            },
          },
        },
      },
    })

    const subgraphsByStatus = await prisma.subgraphConfig.groupBy({
      by: ['status'],
      _count: { status: true },
    })

    res.json({
      success: true,
      data: {
        environmentCount,
        subgraphCount,
        schemaVersionCount,
        changeRecordCount,
        activeEnvironment,
        recentChanges,
        subgraphsByStatus,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard statistics',
    })
  }
})

export default router
