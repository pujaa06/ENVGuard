import { Link } from 'react-router-dom';

export default function Header({ user, onLogout }) {
  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true">
          <rect x="1" y="1" width="20" height="20" rx="4" fill="#0B5D66" />
          <path d="M6 11.5l3.2 3.2L16 7.8" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        EnvGuard
      </Link>
      {user && (
        <div className="topbar-right">
          <span className="muted">{user.email}</span>
          <button className="btn btn-quiet" onClick={onLogout}>Log out</button>
        </div>
      )}
    </header>
  );
}
