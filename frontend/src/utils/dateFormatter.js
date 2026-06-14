import { format, parseISO } from 'date-fns';

export const formatDate = (dateString, formatStr = 'yyyy-MM-dd') => {
  if (!dateString) return '';
  try {
    return format(parseISO(dateString), formatStr);
  } catch (error) {
    return dateString;
  }
};

export const formatDateTime = (dateString) => {
  return formatDate(dateString, 'yyyy-MM-dd HH:mm');
};

export const formatDateOnly = (dateString) => {
  return formatDate(dateString, 'yyyy-MM-dd');
};

