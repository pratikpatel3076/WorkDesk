import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import HeaderComponent from "./components/HeaderComponent";
import FooterComponent from "./components/FooterComponent";
import RequestListComponent from "./components/RequestListComponent";
import CreateRequestComponent from "./components/CreateRequestComponent";
import ViewRequestComponent from "./components/ViewRequestComponent";
import UpdateRequestComponent from "./components/UpdateRequestComponent";
import LoginComponent from "./components/LoginComponent";
import RegisterComponent from "./components/RegisterComponent";
import ProtectedRoute from "./components/ProtectedRoute";
import PendingAccountsComponent from "./components/PendingAccountsComponent";

const HomePage = () => (
  <section className="home-dashboard">
    <div className="row align-items-center g-4">
      <div className="col-lg-7">
        <p className="text-uppercase fw-semibold text-teal mb-2">Smart Service Workflow</p>
        <h1 className="display-5 fw-bold mb-3">WorkDesk</h1>
        <p className="lead text-secondary mb-4">
          Manage service requests from intake to resolution with clean queues, technician assignment, and lifecycle tracking.
        </p>
        <div className="d-flex flex-wrap gap-3">
          <Link className="btn btn-primary btn-lg" to="/create-request">
            Create Request
          </Link>
          <Link className="btn btn-outline-primary btn-lg" to="/requests">
            View Requests
          </Link>
        </div>
      </div>
      <div className="col-lg-5">
        <div className="workflow-panel">
          <div className="workflow-step active">
            <span>1</span>
            <div>
              <strong>Pending</strong>
              <p>New issue logged</p>
            </div>
          </div>
          <div className="workflow-line" />
          <div className="workflow-step in-progress">
            <span>2</span>
            <div>
              <strong>In Progress</strong>
              <p>Technician assigned</p>
            </div>
          </div>
          <div className="workflow-line" />
          <div className="workflow-step resolved">
            <span>3</span>
            <div>
              <strong>Resolved</strong>
              <p>Request completed</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
);

const NotFoundPage = () => (
  <section className="text-center py-5">
    <h1 className="display-6 fw-bold">404</h1>
    <p className="text-secondary">The page you are looking for does not exist.</p>
    <Link className="btn btn-primary" to="/">
      Go Home
    </Link>
  </section>
);

function App() {
  return (
    <BrowserRouter>
      <div className="app-shell">
        <HeaderComponent />
        <main className="container py-4 flex-grow-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginComponent />} />
            <Route path="/register" element={<RegisterComponent />} />
            <Route
              path="/requests"
              element={
                <ProtectedRoute>
                  <RequestListComponent title="Requests" eyebrow="Service Queue" />
                </ProtectedRoute>
              }
            />
            <Route path="/create-request" element={<CreateRequestComponent />} />
            <Route path="/view-request/:id" element={<ViewRequestComponent />} />
            <Route
              path="/update-request/:id"
              element={
                <ProtectedRoute allowedRoles={["employee", "admin"]}>
                  <UpdateRequestComponent />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["admin"]}>
                  <PendingAccountsComponent />
                  <RequestListComponent title="All Requests" eyebrow="Admin Queue" />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
        <FooterComponent />
      </div>
    </BrowserRouter>
  );
}

export default App;
