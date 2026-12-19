import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteProblem, fetchProblems } from '../api/problemApi';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, PRIORITIES, STATUSES } from '../utils/constants';
import StatCard from '../components/StatCard';
import ProblemTable from '../components/ProblemTable';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import ConfirmModal from '../components/ConfirmModal';
import {
  CheckCircleIcon,
  ClockIcon,
  PlusCircleIcon,
  ProgressIcon,
  SearchIcon,
  TotalIcon,
} from '../components/Icons';

const INITIAL_STATS = { total: 0, pending: 0, inProgress: 0, completed: 0 };

const DashboardPage = () => {
  const { user, isSupport } = useAuth();

  const [problems, setProblems] = useState([]);
  const [stats, setStats] = useState(INITIAL_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    priority: '',
    status: '',
  });

  const [problemToDelete, setProblemToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Debounce search input before hitting the backend API
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) =>
        prev.search === searchInput ? prev : { ...prev, search: searchInput }
      );
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadProblems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchProblems(filters);
      setProblems(data.problems || []);
      setStats(data.stats || INITIAL_STATS);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load IT problems. Please check your connection.'
      );
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProblems();
  }, [loadProblems]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const clearFilters = () => {
    setSearchInput('');
    setFilters({ search: '', category: '', priority: '', status: '' });
  };

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.priority || filters.status
  );

  const handleConfirmDelete = async () => {
    if (!problemToDelete) return;
    setDeleting(true);
    setFeedback('');
    setError('');

    try {
      await deleteProblem(problemToDelete._id);
      setFeedback(`Problem ${problemToDelete.problemId} was deleted.`);
      setProblemToDelete(null);
      await loadProblems();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to delete the selected problem.'
      );
      setProblemToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isSupport ? 'IT Problems Dashboard' : 'My Support Dashboard'}
          </h1>
          <p className="page-subtitle">
            {isSupport
              ? 'Review, track, and resolve all reported IT problems across the organization.'
              : 'Submit everyday IT issues and track status updates and resolution notes.'}
          </p>
        </div>
        <Link to="/problems/new" className="btn btn-primary">
          <PlusCircleIcon size={18} />
          <span>Create Problem</span>
        </Link>
      </div>

      <section className="stats-grid" aria-label="Problem statistics">
        <StatCard
          label="Total Problems"
          value={stats.total}
          tone="blue"
          icon={<TotalIcon size={22} />}
        />
        <StatCard
          label="Pending Problems"
          value={stats.pending}
          tone="amber"
          icon={<ClockIcon size={22} />}
        />
        <StatCard
          label="In Progress Problems"
          value={stats.inProgress}
          tone="indigo"
          icon={<ProgressIcon size={22} />}
        />
        <StatCard
          label="Completed Problems"
          value={stats.completed}
          tone="green"
          icon={<CheckCircleIcon size={22} />}
        />
      </section>

      {feedback && (
        <div className="alert alert-success" role="status">
          <span>{feedback}</span>
          <button
            type="button"
            className="alert-dismiss"
            onClick={() => setFeedback('')}
            aria-label="Dismiss message"
          >
            &times;
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="btn btn-secondary btn-xs"
            onClick={loadProblems}
          >
            Retry
          </button>
        </div>
      )}

      <section className="card">
        <div className="toolbar">
          <div className="search-field">
            <SearchIcon size={16} />
            <input
              type="search"
              placeholder="Search by problem title..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Search by problem title"
            />
          </div>

          <div className="filter-group">
            <select
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              aria-label="Filter by status"
              className="filter-select"
            >
              <option value="">All Statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>

            <select
              name="category"
              value={filters.category}
              onChange={handleFilterChange}
              aria-label="Filter by category"
              className="filter-select"
            >
              <option value="">All Categories</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>

            <select
              name="priority"
              value={filters.priority}
              onChange={handleFilterChange}
              aria-label="Filter by priority"
              className="filter-select"
            >
              <option value="">All Priorities</option>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="card-meta-bar">
          <span className="meta-count">
            {loading
              ? 'Loading problems...'
              : `${problems.length} ${problems.length === 1 ? 'problem' : 'problems'} shown`}
          </span>
          <span className="meta-sort">Sorted by newest first</span>
        </div>

        {loading ? (
          <Loader label="Fetching IT problems..." />
        ) : problems.length === 0 ? (
          <EmptyState
            title={
              hasActiveFilters
                ? 'No matching problems found'
                : 'No IT problems reported yet'
            }
            description={
              hasActiveFilters
                ? 'Try clearing your search or adjusting the category, priority, or status filters.'
                : isSupport
                ? 'Problems submitted by employees will appear here.'
                : 'Experiencing a computer, Wi-Fi, printer, or software issue? Report it to IT support.'
            }
            action={
              hasActiveFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              ) : (
                <Link to="/problems/new" className="btn btn-primary">
                  Create Problem
                </Link>
              )
            }
          />
        ) : (
          <ProblemTable
            problems={problems}
            currentUser={user}
            isSupport={isSupport}
            onDeleteRequest={(problem) => setProblemToDelete(problem)}
          />
        )}
      </section>

      <ConfirmModal
        open={Boolean(problemToDelete)}
        title="Delete IT Problem"
        message={
          problemToDelete
            ? `Are you sure you want to permanently delete ${problemToDelete.problemId} ("${problemToDelete.title}")? This action cannot be undone.`
            : ''
        }
        confirmText="Delete Problem"
        danger
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setProblemToDelete(null)}
      />
    </div>
  );
};

export default DashboardPage;
