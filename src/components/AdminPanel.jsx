import React, { useState } from 'react';
import web3Service from '../services/web3Service';
import backendService from '../services/backendService';
import PendingVoters from './PendingVoters';
import './AdminPanel.css';

const AdminPanel = ({ account, votingActive, pendingVoters, onApproveVoter, onRejectVoter, onRefresh, showNotification, candidates = [] }) => {
  const [candidateName, setCandidateName] = useState('');
  const [candidateDescription, setCandidateDescription] = useState('');
  const [partyName, setPartyName] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleAddCandidate = async (e) => {
    e.preventDefault();

    if (!candidateName.trim() || !candidateDescription.trim()) {
      showNotification('Please fill all required fields', 'error');
      return;
    }

    try {
      setLoading(true);
      showNotification('Adding candidate...', 'info');

      let finalImageUrl = imageUrl;

      // Handle File Upload if selected
      if (selectedFile) {
        const formData = new FormData();
        formData.append('image', selectedFile);

        try {
          const uploadResponse = await fetch('http://localhost:5001/api/upload', {
            method: 'POST',
            body: formData
          });
          const uploadResult = await uploadResponse.json();

          if (uploadResult.success) {
            finalImageUrl = `http://localhost:5001${uploadResult.imageUrl}`;
          } else {
            throw new Error('Image upload failed: ' + uploadResult.error);
          }
        } catch (uploadError) {
          console.error('Upload error:', uploadError);
          showNotification('Failed to upload image, proceeding without it.', 'warning');
        }
      }

      // Append Party Name and Image URL to description
      let finalDescription = candidateDescription.trim();

      if (partyName.trim()) {
        finalDescription = `${partyName.trim()} - ${finalDescription}`;
      }

      if (finalImageUrl) {
        finalDescription += `|||${finalImageUrl}`;
      }

      await web3Service.addCandidate(candidateName.trim(), finalDescription);

      showNotification(`${candidateName} added successfully!`, 'success');
      setCandidateName('');
      setCandidateDescription('');
      setPartyName('');
      setImageUrl('');
      setSelectedFile(null);

      // Reset file input manually
      const fileInput = document.getElementById('candidateImageFile');
      if (fileInput) fileInput.value = '';

      setTimeout(() => {
        onRefresh();
      }, 1000);

    } catch (error) {
      console.error('Error adding candidate:', error);

      if (error.message.includes('active')) {
        showNotification('Cannot add candidates while voting is active!', 'error');
      } else if (error.message.includes('admin')) {
        showNotification('Only admin can add candidates!', 'error');
      } else {
        showNotification('Error adding candidate: ' + error.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleStartVoting = async () => {
    try {
      setLoading(true);
      showNotification('Starting voting...', 'info');

      const receipt = await web3Service.startVoting();

      showNotification('Voting started successfully!', 'success');

      setTimeout(() => {
        onRefresh();
      }, 1000);

    } catch (error) {
      console.error('Error starting voting:', error);

      if (error.message.includes('already active')) {
        showNotification('Voting is already active!', 'error');
      } else if (error.message.includes('candidates')) {
        showNotification('Add candidates before starting voting!', 'error');
      } else {
        showNotification('Error starting voting: ' + error.message, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleEndVoting = async () => {
    if (!window.confirm('Are you sure you want to end voting? This cannot be undone.')) {
      return;
    }

    try {
      setLoading(true);
      showNotification('Ending voting...', 'info');

      const receipt = await web3Service.endVoting();

      showNotification('Voting ended successfully!', 'success');

      setTimeout(() => {
        onRefresh();
      }, 1000);

    } catch (error) {
      console.error('Error ending voting:', error);
      showNotification('Error ending voting: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCandidate = async (candidateId, candidateName) => {
    if (!window.confirm(`Are you sure you want to delete candidate "${candidateName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      setLoading(true);
      showNotification(`Removing ${candidateName}...`, 'info');

      // 1. Remove from Blockchain (Soft Delete)
      await web3Service.removeCandidate(candidateId);

      // 2. Remove from Backend (Soft Delete)
      await backendService.removeCandidate(candidateId);

      showNotification('Candidate removed successfully!', 'success');

      setTimeout(() => {
        onRefresh();
      }, 1000);

    } catch (error) {
      console.error('Error removing candidate:', error);
      showNotification('Error removing candidate: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="admin-panel">
      <div className="admin-header">
        <h2>👑 Admin Panel</h2>
        <p>Manage voter approvals, candidates and control voting process</p>
        <div className="admin-status">
          <span className="status-badge admin">✓ Admin Access Granted</span>
        </div>
      </div>

      {/* Pending Voter Approvals */}
      <PendingVoters
        account={account}
        showNotification={showNotification}
        onApprovalComplete={onRefresh}
      />

      <div className="admin-grid">
        {/* Add Candidate Section */}
        <div className="admin-card">
          <h3>➕ Add New Candidate</h3>

          {votingActive && (
            <div className="warning-message">
              ⚠️ Stop voting first to add candidates
            </div>
          )}

          <form onSubmit={handleAddCandidate}>
            <div className="form-group">
              <label htmlFor="candidateName">
                Candidate Name <span className="required">*</span>
              </label>
              <input
                id="candidateName"
                type="text"
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                placeholder="e.g., Imran Khan"
                disabled={loading || votingActive}
                maxLength={50}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="partyName">
                Party Name
              </label>
              <input
                id="partyName"
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                placeholder="e.g., Pakistan Tehreek-e-Insaf (PTI)"
                disabled={loading || votingActive}
                maxLength={100}
              />
            </div>

            <div className="form-group">
              <label htmlFor="candidateDescription">
                Agenda <span className="required">*</span>
              </label>
              <textarea
                id="candidateDescription"
                value={candidateDescription}
                onChange={(e) => setCandidateDescription(e.target.value)}
                placeholder="e.g., Focus on anti-corruption and economic reforms..."
                disabled={loading || votingActive}
                rows={4}
                maxLength={200}
                required
              />
              <span className="char-count">
                {candidateDescription.length}/200 characters
              </span>
            </div>

            <div className="form-group">
              <label htmlFor="candidateImageFile">
                Upload Candidate Image
              </label>
              <input
                id="candidateImageFile"
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                disabled={loading || votingActive}
                className="file-input"
              />
              <span className="input-hint">Or enter URL below</span>
            </div>

            <div className="form-group">
              <label htmlFor="imageUrl">
                Candidate Image URL
              </label>
              <input
                id="imageUrl"
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="e.g., https://example.com/candidate.jpg"
                disabled={loading || votingActive}
              />
              <span className="input-hint">Optional: Enter a valid image URL</span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || votingActive || !candidateName.trim() || !candidateDescription.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Adding...
                </>
              ) : (
                <>
                  <span className="btn-icon">➕</span>
                  Add Candidate
                </>
              )}
            </button>
          </form>
        </div>

        {/* Voting Control Section */}
        <div className="admin-card">
          <h3>🎮 Voting Control</h3>

          <div className="voting-status">
            <span className="status-label">Current Status:</span>
            <span className={`status-badge ${votingActive ? 'active' : 'inactive'}`}>
              {votingActive ? '🟢 Active' : '🔴 Inactive'}
            </span>
          </div>

          <div className="control-buttons">
            {!votingActive ? (
              <button
                className="btn btn-success"
                onClick={handleStartVoting}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Starting...
                  </>
                ) : (
                  <>
                    <span className="btn-icon">▶️</span>
                    Start Voting
                  </>
                )}
              </button>
            ) : (
              <button
                className="btn btn-danger"
                onClick={handleEndVoting}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner"></span>
                    Ending...
                  </>
                ) : (
                  <>
                    <span className="btn-icon">⏹️</span>
                    End Voting
                  </>
                )}
              </button>
            )}

            <button
              className="btn btn-info"
              onClick={async () => {
                try {
                  setLoading(true);
                  await onRefresh();
                } catch (error) {
                  console.error('Refresh error:', error);
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <span className="spinner"></span>
                  Refreshing...
                </>
              ) : (
                <>
                  <span className="btn-icon">🔄</span>
                  Refresh Data
                </>
              )}
            </button>

            <button
              className="btn btn-danger"
              style={{ marginTop: '1rem', background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)' }}
              onClick={async () => {
                if (!window.confirm('⚠️ WARNING: This will delete ALL backend data (Voters, Candidates, Pending Requests). Blockchain data cannot be deleted from here. Are you sure?')) {
                  return;
                }
                try {
                  setLoading(true);
                  await backendService.resetData(account);

                  try {
                    await web3Service.resetElection();
                    showNotification('Blockchain election reset successfully!', 'success');
                  } catch (e) {
                    console.error('Blockchain reset failed:', e);
                    showNotification('Backend cleared, but blockchain reset failed: ' + e.message, 'warning');
                  }

                  showNotification('App data reset successfully!', 'success');
                  await onRefresh();
                } catch (error) {
                  console.error('Reset error:', error);
                  showNotification('Failed to reset data', 'error');
                } finally {
                  setLoading(false);
                }
              }}
              disabled={loading}
            >
              <span className="btn-icon">🗑️</span>
              Reset App Data
            </button>
          </div>

          <div className="admin-info">
            <h4>ℹ️ Information:</h4>
            <ul>
              <li>
                <span className="info-icon">✓</span>
                Approve pending voter requests first
              </li>
              <li>
                <span className="info-icon">✓</span>
                Start voting to allow users to cast votes
              </li>
              <li>
                <span className="info-icon">✓</span>
                End voting to finalize results
              </li>
              <li>
                <span className="info-icon">⚠️</span>
                Add all candidates before starting
              </li>
              <li>
                <span className="info-icon">🔒</span>
                Cannot add candidates during active voting
              </li>
            </ul>
          </div>
        </div>

        {/* Manage Candidates Section */}
        <div className="admin-card full-width">
          <h3>📋 Manage Candidates</h3>
          <div className="candidates-list-admin">
            {candidates && candidates.length > 0 ? (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Name</th>
                    <th>Party</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {candidates.filter(c => c.isActive).map((candidate) => (
                    <tr key={candidate.id}>
                      <td>{candidate.id}</td>
                      <td>{candidate.name}</td>
                      <td>{candidate.party || candidate.description.split('|||')[0].split(' - ')[0]}</td>
                      <td>
                        <span className="status-badge approved">
                          Active
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleRemoveCandidate(candidate.id, candidate.name)}
                          disabled={loading || votingActive}
                          title={votingActive ? "Cannot remove while voting is active" : "Remove Candidate"}
                        >
                          🗑️ Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="no-data">No candidates found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;