import React, { useState } from 'react';
import './VoterRegistration.css';

const VoterRegistration = ({ onRegister, onCompleteRegistration, registrationStatus, loading }) => {
  const [formData, setFormData] = useState({
    name: '',
    cnic: ''
  });
  const [errors, setErrors] = useState({ name: '', cnic: '' });
  const [touched, setTouched] = useState({ name: false, cnic: false });

  const formatCNIC = (value) => {
    const digits = value.replace(/\D/g, '');
    const limited = digits.substring(0, 13);

    let formatted = limited;
    if (limited.length > 5) {
      formatted = limited.substring(0, 5) + '-' + limited.substring(5);
    }
    if (limited.length > 12) {
      formatted = limited.substring(0, 5) + '-' + limited.substring(5, 12) + '-' + limited.substring(12);
    }

    return formatted;
  };

  const validateName = (name) => {
    if (!name.trim()) return 'Name is required';
    if (name.trim().length < 3) return 'Name must be at least 3 characters';
    if (name.trim().length > 50) return 'Name must be less than 50 characters';
    if (!/^[a-zA-Z\s]+$/.test(name)) return 'Name can only contain letters and spaces';
    return '';
  };

  const validateCNIC = (cnic) => {
    const digitsOnly = cnic.replace(/-/g, '');
    if (!digitsOnly) return 'CNIC is required';
    if (digitsOnly.length < 13) return 'CNIC must be exactly 13 digits';
    if (!/^\d+$/.test(digitsOnly)) return 'CNIC must contain only numbers';
    return '';
  };

  const handleNameChange = (e) => {
    const value = e.target.value;
    setFormData(prev => ({ ...prev, name: value }));

    if (touched.name) {
      const error = validateName(value);
      setErrors(prev => ({ ...prev, name: error }));
    }
  };

  const handleCNICChange = (e) => {
    const formatted = formatCNIC(e.target.value);
    setFormData(prev => ({ ...prev, cnic: formatted }));

    if (touched.cnic) {
      const error = validateCNIC(formatted);
      setErrors(prev => ({ ...prev, cnic: error }));
    }
  };

  const handleBlur = (field) => {
    setTouched(prev => ({ ...prev, [field]: true }));

    if (field === 'name') {
      const error = validateName(formData.name);
      setErrors(prev => ({ ...prev, name: error }));
    } else if (field === 'cnic') {
      const error = validateCNIC(formData.cnic);
      setErrors(prev => ({ ...prev, cnic: error }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setTouched({ name: true, cnic: true });

    const nameError = validateName(formData.name);
    const cnicError = validateCNIC(formData.cnic);

    setErrors({ name: nameError, cnic: cnicError });

    if (nameError || cnicError) {
      return;
    }

    const cnicDigits = formData.cnic.replace(/-/g, '');
    onRegister(formData.name.trim(), cnicDigits);
  };

  const isFormValid = () => {
    const digitsOnly = formData.cnic.replace(/-/g, '');
    return formData.name.trim().length >= 3 &&
      digitsOnly.length === 13 &&
      !errors.name &&
      !errors.cnic &&
      !loading;
  };

  // Show different UI based on registration status
  if (registrationStatus && registrationStatus.hasRequest) {
    if (registrationStatus.status === 'pending') {
      return (
        <div className="voter-registration">
          <div className="registration-card">
            <div className="registration-header">
              <div className="registration-icon">⏳</div>
              <h2>Registration Pending</h2>
              <p className="registration-subtitle">Waiting for Admin Approval</p>
            </div>

            <div className="status-message pending">
              <div className="status-icon">🕐</div>
              <h3>Your registration request is pending</h3>
              <p>An administrator will review your request soon.</p>
              <p className="status-date">
                Submitted: {new Date(registrationStatus.requestedAt).toLocaleString()}
              </p>
            </div>

            <div className="registration-notes">
              <h4>What happens next?</h4>
              <ul>
                <li>
                  <span className="note-icon">👨‍💼</span>
                  Admin will review your registration request
                </li>
                <li>
                  <span className="note-icon">✅</span>
                  Once approved, you can complete blockchain registration
                </li>
                <li>
                  <span className="note-icon">🗳️</span>
                  After blockchain registration, you can login and vote
                </li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    if (registrationStatus.status === 'approved') {
      return (
        <div className="voter-registration">
          <div className="registration-card">
            <div className="registration-header">
              <div className="registration-icon">✅</div>
              <h2>Registration Approved</h2>
              <p className="registration-subtitle">Complete Blockchain Registration</p>
            </div>

            <div className="status-message approved">
              <div className="status-icon">🎉</div>
              <h3>Your registration has been approved!</h3>
              <p>Click the button below to complete your registration on the blockchain.</p>
            </div>

            <button
              className="register-button"
              onClick={onCompleteRegistration}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner-small"></span>
                  <span>Registering on Blockchain...</span>
                </>
              ) : (
                <>
                  <span className="button-icon">🔗</span>
                  <span>Complete Blockchain Registration</span>
                </>
              )}
            </button>

            <div className="registration-notes">
              <h4>Important:</h4>
              <ul>
                <li>
                  <span className="note-icon">💰</span>
                  This will require a blockchain transaction (gas fee)
                </li>
                <li>
                  <span className="note-icon">🔒</span>
                  Your data will be permanently stored on blockchain
                </li>
                <li>
                  <span className="note-icon">✓</span>
                  After registration, you can login and vote
                </li>
              </ul>
            </div>
          </div>
        </div>
      );
    }

    if (registrationStatus.status === 'rejected') {
      return (
        <div className="voter-registration">
          <div className="registration-card">
            <div className="registration-header">
              <div className="registration-icon">❌</div>
              <h2>Registration Rejected</h2>
              <p className="registration-subtitle">Your request was not approved</p>
            </div>

            <div className="status-message rejected">
              <div className="status-icon">⚠️</div>
              <h3>Your registration request was rejected</h3>
              <p>Please contact the administrator for more information.</p>
            </div>

            <div className="registration-notes">
              <h4>Next Steps:</h4>
              <ul>
                <li>
                  <span className="note-icon">📞</span>
                  Contact the election administrator
                </li>
                <li>
                  <span className="note-icon">🔄</span>
                  You may submit a new request after resolving issues
                </li>
              </ul>
            </div>
          </div>
        </div>
      );
    }
  }

  // Default: Show registration form
  return (
    <div className="voter-registration">
      <div className="registration-card">
        <div className="registration-header">
          <div className="registration-icon">🆔</div>
          <h2>Voter Registration</h2>
          <p className="registration-subtitle">Submit Request to Participate in Pakistan Elections</p>
        </div>

        <div className="registration-info">
          <div className="info-item">
            <span className="info-icon">🇵🇰</span>
            <span className="info-text">Pakistani Citizens Only</span>
          </div>
          <div className="info-item">
            <span className="info-icon">👨‍💼</span>
            <span className="info-text">Admin Approval Required</span>
          </div>
          <div className="info-item">
            <span className="info-icon">✓</span>
            <span className="info-text">One CNIC, One Vote</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="registration-form">
          <div className="form-group">
            <label htmlFor="voterName">
              Full Name <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">👤</span>
              <input
                id="voterName"
                type="text"
                value={formData.name}
                onChange={handleNameChange}
                onBlur={() => handleBlur('name')}
                placeholder="Enter your full name"
                disabled={loading}
                maxLength={50}
                className={touched.name && errors.name ? 'error' : ''}
              />
            </div>
            {touched.name && errors.name && (
              <span className="error-message">
                <span className="error-icon">⚠️</span>
                {errors.name}
              </span>
            )}
            <span className="input-hint">Full name as per CNIC</span>
          </div>

          <div className="form-group">
            <label htmlFor="voterCNIC">
              CNIC Number <span className="required">*</span>
            </label>
            <div className="input-wrapper">
              <span className="input-icon">🆔</span>
              <input
                id="voterCNIC"
                type="text"
                value={formData.cnic}
                onChange={handleCNICChange}
                onBlur={() => handleBlur('cnic')}
                placeholder="XXXXX-XXXXXXX-X"
                disabled={loading}
                maxLength={15}
                className={touched.cnic && errors.cnic ? 'error' : ''}
              />
            </div>
            {touched.cnic && errors.cnic && (
              <span className="error-message">
                <span className="error-icon">⚠️</span>
                {errors.cnic}
              </span>
            )}
            <span className="input-hint">13-digit CNIC (Auto-formatted)</span>
          </div>

          <button
            type="submit"
            className={`register-button ${!isFormValid() ? 'disabled' : ''}`}
            disabled={!isFormValid()}
          >
            {loading ? (
              <>
                <span className="spinner-small"></span>
                <span>Submitting Request...</span>
              </>
            ) : (
              <>
                <span className="button-icon">📝</span>
                <span>Submit Registration Request</span>
              </>
            )}
          </button>
        </form>

        <div className="registration-notes">
          <h4>Registration Process:</h4>
          <ul>
            <li>
              <span className="note-icon">1️⃣</span>
              Submit your registration request
            </li>
            <li>
              <span className="note-icon">2️⃣</span>
              Wait for admin approval
            </li>
            <li>
              <span className="note-icon">3️⃣</span>
              Complete blockchain registration
            </li>
            <li>
              <span className="note-icon">4️⃣</span>
              Login and cast your vote
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default VoterRegistration;