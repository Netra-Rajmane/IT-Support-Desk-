const STATUS_CLASS = {
  Pending: 'badge badge-status-pending',
  'In Progress': 'badge badge-status-progress',
  Completed: 'badge badge-status-completed',
};

const PRIORITY_CLASS = {
  Unassigned: 'badge badge-priority-unassigned',
  Low: 'badge badge-priority-low',
  Medium: 'badge badge-priority-medium',
  High: 'badge badge-priority-high',
  Critical: 'badge badge-priority-critical',
};

export const StatusBadge = ({ status }) => (
  <span className={STATUS_CLASS[status] || 'badge'}>
    <span className="badge-dot" aria-hidden="true" />
    {status}
  </span>
);

export const PriorityBadge = ({ priority }) => (
  <span className={PRIORITY_CLASS[priority] || 'badge'}>{priority}</span>
);
