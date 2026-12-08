import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

const STATUS_COLORS = {
  booked: { backgroundColor: '#dbeafe', color: '#1e40af' },
  'checked-in': { backgroundColor: '#ccfbf1', color: '#115e59' },
  'in-consultation': { backgroundColor: '#ffedd5', color: '#9a3412' },
  completed: { backgroundColor: '#dcfce7', color: '#166534' },
  cancelled: { backgroundColor: '#f1f5f9', color: '#475569' },
};

const NEXT_ACTION = {
  booked: { nextStatus: 'checked-in', label: 'Mark Checked-In' },
  'checked-in': { nextStatus: 'in-consultation', label: 'Start Consultation' },
  'in-consultation': { nextStatus: 'completed', label: 'Mark Completed' },
};

function formatDateDDMMYYYY(dateValue) {
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return String(dateValue);
  const day = String(d.getUTCDate()).padStart(2, '0');
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const year = d.getUTCFullYear();
  return `${day}/${month}/${year}`;
}

export default function DoctorPanel() {
  const { token, role, logout } = useAuth();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    if (role !== 'doctor') return;
    let isMounted = true;

    async function fetchAllAppointments() {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/appointments`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (isMounted) {
          setAppointments(res.data?.appointments || []);
        }
      } catch (err) {
        if (err.response?.status === 401) {
          logout();
          navigate('/');
          return;
        }
        if (isMounted) {
          setError(
            err.response?.data?.message || 'Unable to load clinic appointments.'
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchAllAppointments();
    return () => {
      isMounted = false;
    };
  }, [role, token, logout, navigate]);

  if (role !== 'doctor') {
    return <Navigate to="/my-appointments" replace />;
  }

  async function handleAdvanceStatus(id, nextStatus) {
    setActionError('');
    setUpdatingId(id);
    try {
      const res = await axios.patch(
        `${API_URL}/appointments/${id}/status`,
        { status: nextStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const updated = res.data?.appointment;
      if (updated) {
        setAppointments((prev) =>
          prev.map((a) => (a._id === updated._id ? updated : a))
        );
      }
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/');
        return;
      }
      setActionError(
        err.response?.data?.message || 'Failed to update appointment status.'
      );
    } finally {
      setUpdatingId('');
    }
  }

  const counts = {
    total: appointments.length,
    booked: appointments.filter((a) => a.status === 'booked').length,
    checkedIn: appointments.filter((a) => a.status === 'checked-in').length,
    inConsultation: appointments.filter((a) => a.status === 'in-consultation').length,
    completed: appointments.filter((a) => a.status === 'completed').length,
  };

  const filtered = appointments.filter(
    (a) => statusFilter === 'All' || a.status === statusFilter
  );

  return (
    <div className="doctor-dashboard">
      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">Total Visits</span>
          <strong className="stat-value">{counts.total}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Booked</span>
          <strong className="stat-value">{counts.booked}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Checked-In</span>
          <strong className="stat-value">{counts.checkedIn}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">In Consultation</span>
          <strong className="stat-value">{counts.inConsultation}</strong>
        </div>
        <div className="stat-card">
          <span className="stat-label">Completed</span>
          <strong className="stat-value">{counts.completed}</strong>
        </div>
      </div>

      <section className="panel-card">
        <div className="doctor-list-header">
          <h2 className="panel-heading">Doctor Panel — Patient Appointments</h2>
          <div className="filters-bar" style={{ marginBottom: 0 }}>
            <label>
              Filter Status
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All</option>
                <option value="booked">booked</option>
                <option value="checked-in">checked-in</option>
                <option value="in-consultation">in-consultation</option>
                <option value="completed">completed</option>
                <option value="cancelled">cancelled</option>
              </select>
            </label>
          </div>
        </div>

        {loading && <div className="alert alert-info">Loading appointments...</div>}
        {error && <div className="alert alert-error">{error}</div>}
        {actionError && <div className="alert alert-error">{actionError}</div>}

        {!loading && !error && filtered.length === 0 && (
          <div className="alert alert-info">No appointments found.</div>
        )}

        <div className="appointments-list">
          {filtered.map((appt) => {
            const badgeStyle =
              STATUS_COLORS[appt.status] || STATUS_COLORS.cancelled;
            const action = NEXT_ACTION[appt.status];

            return (
              <div key={appt._id} className="appointment-card">
                <div className="appointment-header">
                  <span className="appointment-no">{appt.appointmentNo}</span>
                  <div className="appointment-badges">
                    {appt.visitType === 'video' && (
                      <span className="video-tag">VIDEO</span>
                    )}
                    <span className="status-pill" style={badgeStyle}>
                      {appt.status}
                    </span>
                  </div>
                </div>

                <div className="appointment-details">
                  <div>
                    <strong>Patient:</strong> {appt.patientId?.name || 'Patient'}
                  </div>
                  <div>
                    <strong>Phone:</strong> {appt.patientId?.phone || '—'}
                  </div>
                  <div>
                    <strong>Doctor:</strong> {appt.doctorId?.name || 'Doctor'}
                  </div>
                  <div>
                    <strong>Date:</strong> {formatDateDDMMYYYY(appt.date)}
                  </div>
                  <div>
                    <strong>Time Slot:</strong> {appt.timeSlot}
                  </div>
                  <div>
                    <strong>Fee:</strong> ₹{appt.fee}
                  </div>
                </div>

                <div className="appointment-actions">
                  {action ? (
                    <button
                      type="button"
                      className="btn-indigo-sm"
                      style={{ flex: 'none', padding: '7px 14px' }}
                      disabled={updatingId === appt._id}
                      onClick={() =>
                        handleAdvanceStatus(appt._id, action.nextStatus)
                      }
                    >
                      {updatingId === appt._id ? 'Updating...' : action.label}
                    </button>
                  ) : (
                    <span className="status-finalized">No further actions</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
