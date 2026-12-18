import React, { useState, useEffect } from 'react';
import backendService from '../services/backendService';
import './PendingVoters.css';

const PendingVoters = ({ account, showNotification, onApprovalComplete }) => {
    const [pendingVoters, setPendingVoters] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        loadPendingVoters();
    }, []);

    const loadPendingVoters = async () => {
        try {
            setLoading(true);
            const voters = await backendService.getPendingVoters();
            setPendingVoters(voters);
        } catch (error) {
            console.error('Error loading pending voters:', error);
            showNotification('Failed to load pending voters', 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (walletAddress) => {
        try {
            setLoading(true);
            showNotification('Approving voter...', 'info');

            const response = await backendService.approveVoter(walletAddress, account);

            if (response.success) {
                showNotification('Voter approved successfully!', 'success');
                await loadPendingVoters();

                if (onApprovalComplete) {
                    onApprovalComplete();
                }
            } else {
                showNotification('Failed: ' + response.error, 'error');
            }
        } catch (error) {
            console.error('Error approving voter:', error);
            showNotification('Failed to approve voter: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    const handleReject = async (walletAddress) => {
        if (!window.confirm('Are you sure you want to reject this registration request?')) {
            return;
        }

        try {
            setLoading(true);
            showNotification('Rejecting voter...', 'info');

            const response = await backendService.rejectVoter(walletAddress, account);

            if (response.success) {
                showNotification('Voter rejected successfully', 'info');
                await loadPendingVoters();
            } else {
                showNotification('Failed: ' + response.error, 'error');
            }
        } catch (error) {
            console.error('Error rejecting voter:', error);
            showNotification('Failed to reject voter: ' + error.message, 'error');
        } finally {
            setLoading(false);
        }
    };

    if (loading && pendingVoters.length === 0) {
        return (
            <div className="pending-voters">
                <div className="loading-spinner">Loading pending voters...</div>
            </div>
        );
    }

    return (
        <div className="pending-voters">
            <div className="pending-voters-header">
                <h3>📋 Pending Registration Requests</h3>
                <button
                    className="btn-refresh"
                    onClick={loadPendingVoters}
                    disabled={loading}
                >
                    🔄 Refresh
                </button>
            </div>

            {pendingVoters.length === 0 ? (
                <div className="no-pending">
                    <p>✅ No pending registration requests</p>
                </div>
            ) : (
                <div className="pending-voters-list">
                    {pendingVoters.map((voter) => (
                        <div key={voter.walletAddress} className="pending-voter-card">
                            <div className="voter-info">
                                <div className="info-row">
                                    <span className="label">Name:</span>
                                    <span className="value">{voter.name}</span>
                                </div>
                                <div className="info-row">
                                    <span className="label">CNIC:</span>
                                    <span className="value">{voter.cnic}</span>
                                </div>
                                <div className="info-row">
                                    <span className="label">Wallet:</span>
                                    <span className="value wallet-address" title={voter.walletAddress}>
                                        {voter.walletAddress.substring(0, 6)}...{voter.walletAddress.substring(38)}
                                    </span>
                                </div>
                                <div className="info-row">
                                    <span className="label">Requested:</span>
                                    <span className="value">
                                        {new Date(voter.requestedAt).toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            <div className="voter-actions">
                                <button
                                    className="btn btn-approve"
                                    onClick={() => handleApprove(voter.walletAddress)}
                                    disabled={loading}
                                >
                                    ✓ Approve
                                </button>
                                <button
                                    className="btn btn-reject"
                                    onClick={() => handleReject(voter.walletAddress)}
                                    disabled={loading}
                                >
                                    ✗ Reject
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default PendingVoters;
