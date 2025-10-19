import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PerformanceService {
  private measurements = new Map<string, number>();

  /**
   * Start measuring performance
   */
  startMeasure(key: string): void {
    this.measurements.set(key, performance.now());
  }

  /**
   * End measuring and log the result
   */
  endMeasure(key: string, description?: string): number {
    const startTime = this.measurements.get(key);
    if (!startTime) {
      console.warn(`No start time found for measurement: ${key}`);
      return 0;
    }

    const duration = performance.now() - startTime;
    const label = description || key;
    
    if (!environment.production) {
      console.log(`⚡ Performance: ${label} took ${duration.toFixed(2)}ms`);
    }
    
    this.measurements.delete(key);
    return duration;
  }

  /**
   * Measure async function execution time
   */
  async measureAsync<T>(key: string, fn: () => Promise<T>, description?: string): Promise<T> {
    this.startMeasure(key);
    try {
      const result = await fn();
      this.endMeasure(key, description);
      return result;
    } catch (error) {
      this.endMeasure(key, `${description || key} (failed)`);
      throw error;
    }
  }

  /**
   * Measure sync function execution time
   */
  measure<T>(key: string, fn: () => T, description?: string): T {
    this.startMeasure(key);
    try {
      const result = fn();
      this.endMeasure(key, description);
      return result;
    } catch (error) {
      this.endMeasure(key, `${description || key} (failed)`);
      throw error;
    }
  }
}
