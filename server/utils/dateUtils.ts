// Date utility functions for consistent API responses

/**
 * Safely converts database timestamps (strings) to ISO format for API responses
 * Handles both Date objects and string timestamps from database
 */
export function toISOString(date: Date | string | null | undefined): string {
  if (!date) return new Date().toISOString();
  
  if (typeof date === 'string') {
    // Parse string timestamp from database
    const parsedDate = new Date(date);
    return parsedDate.toISOString();
  }
  
  if (date instanceof Date) {
    return date.toISOString();
  }
  
  // Fallback for unexpected types
  return new Date().toISOString();
}

/**
 * Format date for display in admin interface
 */
export function formatDisplayDate(date: Date | string | null | undefined): string {
  if (!date) return '';
  
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  return dateObj.toLocaleDateString() + ' ' + dateObj.toLocaleTimeString();
}

/**
 * Parse query date parameters safely
 */
export function parseQueryDate(dateString: string | undefined): Date | undefined {
  if (!dateString) return undefined;
  
  const parsed = new Date(dateString);
  return isNaN(parsed.getTime()) ? undefined : parsed;
}