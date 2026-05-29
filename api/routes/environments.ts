import { Router, type Request, type Response } from 'express'
import { prisma } from '../lib/prisma.js'

const router = Router()

const HEALTH_CHECK_TIMEOUT_MS = 5000

async function checkSubgraphHealth(url: string): Promise<{ reachable: boolean; latencyMs: number; error?: string }> {
  const start = Date.now()
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), HEALTH_CHECK_TIMEOUT_MS)
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: '{ __schema { queryType { name } } }',
      }),
      signal: controller.signal,
    })
    clearTimeout(timer)
    const latencyMs = Date.now() - start
    if (response.ok) {
      const json = await response.json()
      if (json.errors) {
        return { reachable: true, latencyMs, error: json.errors[0]?.message }
      }
      return { reachable: true, latencyMs }
    }
    return { reachable: false, latencyMs, error: `HTTP ${response.status}` }
  } catch (err: any) {
    const latencyMs = Date.now() - start
    if (err.name === 'AbortError') {
      return { reachable: false, latencyMs, error: `Timeout after ${HEALTH_CHECK_TIMEOUT_MS}ms` }
    }
    return { reachable: false, latencyMs, error: err.message || 'Connection refused' }
  }
}

router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const environments = await prisma.environment.findMany({
      include: {
        _count: {
          select: { subgraphs: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    })

    res.json({
      success: true,
      data: environments,
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to fetch environments',
    })
  }
})

router.post('/switch', async (req: Request, res: Response): Promise<void> => {
  try {
    const { target } = req.body

    if (!target || !['development', 'testing', 'production'].includes(target)) {
      res.status(400).json({
        success: false,
        error: 'Invalid target environment. Must be development, testing, or production',
      })
      return
    }

    const targetEnv = await prisma.environment.findUnique({
      where: { name: target },
      include: { subgraphs: true },
    })

    if (!targetEnv) {
      res.status(404).json({
        success: false,
        error: `Environment "${target}" not found`,
      })
      return
    }

    const previousEnv = await prisma.environment.findFirst({
      where: { active: true },
    })

    const healthResults = await Promise.all(
      targetEnv.subgraphs.map(async (subgraph) => {
        const health = await checkSubgraphHealth(subgraph.url)
        return {
          id: subgraph.id,
          name: subgraph.name,
          url: subgraph.url,
          ...health,
        }
      })
    )

    const failedSubgraphs = healthResults.filter((r) => !r.reachable)
    const successSubgraphs = healthResults.filter((r) => r.reachable)

    for (const result of healthResults) {
      const newStatus = result.reachable ? 'healthy' : 'error'
      await prisma.subgraphConfig.update({
        where: { id: result.id },
        data: { status: newStatus },
      })
    }

    if (failedSubgraphs.length === targetEnv.subgraphs.length) {
      res.json({
        success: false,
        data: {
          environment: targetEnv.name,
          switched: false,
          reason: 'ALL_SUBGRAPHS_UNAVAILABLE',
          message: `目标环境「${targetEnv.label}」所有子服务均不可用，切换已取消。Gateway 状态未变更。`,
          healthResults,
        },
      })
      return
    }

    await prisma.environment.updateMany({
      where: { active: true },
      data: { active: false },
    })

    await prisma.environment.update({
      where: { id: targetEnv.id },
      data: { active: true },
    })

    for (const result of failedSubgraphs) {
      await prisma.subgraphConfig.update({
        where: { id: result.id },
        data: { status: 'error' },
      })
    }

    const partialSwitch = failedSubgraphs.length > 0

    res.json({
      success: true,
      data: {
        environment: targetEnv.name,
        label: targetEnv.label,
        active: true,
        switched: true,
        partialSwitch,
        totalSubgraphs: targetEnv.subgraphs.length,
        healthyCount: successSubgraphs.length,
        failedCount: failedSubgraphs.length,
        healthResults,
        warnings: partialSwitch
          ? failedSubgraphs.map((f) => `${f.name} (${f.url}): ${f.error}`)
          : [],
      },
    })
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to switch environment',
    })
  }
})

export default router

