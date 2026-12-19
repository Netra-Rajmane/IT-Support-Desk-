const StatCard = ({ label, value, tone = 'blue', icon }) => (
  <div className={`stat-card stat-card-${tone}`}>
    <div className="stat-card-content">
      <span className="stat-label">{label}</span>
      <span className="stat-value">{value}</span>
    </div>
    <div className={`stat-icon stat-icon-${tone}`} aria-hidden="true">
      {icon}
    </div>
  </div>
);

export default StatCard;
