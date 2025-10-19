import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'none';

@Injectable({ providedIn: 'root' })
export class LoggerService {
  private level: LogLevel = environment.production ? 'warn' : 'debug';

  setLevel(level: LogLevel) {
    this.level = level;
  }

  private allows(level: LogLevel): boolean {
    const order: LogLevel[] = ['debug', 'info', 'warn', 'error', 'none'];
    return order.indexOf(level) >= order.indexOf(this.level) && this.level !== 'none';
  }

  debug(...args: unknown[]) { if (!environment.production && this.allows('debug')) console.debug(...args); }
  info(...args: unknown[]) { if (this.allows('info')) console.info(...args); }
  warn(...args: unknown[]) { if (this.allows('warn')) console.warn(...args); }
  error(...args: unknown[]) { if (this.allows('error')) console.error(...args); }
}
