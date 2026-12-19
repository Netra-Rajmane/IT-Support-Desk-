import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="not-found-page">
    <div className="card card-padded not-found-card">
      <span className="not-found-code">404</span>
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist or has been moved.</p>
      <Link to="/" className="btn btn-primary">
        Go to Dashboard
      </Link>
    </div>
  </div>
);

export default NotFoundPage;
