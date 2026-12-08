import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { user, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleLogout() {
    logout();
    navigate('/');
  }

  if (!token) {
    return (
      <header className="topbar topbar-public">
        <div className="topbar-title">
          <span className="brand-dot">M</span> MediSlot Clinic
        </div>
        <Link to="/" className="topbar-link">
          Login
        </Link>
      </header>
    );
  }

  const pageTitle =
    location.pathname === '/book'
      ? 'Appointment'
      : location.pathname === '/doctors'
        ? 'Doctors'
        : location.pathname === '/my-appointments'
          ? 'My Appointments'
          : location.pathname === '/doctor'
            ? 'Doctor Panel'
            : 'MediSlot';

  return (
    <>
      <aside className="sidebar">
        <div className="sidebar-brand" title="MediSlot">
          M
        </div>
        <div className="sidebar-label">Menu</div>
        <nav className="sidebar-nav">
          {role === 'doctor' ? (
            <>
              <Link
                to="/doctors"
                className={`sidebar-link ${location.pathname === '/doctors' ? 'active' : ''}`}
                title="View Doctors"
              >
                <span className="sidebar-icon">⊕</span>
                <span>Doctors</span>
              </Link>
              <Link
                to="/doctor"
                className={`sidebar-link ${location.pathname === '/doctor' ? 'active' : ''}`}
                title="My Doctor Appointments"
              >
                <span className="sidebar-icon">★</span>
                <span>Doctor</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/book"
                className={`sidebar-link ${location.pathname === '/book' ? 'active' : ''}`}
                title="Book Appointment"
              >
                <span className="sidebar-icon">+</span>
                <span>Book</span>
              </Link>
              <Link
                to="/doctors"
                className={`sidebar-link ${location.pathname === '/doctors' ? 'active' : ''}`}
                title="View Doctors"
              >
                <span className="sidebar-icon">⊕</span>
                <span>Doctors</span>
              </Link>
              <Link
                to="/my-appointments"
                className={`sidebar-link ${
                  location.pathname === '/my-appointments' ? 'active' : ''
                }`}
                title="My Appointments"
              >
                <span className="sidebar-icon">≡</span>
                <span>Visits</span>
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className="sidebar-logout"
          onClick={handleLogout}
          title="Logout"
        >
          Exit
        </button>
      </aside>

      <header className="topbar">
        <h1 className="topbar-heading">{pageTitle}</h1>
        <div className="topbar-user">
          <div className="user-avatar">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div className="user-meta">
            <span className="user-name">{user?.name}</span>
            <span className="user-role">{role}</span>
          </div>
        </div>
      </header>
    </>
  );
}
