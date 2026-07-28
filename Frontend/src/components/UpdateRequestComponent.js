import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import AuthService from "../services/AuthService";
import RequestService from "../services/RequestService";

const statuses = ["Pending", "In Progress", "Resolved"];

const getUserId = (user) => {
  if (!user) {
    return "";
  }

  if (typeof user === "string") {
    return user;
  }

  return user._id || "";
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

const UpdateRequestComponent = () => {
  const { id } = useParams();
  const currentUser = AuthService.getCurrentUser();
  const isAdmin = currentUser?.role === "admin";
  const [request, setRequest] = useState(null);
  const [formData, setFormData] = useState({
    status: "Pending",
    assignedTo: "",
    forceStatus: false,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchRequest = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await RequestService.getRequestById(id);
        setRequest(response.data);
        setFormData({
          status: response.data.status,
          assignedTo: getUserId(response.data.assignedTo),
          forceStatus: false,
        });
      } catch (apiError) {
        setError(apiError.message);
      } finally {
        setLoading(false);
      }
    };

    fetchRequest();
  }, [id]);

  const allowedStatuses = useMemo(() => {
    if (isAdmin && formData.forceStatus) {
      return statuses;
    }

    if (!request) {
      return statuses;
    }

    const currentIndex = statuses.indexOf(request.status);
    return statuses.filter((status, index) => index === currentIndex || index === currentIndex + 1);
  }, [formData.forceStatus, isAdmin, request]);

  const handleChange = (event) => {
    const { checked, name, type, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const requestData = {
        status: formData.status,
      };

      if (isAdmin) {
        requestData.assignedTo = formData.assignedTo.trim() || null;
        requestData.forceStatus = formData.forceStatus;
      }

      const response = await RequestService.updateRequest(id, requestData);

      setRequest(response.data);
      setFormData({
        status: response.data.status,
        assignedTo: getUserId(response.data.assignedTo),
        forceStatus: false,
      });
      setSuccess("Service request updated successfully.");
    } catch (apiError) {
      setError(apiError.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error && !request) {
    return <div className="alert alert-danger">{error}</div>;
  }

  return (
    <section className="content-card mx-auto">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
            <div>
              <p className="text-uppercase text-teal fw-semibold small mb-1">{isAdmin ? "Admin Update" : "Request Progress"}</p>
              <h1 className="h3 mb-0">Update Request</h1>
            </div>
            <Link className="btn btn-outline-secondary" to={isAdmin ? "/admin" : "/requests"}>
              Back
            </Link>
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <div className="request-summary mb-4">
            <span className="detail-label">Request</span>
            <strong>{request?.requestTitle}</strong>
            <p className="text-secondary mb-0">{request?.description}</p>
            <p className="text-secondary mb-0 mt-2">
              Assigned to: <strong>{getUserDisplayName(request?.assignedTo)}</strong>
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="status">
                Status
              </label>
              <select className="form-select" id="status" name="status" value={formData.status} onChange={handleChange}>
                {allowedStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {isAdmin && (
              <>
                <div className="mb-4">
                  <label className="form-label" htmlFor="assignedTo">
                    Assigned User ID
                  </label>
                  <input
                    className="form-control"
                    id="assignedTo"
                    name="assignedTo"
                    type="text"
                    value={formData.assignedTo}
                    onChange={handleChange}
                    placeholder="Paste a user ObjectId or leave blank"
                  />
                </div>

                <div className="form-check mb-4">
                  <input
                    className="form-check-input"
                    id="forceStatus"
                    name="forceStatus"
                    type="checkbox"
                    checked={formData.forceStatus}
                    onChange={handleChange}
                  />
                  <label className="form-check-label" htmlFor="forceStatus">
                    Force status change
                  </label>
                </div>
              </>
            )}

            <div className="d-flex justify-content-end gap-2">
              <Link className="btn btn-outline-secondary" to={`/view-request/${id}`}>
                View
              </Link>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Saving
                  </>
                ) : (
                  "Save Changes"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default UpdateRequestComponent;
