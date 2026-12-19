const ROLES = {
  EMPLOYEE: 'employee',
  SUPPORT: 'support',
};

const CATEGORIES = ['Hardware', 'Network', 'Software', 'Printer', 'Other'];

const ASSIGNABLE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const PRIORITIES = ['Unassigned', ...ASSIGNABLE_PRIORITIES];

const STATUSES = ['Pending', 'In Progress', 'Completed'];

module.exports = {
  ROLES,
  CATEGORIES,
  ASSIGNABLE_PRIORITIES,
  PRIORITIES,
  STATUSES,
};
