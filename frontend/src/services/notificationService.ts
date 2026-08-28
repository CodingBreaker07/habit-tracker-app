// Browser Web Notification Service
export class NotificationService {
  public static isSupported(): boolean {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  public static getPermission(): NotificationPermission {
    if (!this.isSupported()) return 'denied';
    return Notification.permission;
  }

  public static async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return 'denied';
    try {
      const perm = await Notification.requestPermission();
      return perm;
    } catch (e) {
      console.warn('Error requesting notification permission:', e);
      return 'denied';
    }
  }

  public static sendHabitNotification(
    habitName: string,
    scheduledTimeFormatted: string,
    streak: number = 0,
    onClick?: () => void
  ) {
    if (!this.isSupported() || Notification.permission !== 'granted') {
      return;
    }

    try {
      const streakEmoji = streak > 0 ? `🔥 ${streak}-day streak` : '🚀 Start your streak';
      const notification = new Notification(`⏰ Habit Alarm: ${habitName}`, {
        body: `It's ${scheduledTimeFormatted}! Time to complete your habit. (${streakEmoji})`,
        icon: '/favicon.ico',
        tag: `habit-alarm-${habitName}`,
        requireInteraction: true, // Keep notification visible until user interacts
      });

      notification.onclick = () => {
        window.focus();
        if (onClick) onClick();
        notification.close();
      };
    } catch (err) {
      console.warn('Failed to dispatch notification:', err);
    }
  }
}
