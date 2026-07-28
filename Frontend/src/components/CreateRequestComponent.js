import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthService from "../services/AuthService";
import RequestService from "../services/RequestService";

const initialFormState = {
  requestTitle: "",
  description: "",
  category: "",
  priority: "Medium",
};

const CreateRequestComponent = () => {
  const navigate = useNavigate();
  const isLoggedIn = Boolean(AuthService.getToken());
  const [formData, setFormData] = useState(initialFormState);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState(false);

  const validateForm = () => {
    const nextErrors = {};

    if (formData.requestTitle.trim().length < 3) {
      nextErrors.requestTitle = "Request title must be at least 3 characters.";
    }

    if (formData.description.trim().length < 10) {
      nextErrors.description = "Description must be at least 10 characters.";
    }

    if (!formData.category.trim()) {
      nextErrors.category = "Category is required.";
    }

    if (!["Low", "Medium", "High"].includes(formData.priority)) {
      nextErrors.priority = "Choose a valid priority.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError("");

    if (!validateForm()) {
      return;
    }

    try {
      setSaving(true);
      const response = await RequestService.createRequest({
        requestTitle: formData.requestTitle.trim(),
        description: formData.description.trim(),
        category: formData.category.trim(),
        priority: formData.priority,
      });
      navigate(`/view-request/${response.data._id}`, {
        state: { success: "Service request created successfully." },
      });
    } catch (error) {
      setApiError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="content-card mx-auto">
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <div className="d-flex justify-content-between align-items-start gap-3 mb-4">
            <div>
              <p className="text-uppercase text-teal fw-semibold small mb-1">New Service Request</p>
              <h1 className="h3 mb-0">Create Request</h1>
            </div>
          </div>

          {apiError && <div className="alert alert-danger">{apiError}</div>}

          <form noValidate onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label" htmlFor="requestTitle">
                Request Title
              </label>
              <input
                className={`form-control ${errors.requestTitle ? "is-invalid" : ""}`}
                id="requestTitle"
                name="requestTitle"
                type="text"
                value={formData.requestTitle}
                onChange={handleChange}
                placeholder="Network issue"
              />
              {errors.requestTitle && <div className="invalid-feedback">{errors.requestTitle}</div>}
            </div>

            <div className="mb-3">
              <label className="form-label" htmlFor="description">
                Description
              </label>
              <textarea
                className={`form-control ${errors.description ? "is-invalid" : ""}`}
                id="description"
                name="description"
                rows="5"
                value={formData.description}
                onChange={handleChange}
                placeholder="Internet not working in Lab 2"
              />
              {errors.description && <div className="invalid-feedback">{errors.description}</div>}
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="category">
                  Category
                </label>
                <input
                  className={`form-control ${errors.category ? "is-invalid" : ""}`}
                  id="category"
                  name="category"
                  type="text"
                  value={formData.category}
                  onChange={handleChange}
                  placeholder="IT Support"
                />
                {errors.category && <div className="invalid-feedback">{errors.category}</div>}
              </div>

              <div className="col-md-6">
                <label className="form-label" htmlFor="priority">
                  Priority
                </label>
                <select
                  className={`form-select ${errors.priority ? "is-invalid" : ""}`}
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
                {errors.priority && <div className="invalid-feedback">{errors.priority}</div>}
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-4">
              <button className="btn btn-outline-secondary" type="button" onClick={() => navigate(isLoggedIn ? "/requests" : "/")}>
                Cancel
              </button>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    Saving
                  </>
                ) : (
                  "Save Request"
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};

export default CreateRequestComponent;
