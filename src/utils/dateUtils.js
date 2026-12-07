import { format, parseISO, isValid } from 'date-fns';

export const formatDate = (dateStr, formatPattern = 'MMM dd, yyyy') => {
  if (!dateStr) return '';
  try {
    const date = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
    return isValid(date) ? format(date, formatPattern) : dateStr;
  } catch {
    return dateStr;
  }
};

export const formatTime = (timeStr) => {
  if (!timeStr) return '';
  try {
    if (timeStr.includes('T')) {
      const date = parseISO(timeStr);
      if (isValid(date)) return format(date, 'hh:mm a');
    }
    const [hours, minutes] = timeStr.split(':');
    if (hours !== undefined && minutes !== undefined) {
      const date = new Date();
      date.setHours(parseInt(hours, 10), parseInt(minutes, 10));
      return format(date, 'hh:mm a');
    }
    return timeStr;
  } catch {
    return timeStr;
  }
};

export const formatDateTime = (dateTimeStr) => formatDate(dateTimeStr, 'MMM dd, yyyy | hh:mm a');

export const getNextNDays = (n = 7) => {
  const days = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    days.push({
      fullDate: format(date, 'yyyy-MM-dd'),
      dayName: i === 0 ? 'Today' : format(date, 'EEE'),
      dateNum: format(date, 'dd'),
      monthName: format(date, 'MMM')
    });
  }
  return days;
};
