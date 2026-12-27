type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";

export class CircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failureCount = 0;
  private nextAttemptAt = 0;

  constructor(
    private readonly name: string,
    private readonly failureThreshold = 3,
    private readonly resetTimeoutMs = 60_000
  ) {}

  getState(): CircuitState {
    if (this.state === "OPEN" && Date.now() >= this.nextAttemptAt) {
      this.state = "HALF_OPEN";
    }
    return this.state;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    const current = this.getState();
    if (current === "OPEN") {
      throw new Error(`Circuit breaker "${this.name}" is OPEN`);
    }

    try {
      const result = await fn();
      this.failureCount = 0;
      this.state = "CLOSED";
      return result;
    } catch (error) {
      this.failureCount += 1;
      if (this.failureCount >= this.failureThreshold) {
        this.state = "OPEN";
        this.nextAttemptAt = Date.now() + this.resetTimeoutMs;
      }
      throw error;
    }
  }
}

export const emailCircuitBreaker = new CircuitBreaker("order-email", 3, 60_000);
