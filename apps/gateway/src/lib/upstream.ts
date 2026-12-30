import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { config, ServiceName, serviceUrls } from '../config';
import { currentRequestId } from '../middleware/requestContext';
import { CircuitBreaker } from './circuitBreaker';

/** The service gave no usable answer: down, too slow, or its circuit is open. */
export class ServiceUnavailableError extends Error {
  constructor(public readonly service: ServiceName, public readonly reason: string) {
    super(`${service} is unavailable (${reason})`);
  }
}

const newBreaker = () => new CircuitBreaker(config.breakerFailures, config.breakerOpenMs);

export const breakers: Record<ServiceName, CircuitBreaker> = {
  accounts: newBreaker(),
  catalog: newBreaker(),
  orders: newBreaker(),
  insights: newBreaker(),
};

/** Tests start from closed circuits. */
export function resetBreakers(): void {
  Object.values(breakers).forEach((breaker) => breaker.succeed());
}

/** The service answered, but only to say that something it depends on is down. */
const COUNTS_AS_FAILURE = new Set([502, 503, 504]);

/**
 * The only place where the gateway calls another service. Every call gets a
 * timeout, the request id for tracing, and the circuit breaker.
 * Resolves for any HTTP status; throws only when there was no answer.
 */
export async function callService(
  service: ServiceName,
  request: AxiosRequestConfig
): Promise<AxiosResponse> {
  const breaker = breakers[service];
  if (!breaker.tryAcquire()) {
    throw new ServiceUnavailableError(service, 'circuit open');
  }
  const requestId = currentRequestId();
  try {
    const response = await axios.request({
      timeout: config.requestTimeoutMs,
      ...request,
      baseURL: serviceUrls[service],
      headers: { ...request.headers, ...(requestId ? { 'X-Request-Id': requestId } : {}) },
      validateStatus: () => true,
    });
    if (COUNTS_AS_FAILURE.has(response.status)) breaker.fail();
    else breaker.succeed();
    return response;
  } catch (error: any) {
    breaker.fail();
    throw new ServiceUnavailableError(service, error?.code || error?.message || 'no answer');
  }
}

/** Health checks skip the breaker, so they always show the real state. */
export async function isHealthy(service: ServiceName): Promise<boolean> {
  try {
    const response = await axios.get('/health', {
      baseURL: serviceUrls[service],
      timeout: config.healthTimeoutMs,
    });
    return response.status === 200;
  } catch {
    return false;
  }
}
