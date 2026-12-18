// Login aur Register dono pages ka common design (left: info, right: form)
export default function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <div className="auth-side">
        <div className="auth-brand">+ CalTrack</div>
        <h1>Medical Equipment Calibration Tracker</h1>
        <p>Track calibration, certificates and due dates for every biomedical device in your hospital.</p>
        <ul>
          <li>Automatic status from due dates</li>
          <li>Full calibration history for each device</li>
          <li>Daily email alerts for overdue devices</li>
        </ul>
      </div>

      <div className="auth-form-wrap">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
