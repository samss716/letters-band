import { Link, useLocation } from "react-router-dom";

function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className="navbar">
      <Link to="/" className="navbar-logo">
        Letters
      </Link>

      <nav className="navbar-links" aria-label="Primary navigation">
        <Link
          to="/"
          className={`navbar-link${
            pathname === "/" ? " navbar-link--active" : ""
          }`}
        >
          Home
        </Link>
        <Link
          to="/about"
          className={`navbar-link${
            pathname === "/about" ? " navbar-link--active" : ""
          }`}
        >
          About
        </Link>
        <Link
          to="/shows"
          className={`navbar-link${
            pathname === "/shows" ? " navbar-link--active" : ""
          }`}
        >
          Shows
        </Link>
        <Link
          to="/music"
          className={`navbar-link${
            pathname === "/music" ? " navbar-link--active" : ""
          }`}
        >
          Music
        </Link>
      </nav>

      <div className="navbar-socials" aria-label="Social links">
        <a
          href="https://open.spotify.com"
          target="_blank"
          rel="noreferrer"
          aria-label="Spotify"
          className="navbar-social-link"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M12 2C6.477 2 2 6.477 2 12s4.477 10 10 10 10-4.477 10-10S17.523 2 12 2zm4.586 14.424a.623.623 0 0 1-.857.207c-2.348-1.435-5.304-1.76-8.785-.964a.623.623 0 1 1-.277-1.215c3.809-.87 7.076-.496 9.712 1.115a.623.623 0 0 1 .207.857zm1.224-2.722a.779.779 0 0 1-1.071.257c-2.687-1.652-6.785-2.13-9.965-1.165a.78.78 0 0 1-.452-1.492c3.632-1.102 8.147-.568 11.233 1.329a.78.78 0 0 1 .255 1.071zm.105-2.835c-3.223-1.914-8.54-2.09-11.617-1.156a.935.935 0 1 1-.543-1.79c3.532-1.072 9.404-.865 13.115 1.338a.935.935 0 0 1-.955 1.608z" />
          </svg>
        </a>

        <a
          href="https://instagram.com"
          target="_blank"
          rel="noreferrer"
          aria-label="Instagram"
          className="navbar-social-link"
        >
          <svg
            viewBox="0 0 24 24"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
            <circle cx="12" cy="12" r="4.2" />
            <circle
              cx="17.5"
              cy="6.5"
              r="0.9"
              fill="currentColor"
              stroke="none"
            />
          </svg>
        </a>

        <a
          href="https://youtube.com"
          target="_blank"
          rel="noreferrer"
          aria-label="YouTube"
          className="navbar-social-link"
        >
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.94C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.47a2.75 2.75 0 0 0-1.94 1.94A28.8 28.8 0 0 0 2 12a28.8 28.8 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.94c1.71.47 7.64.47 7.64.47s5.93 0 7.64-.47a2.75 2.75 0 0 0 1.94-1.94A28.8 28.8 0 0 0 22 12a28.8 28.8 0 0 0-.42-4.81zM10 15.1V8.9L15.4 12 10 15.1z" />
          </svg>
        </a>
      </div>
    </header>
  );
}

export default Navbar;
