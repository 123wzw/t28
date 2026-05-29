import { Router, type Request, type Response } from 'express'
import { prisma } from '../lib/prisma.js'
import crypto from 'crypto'

const router = Router()

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const { environment } = req.query

    let envWhere = {}
    if (environment) {
      envWhere = { environment: { name: String(environment) } }
    } else {
      const activeEnv = await prisma.environment.findFirst({ where: { active: true } })
      if (activeEnv) {
        envWhere = { environmentId: activeEnv.id }
      }
    }

    const subgraphs = await prisma.subgraphConfig.findMany({
      where: envWhere,
      include: {
        environment: true,
        _count: {
          select: { schemaVersions: true },
        },
      },
      orderBy: { name: 'asc' },
    })

    res.json({
      success: true,
      data: subgraphs,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch subgraphs',
    })
  }
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const subgraph = await prisma.subgraphConfig.findUnique({
      where: { id },
      include: {
        environment: true,
        schemaVersions: {
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: {
            changeRecords: true,
          },
        },
      },
    })

    if (!subgraph) {
      res.status(404).json({
        success: false,
        error: 'Subgraph not found',
      })
      return
    }

    res.json({
      success: true,
      data: subgraph,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch subgraph',
    })
  }
})

router.post('/:id/refresh', async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params

    const subgraph = await prisma.subgraphConfig.findUnique({
      where: { id },
      include: {
        schemaVersions: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
    })

    if (!subgraph) {
      res.status(404).json({
        success: false,
        error: 'Subgraph not found',
      })
      return
    }

    const now = new Date()
    const newVersionNum = subgraph.schemaVersions.length > 0
      ? parseInt(subgraph.schemaVersions[0].version.replace('v', '')) + 1
      : 1
    const newVersion = `v${newVersionNum}`

    const previousSdl = subgraph.schemaVersions.length > 0
      ? subgraph.schemaVersions[0].schemaSdl
      : ''

    const checksum = crypto
      .createHash('md5')
      .update(previousSdl + now.toISOString())
      .digest('hex')

    const schemaVersion = await prisma.schemaVersion.create({
      data: {
        subgraphConfigId: subgraph.id,
        version: newVersion,
        schemaSdl: previousSdl,
        checksum,
        operator: 'system',
        changeRecords: {
          create: {
            changeType: 'REFRESH',
            summary: `Schema refreshed for ${subgraph.name}`,
            previousVersion: subgraph.currentVersion,
          },
        },
      },
    })

    await prisma.subgraphConfig.update({
      where: { id: subgraph.id },
      data: {
        currentVersion: newVersion,
        lastUpdatedAt: now,
      },
    })

    res.json({
      success: true,
      data: {
        version: newVersion,
        checksum,
        refreshedAt: now,
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to refresh subgraph',
    })
  }
})

export default router
