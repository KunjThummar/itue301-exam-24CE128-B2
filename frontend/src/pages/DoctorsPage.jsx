import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

function getInitials(name) {
  return name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

export default function DoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [detailDoctorId, setDetailDoctorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const navigate = useNavigate();
  const { role } = useAuth();

  useEffect(() => {
    let isMounted = true;

    async function fetchDoctors() {
      setLoading(true);
      setError('');
      try {
        const res = await axios.get(`${API_URL}/doctors`);
        const list = res.data?.doctors || [];
        if (isMounted) {
          setDoctors(list);
          if (list.length > 0) {
            setDetailDoctorId(list[0]._id);
          }
        }
      } catch (err) {
        if (isMounted) {
          setError(err.response?.data?.message || 'Unable to load doctors.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchDoctors();
    return () => {
      isMounted = false;
    };
  }, []);

  const filteredDoctors = doctors.filter((doc) => {
    const matchesSearch =
      doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.specialization.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesAvail = !onlyAvailable || doc.isAvailable;
    return matchesSearch && matchesAvail;
  });

  const detailDoctor = doctors.find((d) => d._id === detailDoctorId);

  return (
    <div className="doctors-two-col">
      {/* Left/Main Column: Doctor List */}
      <section className="panel-card">
        <div className="doctor-list-header">
          <h2 className="panel-heading">Doctor List</h2>
          <div className="doctor-controls">
            <input
              type="text"
              className="search-input"
              placeholder="Search Doctor..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <button
              type="button"
              className={`filter-btn ${onlyAvailable ? 'active' : ''}`}
              onClick={() => setOnlyAvailable((prev) => !prev)}
            >
              {onlyAvailable ? 'Available Only' : 'All Doctors'}
            </button>
          </div>
        </div>

        {loading && <div className="alert alert-info">Loading doctors...</div>}
        {error && <div className="alert alert-error">{error}</div>}

        <div className="doctor-grid">
          {filteredDoctors.map((doc) => {
            const isViewed = doc._id === detailDoctorId;
            return (
              <div
                key={doc._id}
                className={`doctor-card ${isViewed ? 'selected' : ''}`}
              >
                <div className="doctor-card-top">
                  <div className="doctor-avatar">{getInitials(doc.name)}</div>
                  <div className="doctor-info">
                    <div className="doctor-name">{doc.name}</div>
                    <div className="doctor-spec">{doc.specialization}</div>
                    <div className="doctor-fee">₹{doc.consultationFee} / visit</div>
                  </div>
                </div>
                <div className="doctor-card-actions">
                  {role !== 'doctor' && (
                    <button
                      type="button"
                      className="btn-indigo-sm"
                      disabled={!doc.isAvailable}
                      onClick={() =>
                        navigate('/book', { state: { doctorId: doc._id } })
                      }
                    >
                      {!doc.isAvailable ? 'Unavailable' : 'Book Now'}
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() => setDetailDoctorId(doc._id)}
                  >
                    View Doctor
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Right Column: Detail Doctor */}
      <aside className="panel-card">
        <h2 className="panel-heading">Detail Doctor</h2>
        {detailDoctor ? (
          <div className="detail-doctor-body">
            <div className="detail-avatar">{getInitials(detailDoctor.name)}</div>
            <h3 className="detail-name">{detailDoctor.name}</h3>
            <div className="detail-spec">{detailDoctor.specialization}</div>

            <div className="detail-meta-box">
              <div className="detail-row">
                <span>Status</span>
                <span
                  className={`avail-badge ${
                    detailDoctor.isAvailable ? 'avail-yes' : 'avail-no'
                  }`}
                >
                  {detailDoctor.isAvailable ? 'Available' : 'Unavailable'}
                </span>
              </div>
              <div className="detail-row">
                <span>In-Person Fee</span>
                <strong>₹{detailDoctor.consultationFee}</strong>
              </div>
              <div className="detail-row">
                <span>Video Fee (80%)</span>
                <strong>₹{Math.round(detailDoctor.consultationFee * 0.8)}</strong>
              </div>
            </div>

            <div className="detail-section">
              <h4>Speciality</h4>
              <ul>
                <li>{detailDoctor.specialization} Consultation</li>
                <li>In-Person &amp; Video Follow-ups</li>
                <li>Morning Slots (09:00 – 12:30)</li>
              </ul>
            </div>
          </div>
        ) : (
          <p className="panel-placeholder">Select a doctor to view details.</p>
        )}
      </aside>
    </div>
  );
}
