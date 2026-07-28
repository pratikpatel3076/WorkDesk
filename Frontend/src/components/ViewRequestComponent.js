import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import AuthService from "../services/AuthService";
import RequestService from "../services/RequestService";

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

const trackingStatuses = ["Pending", "In Progress", "Resolved"];

const getUserDisplayName = (user, fallback = "Unassigned") => {
  if (!user) {
    return fallback;
  }

  if (typeof user === "string") {
    return user;
  }

  return user.name || user.email || user._id || fallback;
};

const ViewRequestComponent = () => {
  const { id } = useParams();
  const location = useLocation();
  const currentUser = AuthService.getCurrentUser();
  const isAdmin = currentUser?.role === "admin";
  const isLoggedIn = Boolean(AuthService.getToken());
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [refreshError, setRefreshError] = useState("");
  const [success, setSuccess] = useState(location.state?.success || "");
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchRequest = async (silent = false) => {
      try {
        if (silent) {
          setRefreshing(true);
          setRefreshError("");
        } else {
          setLoading(true);
          setError("");
        }

        const response = await RequestService.getRequestById(id);

        if (isMounted) {
          setRequest(response.data);
          setLastUpdated(new Date());
          setRefreshError("");
        }
      } catch (apiError) {
        if (isMounted) {
          if (silent) {
            setRefreshError(apiError.message);
          } else {
            setError(apiError.message);
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    fetchRequest();
    const intervalId = window.setInterval(() => fetchRequest(true), 5000);

    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, [id]);

  const currentStatusIndex = Math.max(0, trackingStatuses.indexOf(request?.status));

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className="alert alert-danger">{error}</div>;
  }

  if (!request) {
    return <div className="alert alert-warning">Service request not found.</div>;
  }

  const createdDate = new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(request.createdAt));

  const refreshedTime = lastUpdated
    ? new Intl.DateTimeFormat("en-IN", {
        timeStyle: "medium",
      }).format(lastUpdated)
    : "";

  return (
    <section className="content-card mx-auto">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          {success && (
            <div className="alert alert-success d-flex justify-content-between align-items-center gap-3">
              <span>{success}</span>
              <button className="btn-close" type="button" aria-label="Close" onClick={() => setSuccess("")} />
            </div>
          )}

          {refreshError && <div className="alert alert-warning">{refreshError}</div>}

          <div className="d-flex flex-column flex-md-row justify-content-between gap-3 mb-4">
            <div>
              <p className="text-uppercase text-teal fw-semibold small mb-1">Live Tracking</p>
              <h1 className="h3 mb-2">{request.requestTitle}</h1>
              <div className="d-flex flex-wrap gap-2">
                <span className={`badge ${priorityBadgeClass[request.priority] || "text-bg-secondary"}`}>{request.priority}</span>
                <span className={`badge ${statusBadgeClass[request.status] || "text-bg-secondary"}`}>{request.status}</span>
                {refreshing && <span className="badge text-bg-light text-secondary">Refreshing</span>}
              </div>
            </div>
            <Link className="btn btn-outline-secondary align-self-start" to={isLoggedIn ? "/requests" : "/"}>
              {isLoggedIn ? "Back to List" : "Back Home"}
            </Link>
          </div>

          <div className="tracking-panel mb-4">
            {trackingStatuses.map((status, index) => (
              <div
                className={`tracking-step ${index <= currentStatusIndex ? "complete" : ""} ${
                  request.status === status ? "current" : ""
                }`}
                key={status}
              >
                <span>{index + 1}</span>
                <strong>{status}</strong>
              </div>
            ))}
          </div>

          <div className="detail-grid">
            <div>
              <span className="detail-label">Category</span>
              <strong>{request.category}</strong>
            </div>
            <div>
              <span className="detail-label">Assigned Technician</span>
              <strong>{getUserDisplayName(request.assignedTo)}</strong>
            </div>
            <div>
              <span className="detail-label">Raised By</span>
              <strong>{getUserDisplayName(request.raisedBy, "Unknown")}</strong>
            </div>
            <div>
              <span className="detail-label">Created Date</span>
              <strong>{createdDate}</strong>
            </div>
            <div>
              <span className="detail-label">Tracking ID</span>
              <strong>{request._id}</strong>
            </div>
            <div>
              <span className="detail-label">Last Checked</span>
              <strong>{refreshedTime || "Just now"}</strong>
            </div>
          </div>

          <hr className="my-4" />

          <h2 className="h5">Description</h2>
          <p className="text-secondary mb-4">{request.description}</p>

          {isLoggedIn && (
            <div className="d-flex justify-content-end">
              <Link className="btn btn-primary" to={`/update-request/${request._id}`}>
                Update Request
              </Link>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ViewRequestComponent;
