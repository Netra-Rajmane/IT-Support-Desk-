const Loader = ({ label = 'Loading...', fullScreen = false }) => {
  if (fullScreen) {
    return (
      <div className="loader-fullscreen">
        <div className="spinner" aria-hidden="true" />
        <p className="loader-text">{label}</p>
      </div>
    );
  }

  return (
    <div className="loader-inline">
      <div className="spinner" aria-hidden="true" />
      <span className="loader-text">{label}</span>
    </div>
  );
};

export default Loader;
