const FooterComponent = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-top bg-white py-3 mt-auto">
      <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2 small text-secondary">
        <span className="fw-semibold text-dark">WorkDesk - Smart Service Workflow Management System</span>
        <span>Team WorkDesk</span>
        <span>&copy; {year} WorkDesk. All rights reserved.</span>
      </div>
    </footer>
  );
};

export default FooterComponent;
