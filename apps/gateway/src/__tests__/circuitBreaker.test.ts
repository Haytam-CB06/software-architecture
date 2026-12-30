import { CircuitBreaker } from '../lib/circuitBreaker';

describe('CircuitBreaker', () => {
  let time = 0;
  const newBreaker = () => new CircuitBreaker(3, 1000, () => time);
  beforeEach(() => {
    time = 0;
  });

  it('opens after three failures in a row', () => {
    const breaker = newBreaker();
    breaker.fail();
    breaker.fail();
    expect(breaker.tryAcquire()).toBe(true);
    breaker.fail();
    expect(breaker.state).toBe('open');
    expect(breaker.tryAcquire()).toBe(false);
  });

  it('starts counting again after a success', () => {
    const breaker = newBreaker();
    breaker.fail();
    breaker.fail();
    breaker.succeed();
    breaker.fail();
    expect(breaker.state).toBe('closed');
  });

  it('lets one trial call through after the pause, and closes if it works', () => {
    const breaker = newBreaker();
    for (let i = 0; i < 3; i += 1) breaker.fail();
    time = 1000;
    expect(breaker.tryAcquire()).toBe(true);
    expect(breaker.tryAcquire()).toBe(false);
    breaker.succeed();
    expect(breaker.state).toBe('closed');
  });

  it('opens again if the trial call fails', () => {
    const breaker = newBreaker();
    for (let i = 0; i < 3; i += 1) breaker.fail();
    time = 1000;
    breaker.tryAcquire();
    breaker.fail();
    expect(breaker.state).toBe('open');
    time = 1500;
    expect(breaker.tryAcquire()).toBe(false);
  });
});
