export type BreakerState = 'closed' | 'open' | 'half-open';

/**
 * Stops calling a service that keeps failing, so callers get a fast answer
 * instead of waiting for a timeout every time.
 *
 * closed    -> calls go through; failures in a row are counted
 * open      -> calls are refused straight away
 * half-open -> after a pause, one trial call decides: close again, or reopen
 */
export class CircuitBreaker {
  private failures = 0;
  private openedAt = 0;
  private current: BreakerState = 'closed';

  constructor(
    private readonly maxFailures: number,
    private readonly openMs: number,
    private readonly now: () => number = Date.now
  ) {}

  get state(): BreakerState {
    return this.current;
  }

  /** True when a call may go out. Moves open -> half-open once the pause is over. */
  tryAcquire(): boolean {
    if (this.current === 'closed') return true;
    if (this.current === 'open' && this.now() - this.openedAt >= this.openMs) {
      this.current = 'half-open';
      return true;
    }
    return false;
  }

  succeed(): void {
    this.failures = 0;
    this.current = 'closed';
  }

  fail(): void {
    this.failures += 1;
    if (this.current === 'half-open' || this.failures >= this.maxFailures) {
      this.current = 'open';
      this.openedAt = this.now();
    }
  }
}
