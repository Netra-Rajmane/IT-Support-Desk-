import { Link } from 'react-router-dom';
import { formatDate } from '../utils/constants';
import { PriorityBadge, StatusBadge } from './StatusBadge';
import { EyeIcon, TrashIcon } from './Icons';

const ProblemTable = ({ problems, currentUser, isSupport, onDeleteRequest }) => {
  const canDelete = (problem) => {
    if (isSupport) return true;
    const ownerId = problem.reportedBy?._id || problem.reportedBy;
    return ownerId === currentUser?._id && problem.status === 'Pending';
  };

  return (
    <div className="table-responsive">
      <table className="data-table">
        <thead>
          <tr>
            <th>Problem ID</th>
            <th>Title</th>
            <th>Category</th>
            <th>Priority</th>
            <th>Reported By</th>
            <th>Created Date</th>
            <th>Status</th>
            <th className="col-actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          {problems.map((problem) => (
            <tr key={problem._id}>
              <td>
                <Link to={`/problems/${problem._id}`} className="problem-id-link">
                  {problem.problemId}
                </Link>
              </td>
              <td className="col-title">
                <Link to={`/problems/${problem._id}`} className="problem-title-link">
                  {problem.title}
                </Link>
              </td>
              <td>
                <span className="category-chip">{problem.category}</span>
              </td>
              <td>
                <PriorityBadge priority={problem.priority} />
              </td>
              <td className="col-reporter">
                {problem.reportedBy?.name || 'Unknown'}
              </td>
              <td className="col-date">{formatDate(problem.createdAt)}</td>
              <td>
                <StatusBadge status={problem.status} />
              </td>
              <td className="col-actions">
                <div className="table-actions">
                  <Link
                    to={`/problems/${problem._id}`}
                    className="btn btn-secondary btn-xs"
                    title="View details"
                  >
                    <EyeIcon size={14} />
                    <span>View</span>
                  </Link>
                  {canDelete(problem) && (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-xs"
                      onClick={() => onDeleteRequest(problem)}
                      title="Delete problem"
                      aria-label={`Delete ${problem.problemId}`}
                    >
                      <TrashIcon size={14} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default ProblemTable;
