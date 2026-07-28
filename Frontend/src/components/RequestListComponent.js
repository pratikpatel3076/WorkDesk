import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthService from "../services/AuthService";
import RequestService from "../services/RequestService";

const pageSize = 5;

const statusBadgeClass = {
  Pending: "text-bg-warning",
  "In Progress": "text-bg-primary",
  Resolved: "text-bg-success",
};

const priorityBadgeClass = {
  Low: "text-bg-success",
  Medium: "text-bg-warning",
  High: "text-bg-danger",
};

const getUserDisplayName = (user, fallback = "Unassigned") => {
  if (!user) {
    return fallback;
  }

  if (typeof user === "string") {
    return user;
  }

  return user.name || user.email || user._id || fallback;
};

const RequestListComponent = ({ title = "All Requests", eyebrow = "Operations Queue" }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const currentUser = AuthService.getCurrentUser();
  const isStaff = Boolean(currentUser);
  const isAdmin = currentUser?.role === "admin";
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(location.state?.success || "");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await RequestService.getAllRequests();
      setRequests(response.data || []);
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    if (location.state?.success) {
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location.pathname, location.state, navigate]);

  const filteredRequests = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return requests.filter((request) => {
      const assignedToName = getUserDisplayName(request.assignedTo).toLowerCase();
      const raisedByName = getUserDisplayName(request.raisedBy, "").toLowerCase();
      const matchesSearch =
        !normalizedSearch ||
        request.requestTitle.toLowerCase().includes(normalizedSearch) ||
        request.category.toLowerCase().includes(normalizedSearch) ||
        assignedToName.includes(normalizedSearch) ||
        raisedByName.includes(normalizedSearch);

      const matchesStatus = !statusFilter || request.status === statusFilter;
      const matchesPriority = !priorityFilter || request.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [requests, searchTerm, statusFilter, priorityFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / pageSize));
  const pageStart = (currentPage - 1) * pageSize;
  const visibleRequests = filteredRequests.slice(pageStart, pageStart + pageSize);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, priorityFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const handleDelete = async (id) => {
    const confirmed = window.confirm("Delete this service request?");

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");
      await RequestService.deleteRequest(id);
      setRequests((current) => current.filter((request) => request._id !== id));
      setSuccess("Service request deleted successfully.");
    } catch (apiError) {
      setError(apiError.message);
    }
  };

  return (
    <section>
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
        <div>
          <p className="text-uppercase text-teal fw-semibold small mb-1">{eyebrow}</p>
          <h1 className="h3 mb-0">{title}</h1>
        </div>
        <Link className="btn btn-primary" to="/create-request">
          Create Request
        </Link>
      </div>

      {success && (
        <div className="toast-container position-fixed top-0 end-0 p-3">
          <div className="toast show border-0 shadow" role="alert" aria-live="assertive" aria-atomic="true">
            <div className="toast-header bg-success text-white">
              <strong className="me-auto">Success</strong>
              <button type="button" className="btn-close btn-close-white" onClick={() => setSuccess("")} aria-label="Close" />
            </div>
            <div className="toast-body">{success}</div>
          </div>
        </div>
      )}

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body">
          <div className="row g-3">
            <div className="col-lg-6">
              <label className="form-label" htmlFor="search">
                Search
              </label>
              <input
                className="form-control"
                id="search"
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Search title, category, or technician"
              />
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="statusFilter">
                Status
              </label>
              <select
                className="form-select"
                id="statusFilter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>
            <div className="col-md-6 col-lg-3">
              <label className="form-label" htmlFor="priorityFilter">
                Priority
              </label>
              <select
                className="form-select"
                id="priorityFilter"
                value={priorityFilter}
                onChange={(event) => setPriorityFilter(event.target.value)}
              >
                <option value="">All Priorities</option>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="card-body p-0">
          {loading ? (
            <div className="text-center py-5">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
            </div>
          ) : visibleRequests.length === 0 ? (
            <div className="empty-state text-center p-5">
              <h2 className="h5">No service requests found</h2>
              <p className="text-secondary mb-4">Create a request or adjust the current filters.</p>
              <Link className="btn btn-primary" to="/create-request">
                Create Request
              </Link>
            </div>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Request Title</th>
                      {isStaff && <th>Raised By</th>}
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Assigned To</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleRequests.map((request) => (
                      <tr key={request._id}>
                        <td className="fw-semibold">{request.requestTitle}</td>
                        {isStaff && <td>{getUserDisplayName(request.raisedBy, "Public User")}</td>}
                        <td>{request.category}</td>
                        <td>
                          <span className={`badge ${priorityBadgeClass[request.priority] || "text-bg-secondary"}`}>
                            {request.priority}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${statusBadgeClass[request.status] || "text-bg-secondary"}`}>
                            {request.status}
                          </span>
                        </td>
                        <td>{getUserDisplayName(request.assignedTo)}</td>
                        <td>
                          <div className="d-flex justify-content-end gap-2">
                            <Link className="btn btn-sm btn-outline-primary" to={`/view-request/${request._id}`}>
                              View
                            </Link>
                            {isStaff && (
                              <Link className="btn btn-sm btn-outline-secondary" to={`/update-request/${request._id}`}>
                                Edit
                              </Link>
                            )}
                            {isAdmin && (
                              <>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  type="button"
                                  onClick={() => handleDelete(request._id)}
                                >
                                  Delete
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 p-3 border-top">
                <span className="small text-secondary">
                  Showing {visibleRequests.length} of {filteredRequests.length} requests
                </span>
                <nav aria-label="Request pagination">
                  <ul className="pagination mb-0">
                    <li className={`page-item ${currentPage === 1 ? "disabled" : ""}`}>
                      <button className="page-link" type="button" onClick={() => setCurrentPage((page) => page - 1)}>
                        Previous
                      </button>
                    </li>
                    {Array.from({ length: totalPages }, (_, index) => (
                      <li key={index + 1} className={`page-item ${currentPage === index + 1 ? "active" : ""}`}>
                        <button className="page-link" type="button" onClick={() => setCurrentPage(index + 1)}>
                          {index + 1}
                        </button>
                      </li>
                    ))}
                    <li className={`page-item ${currentPage === totalPages ? "disabled" : ""}`}>
                      <button className="page-link" type="button" onClick={() => setCurrentPage((page) => page + 1)}>
                        Next
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default RequestListComponent;
