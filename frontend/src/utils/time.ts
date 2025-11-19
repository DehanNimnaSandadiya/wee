/**
 * Time utility functions for timezone-aware message timestamp formatting
 * Uses native Intl API for timezone support with fallbacks
 */

/**
 * Formats a message timestamp to user's local timezone
 * @param isoString - ISO 8601 timestamp string from server
 * @returns Object with short display time and full tooltip
 */
export const formatMessageTime = (isoString: string): { short: string; tooltip: string } => {
  try {
    const date = new Date(isoString);
    
    // Validate date
    if (isNaN(date.getTime())) {
      return { short: 'Invalid', tooltip: 'Invalid date' };
    }

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    // Get user's locale and timezone
    const locale = navigator.language || 'en-US';
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    // Format full datetime for tooltip
    const tooltip = new Intl.DateTimeFormat(locale, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: timezone,
    }).format(date);

    // Format short time based on recency
    let short: string;

    if (diffMins < 1) {
      short = 'Just now';
    } else if (diffMins < 60) {
      short = `${diffMins}m`;
    } else if (diffHours < 24) {
      // Today - show time only
      short = new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: timezone,
      }).format(date);
    } else if (diffDays === 1) {
      short = 'Yesterday';
    } else if (diffDays < 7) {
      short = `${diffDays}d`;
    } else {
      // Older than a week - show date
      short = new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        timeZone: timezone,
      }).format(date);
    }

    return { short, tooltip };
  } catch (error) {
    console.error('Error formatting time:', error);
    return { short: '--', tooltip: 'Unable to format time' };
  }
};

/**
 * Formats relative time (e.g., "2 hours ago")
 * @param isoString - ISO 8601 timestamp string
 * @returns Relative time string
 */
export const formatRelativeTime = (isoString: string): string => {
  try {
    const date = new Date(isoString);
    if (isNaN(date.getTime())) {
      return 'Unknown';
    }

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) {
      return 'Just now';
    } else if (diffMins < 60) {
      return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
    } else if (diffHours < 24) {
      return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
    } else if (diffDays < 7) {
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } else {
      const locale = navigator.language || 'en-US';
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      return new Intl.DateTimeFormat(locale, {
        month: 'short',
        day: 'numeric',
        year: diffDays > 365 ? 'numeric' : undefined,
        timeZone: timezone,
      }).format(date);
    }
  } catch (error) {
    console.error('Error formatting relative time:', error);
    return 'Unknown';
  }
};





