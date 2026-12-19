import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, getRoleLabel } from '../utils/constants';
import { LogoutIcon } from '../components/Icons';

const ProfilePage = () => {
  const { user, isSupport, logout } = useAuth();
  const navigate = useNavigate();

  const initials = (user?.name || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="page-container page-narrow">
      <div className="page-header">
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">
            View your account details, assigned role, and session settings.
          </p>
        </div>
      </div>

      <div className="card card-padded">
        <div className="profile-header">
          <div className="avatar avatar-lg avatar-blue">{initials}</div>
          <div className="profile-identity">
            <h2>{user?.name}</h2>
            <p>{user?.email}</p>
            <span
              className={`role-pill ${
                isSupport ? 'role-pill-support' : 'role-pill-employee'
              }`}
            >
              {getRoleLabel(user?.role)}
            </span>
          </div>
        </div>

        <dl className="profile-details-grid">
          <div className="profile-detail-box">
            <dt>Full Name</dt>
            <dd>{user?.name}</dd>
          </div>
          <div className="profile-detail-box">
            <dt>Email Address</dt>
            <dd>{user?.email}</dd>
          </div>
          <div className="profile-detail-box">
            <dt>Role</dt>
            <dd>{getRoleLabel(user?.role)}</dd>
          </div>
          <div className="profile-detail-box">
            <dt>Account Created</dt>
            <dd>{formatDateTime(user?.createdAt)}</dd>
          </div>
        </dl>

        <div className="profile-permissions">
          <h3>Role Permissions</h3>
          {isSupport ? (
            <ul>
              <li>View all IT problems reported across the organization</li>
              <li>Assign and update problem priority (Low, Medium, High, Critical)</li>
              <li>Update problem statuses (Pending, In Progress, Completed)</li>
              <li>Add or update resolution notes and mark problems completed</li>
              <li>Edit or delete any problem record</li>
            </ul>
          ) : (
            <ul>
              <li>Submit new IT problem reports</li>
              <li>View only your own reported problems and their statuses</li>
              <li>Read resolution notes added by IT support staff</li>
              <li>Edit or delete your own problems while status is Pending</li>
            </ul>
          )}
        </div>

        <div className="form-actions">
          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            <LogoutIcon size={16} />
            <span>Log out of IT Support Desk</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
