import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { NotificationType } from '../enums/app.enums';
import { APP_CONSTANTS } from '../constants/app.constants';

export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  duration?: number;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private readonly notificationsSubject = new BehaviorSubject<Notification[]>([]);
  public readonly notifications$: Observable<Notification[]> = this.notificationsSubject.asObservable();

  show(type: NotificationType, message: string, duration: number = APP_CONSTANTS.NOTIFICATION_TIMEOUT): void {
    const notification: Notification = {
      id: this.generateId(),
      type,
      message,
      duration
    };

    const currentNotifications = this.notificationsSubject.value;
    this.notificationsSubject.next([...currentNotifications, notification]);

    // Auto remove after duration
    setTimeout(() => {
      this.remove(notification.id);
    }, duration);
  }

  success(message: string, duration?: number): void {
    this.show(NotificationType.SUCCESS, message, duration || APP_CONSTANTS.NOTIFICATION_TIMEOUT);
  }

  error(message: string, duration?: number): void {
    this.show(NotificationType.ERROR, message, duration || APP_CONSTANTS.NOTIFICATION_TIMEOUT);
  }

  warning(message: string, duration?: number): void {
    this.show(NotificationType.WARNING, message, duration || APP_CONSTANTS.NOTIFICATION_TIMEOUT);
  }

  info(message: string, duration?: number): void {
    this.show(NotificationType.INFO, message, duration || APP_CONSTANTS.NOTIFICATION_TIMEOUT);
  }

  remove(id: string): void {
    const currentNotifications = this.notificationsSubject.value;
    const filteredNotifications = currentNotifications.filter(n => n.id !== id);
    this.notificationsSubject.next(filteredNotifications);
  }

  clear(): void {
    this.notificationsSubject.next([]);
  }

  private generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }
}
