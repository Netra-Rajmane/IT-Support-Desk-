export const CATEGORIES = ['Hardware', 'Network', 'Software', 'Printer', 'Other'];

export const ASSIGNABLE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const PRIORITIES = ['Unassigned', ...ASSIGNABLE_PRIORITIES];

export const STATUSES = ['Pending', 'In Progress', 'Completed'];

export const ROLES = {
  EMPLOYEE: 'employee',
  SUPPORT: 'support',
};

export const formatDate = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatDateTime = (dateString) => {
  if (!dateString) return '—';
  const date = new Date(dateString);
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getRoleLabel = (role) =>
  role === ROLES.SUPPORT ? 'IT Support Staff' : 'Employee';
