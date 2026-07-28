import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import AuthService from "../services/AuthService";

const HeaderComponent = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(AuthService.getCurrentUser());

  useEffect(() => {
    const syncUser = () => {
      setUser(AuthService.getCurrentUser());
    };

    window.addEventListener("workdesk-auth-changed", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("workdesk-auth-changed", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  const handleLogout = () => {
    AuthService.logout();
    navigate("/login");
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
      <div className="container">
        <NavLink className="navbar-brand fw-bold" to="/">
          WorkDesk
        </NavLink>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#WorkDeskNavbar"
          aria-controls="WorkDeskNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>
        <div className="collapse navbar-collapse" id="WorkDeskNavbar">
          <ul className="navbar-nav ms-auto mb-2 mb-lg-0 align-items-lg-center">
            <li className="nav-item">
              <NavLink className="nav-link" to="/">
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink className="nav-link" to="/create-request">
                Create Request
              </NavLink>
            </li>

            {user ? (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/requests">
                    Requests
                  </NavLink>
                </li>
                {user.role === "admin" && (
                  <li className="nav-item">
                    <NavLink className="nav-link" to="/admin">
                      Admin
                    </NavLink>
                  </li>
                )}
                <li className="nav-item text-white small px-lg-3">
                  <span className="fw-semibold">{user.name}</span>
                  <span className="badge text-bg-light text-capitalize ms-2">{user.role}</span>
                </li>
                <li className="nav-item">
                  <button className="btn btn-sm btn-light" type="button" onClick={handleLogout}>
                    Logout
                  </button>
                </li>
              </>
            ) : (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/login">
                    Login
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/register">
                    Register
                  </NavLink>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default HeaderComponent;
