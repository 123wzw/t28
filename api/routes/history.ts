import { Router, type Request, type Response } from 'express'
import { prisma } from '../lib/prisma.js'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { subgraphId, limit } = req.query

    if (!subgraphId) {
      res.status(400).json({
        success: false,
        error: 'subgraphId query parameter is required',
      })
      return
    }

    const take = limit ? parseInt(String(limit)) : 20

    const versions = await prisma.schemaVersion.findMany({
      where: { subgraphConfigId: String(subgraphId) },
      include: {
        changeRecords: true,
      },
      orderBy: { createdAt: 'desc' },
      take,
    })

    res.json({
      success: true,
      data: versions,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch version history',
    })
  }
})

router.get('/compare', async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query

    if (!from || !to) {
      res.status(400).json({
        success: false,
        error: 'Both from and to query parameters are required',
      })
      return
    }

    const fromVersion = await prisma.schemaVersion.findUnique({
      where: { id: String(from) },
      include: { changeRecords: true },
    })

    const toVersion = await prisma.schemaVersion.findUnique({
      where: { id: String(to) },
      include: { changeRecords: true },
    })

    if (!fromVersion) {
      res.status(404).json({
        success: false,
        error: 'From version not found',
      })
      return
    }

    if (!toVersion) {
      res.status(404).json({
        success: false,
        error: 'To version not found',
      })
      return
    }

    res.json({
      success: true,
      data: {
        from: fromVersion,
        to: toVersion,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to compare versions',
    })
  }
})

export default router
