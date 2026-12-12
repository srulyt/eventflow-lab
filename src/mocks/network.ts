export interface NetworkSimulationConfig {
  minLatencyMs: number
  maxLatencyMs: number
  fixedLatencyMs: number | null
  errorRate: number // 0..1
  failNextRequest: boolean
  offline: boolean
}

let config: NetworkSimulationConfig = {
  minLatencyMs: 150,
  maxLatencyMs: 450,
  fixedLatencyMs: null,
  errorRate: 0,
  failNextRequest: false,
  offline: false,
}

export function getNetworkConfig(): NetworkSimulationConfig {
  return { ...config }
}

export function setNetworkConfig(partial: Partial<NetworkSimulationConfig>): void {
  config = { ...config, ...partial }
}

export function resetNetworkConfig(): void {
  config = {
    minLatencyMs: 150,
    maxLatencyMs: 450,
    fixedLatencyMs: null,
    errorRate: 0,
    failNextRequest: false,
    offline: false,
  }
}

export function disableNetworkSimulationForTests(): void {
  config = {
    minLatencyMs: 0,
    maxLatencyMs: 0,
    fixedLatencyMs: 0,
    errorRate: 0,
    failNextRequest: false,
    offline: false,
  }
}

let rngState = 1337
function nextPseudoRandom(): number {
  rngState = (rngState * 1664525 + 1013904223) % 4294967296
  return rngState / 4294967296
}

export async function applyNetworkSimulation(bypassFailure = false): Promise<Response | null> {
  const delayMs =
    config.fixedLatencyMs !== null
      ? config.fixedLatencyMs
      : config.maxLatencyMs > 0
        ? Math.round(
            config.minLatencyMs +
              nextPseudoRandom() * Math.max(0, config.maxLatencyMs - config.minLatencyMs),
          )
        : 0

  if (delayMs > 0) {
    await new Promise((resolve) => setTimeout(resolve, delayMs))
  }

  if (bypassFailure) return null

  if (config.offline) {
    return Response.json(
      { error: 'offline', message: 'Network is offline (simulated in Demo Panel).' },
      { status: 503 },
    )
  }

  if (config.failNextRequest) {
    config.failNextRequest = false
    return Response.json(
      {
        error: 'simulated_failure',
        message: 'Simulated API error triggered by "Fail next request" in Demo Panel.',
      },
      { status: 500 },
    )
  }

  if (config.errorRate > 0 && nextPseudoRandom() < config.errorRate) {
    return Response.json(
      {
        error: 'simulated_flaky_error',
        message: 'Transient error (simulated by Demo Panel error rate). Please retry.',
      },
      { status: 503 },
    )
  }

  return null
}
