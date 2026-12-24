import { useEffect, useState } from "react";
import AuthService from "../services/AuthService";

const PendingAccountsComponent = () => {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    AuthService.getPendingUsers().then(setUsers).catch((apiError) => setError(apiError.message));
  }, []);

  const handleApprove = async (id) => {
    try {
      setError("");
      await AuthService.approveUser(id);
      setUsers((current) => current.filter((user) => user.id !== id));
    } catch (apiError) {
      setError(apiError.message);
    }
  };

  if (!users.length && !error) {
    return null;
  }

  return (
    <section className="card border-0 shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5">Accounts waiting for approval</h2>
        {error && <div className="alert alert-danger">{error}</div>}
        {users.map((user) => (
          <div key={user.id} className="d-flex justify-content-between align-items-center gap-3 border-top py-2">
            <span>
              {user.name} <span className="text-secondary">{user.email}</span>
            </span>
            <button className="btn btn-sm btn-primary" type="button" onClick={() => handleApprove(user.id)}>
              Approve
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};

export default PendingAccountsComponent;
