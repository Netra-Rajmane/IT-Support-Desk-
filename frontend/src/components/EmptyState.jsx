import { InboxIcon } from './Icons';

const EmptyState = ({ title, description, action }) => (
  <div className="empty-state">
    <div className="empty-state-icon">
      <InboxIcon size={38} />
    </div>
    <h3>{title}</h3>
    <p>{description}</p>
    {action && <div className="empty-state-action">{action}</div>}
  </div>
);

export default EmptyState;
