import { getSupabaseClient } from './supabase';
import {
  EduVerseNotification,
  subscribeCurrentDeviceToWebPush,
  unsubscribeCurrentDeviceFromWebPush,
} from './pushNotifications';

async function updateDeviceSubscription(action: 'subscribe' | 'unsubscribe', subscription: PushSubscription): Promise<void> {
  const client = getClient();
  const { data, error } = await client.functions.invoke('parent-private-push', {
    body: {
      action,
      subscription: subscription.toJSON(),
    },
  });
  if (error) throw new Error(`Could not ${action === 'subscribe' ? 'register' : 'remove'} this device: ${error.message}`);
  if (data?.error) throw new Error(data.error);
}

async function removeParentPushSubscriptions(): Promise<void> {
  const client = getClient();
  const { data, error } = await client.functions.invoke('parent-private-push', {
    body: { action: 'disable-all' },
  });
  if (error) throw new Error(`Could not remove registered devices: ${error.message}`);
  if (data?.error) throw new Error(data.error);
}

export async function enableParentPushNotifications(): Promise<void> {
  await subscribeCurrentDeviceToWebPush();

  // Also ensure parent notification preferences & Edge Function registration stay synced when available.
  try {
    const registration = await navigator.serviceWorker.getRegistration('/') || await navigator.serviceWorker.ready;
    const subscription = await registration.pushManager.getSubscription();
    if (subscription) {
      await updateDeviceSubscription('subscribe', subscription).catch(() => undefined);
    }
    const preferences = await loadParentNotificationPreferences();
    await saveParentNotificationPreferences({ ...preferences, pushEnabled: true });
  } catch (err) {
    console.warn('Parent push preference sync warning:', err);
  }
}

export async function disableParentPushNotifications(): Promise<void> {
  try {
    const preferences = await loadParentNotificationPreferences();
    await saveParentNotificationPreferences({ ...preferences, pushEnabled: false });
  } catch {
    // ignore if preferences row not created yet
  }

  await removeParentPushSubscriptions().catch(() => undefined);
  await unsubscribeCurrentDeviceFromWebPush(true);
}

export interface ParentNotificationPreferences {
  pushEnabled: boolean;
  attendanceEnabled: boolean;
  homeworkEnabled: boolean;
  announcementEnabled: boolean;
}

interface ParentNotificationRow {
  id: string;
  school_id?: string | null;
  student_id?: string | null;
  category: EduVerseNotification['category'];
  title: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export const DEFAULT_PARENT_NOTIFICATION_PREFERENCES: ParentNotificationPreferences = {
  pushEnabled: false,
  attendanceEnabled: true,
  homeworkEnabled: true,
  announcementEnabled: true,
};

function getClient() {
  const client = getSupabaseClient();
  if (!client) throw new Error('Supabase is not configured.');
  return client;
}

function mapNotification(row: ParentNotificationRow): EduVerseNotification {
  return {
    id: row.id,
    schoolId: row.school_id || undefined,
    category: row.category,
    title: row.title,
    body: row.body,
    timestamp: row.created_at,
    read: Boolean(row.read_at),
    priority: 'normal',
    metadata: row.student_id ? { studentId: row.student_id } : undefined,
  };
}

export async function listParentNotifications(): Promise<EduVerseNotification[]> {
  const client = getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from('parent_notifications')
    .select('id, school_id, student_id, category, title, body, created_at, read_at')
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) {
    console.warn(`Could not load child notifications: ${error.message}`);
    return [];
  }
  return ((data || []) as ParentNotificationRow[]).map(mapNotification);
}

export async function getParentUnreadNotificationCount(): Promise<number> {
  const client = getSupabaseClient();
  if (!client) return 0;
  const { count, error } = await client
    .from('parent_notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);
  if (error) {
    return 0;
  }
  return count || 0;
}

export async function loadParentNotificationPreferences(): Promise<ParentNotificationPreferences> {
  const client = getSupabaseClient();
  if (!client) return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
  const { data, error } = await client
    .from('parent_notification_preferences')
    .select('push_enabled, attendance_enabled, homework_enabled, announcement_enabled')
    .maybeSingle();
  if (error || !data) return DEFAULT_PARENT_NOTIFICATION_PREFERENCES;
  return {
    pushEnabled: data.push_enabled,
    attendanceEnabled: data.attendance_enabled,
    homeworkEnabled: data.homework_enabled,
    announcementEnabled: data.announcement_enabled,
  };
}

export async function saveParentNotificationPreferences(
  preferences: ParentNotificationPreferences
): Promise<void> {
  const client = getClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) throw new Error('Sign in again to update notification preferences.');

  const { error } = await client
    .from('parent_notification_preferences')
    .upsert({
      profile_id: authData.user.id,
      push_enabled: preferences.pushEnabled,
      attendance_enabled: preferences.attendanceEnabled,
      homework_enabled: preferences.homeworkEnabled,
      announcement_enabled: preferences.announcementEnabled,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'profile_id' });
  if (error) throw new Error(`Could not save notification preferences: ${error.message}`);
}


export async function markParentNotificationsRead(): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('parent_notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  if (error) throw new Error(`Could not mark child notifications as read: ${error.message}`);
}

export async function clearParentNotifications(): Promise<void> {
  const client = getClient();
  const { error } = await client.from('parent_notifications').delete().not('id', 'is', null);
  if (error) throw new Error(`Could not clear child notifications: ${error.message}`);
}

export async function deleteParentNotification(notificationId: string): Promise<void> {
  const client = getClient();
  const { error } = await client
    .from('parent_notifications')
    .delete()
    .eq('id', notificationId);
  if (error) throw new Error(`Could not delete child notification: ${error.message}`);
}

export async function sendPrivateParentNotification(params: {
  schoolId: string;
  studentId: string;
  eventId: string;
  category: 'attendance' | 'homework' | 'announcement';
  title: string;
  body: string;
}): Promise<{ stored: number; delivered: number }> {
  const client = getClient();
  const { data, error } = await client.functions.invoke('parent-private-push', {
    body: { action: 'notify', ...params },
  });
  if (error) throw new Error(`Could not send child-specific notification: ${error.message}`);
  if (data?.error) throw new Error(data.error);
  if (typeof data?.failures === 'number' && data.failures > 0) {
    console.warn(`${data.failures} parent device notification(s) could not be delivered.`);
  }
  return {
    stored: typeof data?.stored === 'number' ? data.stored : 0,
    delivered: typeof data?.delivered === 'number' ? data.delivered : 0,
  };
}
