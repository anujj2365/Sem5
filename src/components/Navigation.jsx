const Navigation = ({ currentPage, onPageChange }) => {
  return (
    <nav className="main-navigation">
      <div className="nav-container">
        <button
          className={`nav-button ${currentPage === 'home' ? 'active' : ''}`}
          onClick={() => onPageChange('home')}
        >
          Home
        </button>
        <button
          className={`nav-button ${currentPage === 'pdf-converter' ? 'active' : ''}`}
          onClick={() => onPageChange('pdf-converter')}
        >
          PDF/DOCX Converter
        </button>
      </div>
    </nav>
  );
};

export default Navigation;
