import { Router, type Request, type Response } from 'express'
import { prisma } from '../lib/prisma.js'
import { computeSchemaDiff } from '../lib/schema-diff.js'

const router = Router()

router.get('/compare', async (req: Request, res: Response): Promise<void> => {
  try {
    const { source, target } = req.query

    if (!source || !target) {
      res.status(400).json({
        success: false,
        error: 'source and target environment names are required',
      })
      return
    }

    const sourceName = String(source)
    const targetName = String(target)

    if (sourceName === targetName) {
      res.status(400).json({
        success: false,
        error: 'source and target environments must be different',
      })
      return
    }

    const [sourceEnv, targetEnv] = await Promise.all([
      prisma.environment.findUnique({
        where: { name: sourceName },
        include: {
          subgraphs: {
            include: {
              schemaVersions: {
                orderBy: { createdAt: 'desc' as const },
                take: 1,
              },
            },
          },
        },
      }),
      prisma.environment.findUnique({
        where: { name: targetName },
        include: {
          subgraphs: {
            include: {
              schemaVersions: {
                orderBy: { createdAt: 'desc' as const },
                take: 1,
              },
            },
          },
        },
      }),
    ])

    if (!sourceEnv) {
      res.status(404).json({ success: false, error: `Environment "${sourceName}" not found` })
      return
    }
    if (!targetEnv) {
      res.status(404).json({ success: false, error: `Environment "${targetName}" not found` })
      return
    }

    const sourceSDLs = sourceEnv.subgraphs
      .filter((sg) => sg.schemaVersions.length > 0)
      .map((sg) => ({ subgraphName: sg.name, sdl: sg.schemaVersions[0].schemaSdl }))

    const targetSDLs = targetEnv.subgraphs
      .filter((sg) => sg.schemaVersions.length > 0)
      .map((sg) => ({ subgraphName: sg.name, sdl: sg.schemaVersions[0].schemaSdl }))

    if (sourceSDLs.length === 0) {
      res.json({
        success: true,
        data: {
          sourceEnvironment: sourceName,
          targetEnvironment: targetName,
          typeDiffs: [],
          summary: { typesAdded: 0, typesRemoved: 0, typesModified: 0, typesUnchanged: 0, fieldsAdded: 0, fieldsRemoved: 0, fieldsModified: 0 },
          warning: `源环境「${sourceEnv.label}」没有可用的 Schema 版本`,
        },
      })
      return
    }

    if (targetSDLs.length === 0) {
      res.json({
        success: true,
        data: {
          sourceEnvironment: sourceName,
          targetEnvironment: targetName,
          typeDiffs: [],
          summary: { typesAdded: 0, typesRemoved: 0, typesModified: 0, typesUnchanged: 0, fieldsAdded: 0, fieldsRemoved: 0, fieldsModified: 0 },
          warning: `目标环境「${targetEnv.label}」没有可用的 Schema 版本`,
        },
      })
      return
    }

    const result = computeSchemaDiff(sourceSDLs, targetSDLs)
    result.sourceEnvironment = sourceName
    result.targetEnvironment = targetName

    const typeDiffsWithoutUnchanged = result.typeDiffs.filter((t) => t.changeType !== 'unchanged')
    const unchangedCount = result.typeDiffs.filter((t) => t.changeType === 'unchanged').length
    result.summary.typesUnchanged = unchangedCount

    res.json({
      success: true,
      data: {
        ...result,
        typeDiffs: typeDiffsWithoutUnchanged,
        totalTypes: result.typeDiffs.length,
      },
    })
  } catch (error) {
    console.error('Diff comparison error:', error)
    res.status(500).json({
      success: false,
      error: 'Failed to compute schema diff',
    })
  }
})

export default router
