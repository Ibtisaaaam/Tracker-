import React, { useState, useEffect } from 'react';
import web3Service from './services/web3Service';
import backendService from './services/backendService';
import WalletConnection from './components/WalletConnection';
import VoterRegistration from './components/VoterRegistration';
import CandidateCard from './components/CandidateCard';
import AdminPanel from './components/AdminPanel';
import Results from './components/Results';
import VotingStats from './components/VotingStats';
import Notification from './components/Notification';
import './App.css';

// Services are already instantiated in their files
// const web3Service = new Web3Service();
// const backendService = new BackendService();

function App() {
  const [account, setAccount] = useState('');
  const [isRegistered, setIsRegistered] = useState(false);
  const [voterName, setVoterName] = useState('');
  const [candidates, setCandidates] = useState([]);
  const [votingActive, setVotingActive] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: '', type: '' });
  const [totalVotes, setTotalVotes] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [registrationStatus, setRegistrationStatus] = useState(null);
  const [pendingVoters, setPendingVoters] = useState([]);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [voters, setVoters] = useState([]);
  const [registeredVoterCount, setRegisteredVoterCount] = useState(0);

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        await web3Service.init();
        const acc = await web3Service.getAccount();
        setAccount(acc);

        if (acc) {
          await loadBlockchainData();
          await checkRegistrationStatus(acc);
          await checkAdminStatus(acc);
          await loadBackendData();
        }

        web3Service.setupListeners();
      } catch (error) {
        console.error('Initialization error:', error);
        showNotification(`Connection Error: ${error.message}`, 'error');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, []);

  useEffect(() => {
    if (account) {
      checkRegistrationStatus(account);
      checkAdminStatus(account);
      loadBlockchainData();
      loadBackendData();
    }
  }, [account]);

  const connectWallet = async () => {
    try {
      setLoading(true);
      await web3Service.connectWallet();
      const acc = await web3Service.getAccount();
      setAccount(acc);
      showNotification('Wallet connected successfully!', 'success');
    } catch (error) {
      console.error('Connection error:', error);
      showNotification('Failed to connect wallet', 'error');
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = async () => {
    setAccount('');
    setIsRegistered(false);
    setIsAdmin(false);
    setVoterName('');
    setIsLoggedIn(false);
    showNotification('Wallet disconnected', 'info');
  };

  const checkAdminStatus = async (acc) => {
    if (!acc) return;
    const adminStatus = await web3Service.isAdmin(acc);
    setIsAdmin(adminStatus);
    if (adminStatus) {
      // Initialize session for admin
      await backendService.initSession(null, acc, 'local');
      loadPendingVoters();
    }
  };

  const checkRegistrationStatus = async (acc = account) => {
    if (!acc) return;
    try {
      const status = await backendService.getRegistrationStatus(acc);
      setRegistrationStatus(status);

      // Check blockchain registration as source of truth
      const blockchainStatus = await web3Service.getVoterInfo(acc);
      setIsRegistered(blockchainStatus.isRegistered);
      setHasVoted(blockchainStatus.hasVoted);
      setVoterName(blockchainStatus.voterName);
      setIsLoggedIn(blockchainStatus.isLoggedIn);
    } catch (error) {
      console.error('Error checking registration:', error);
    }
  };

  const loadBlockchainData = async () => {
    try {
      const active = await web3Service.isVotingActive();
      setVotingActive(active);

      const candidatesData = await web3Service.getCandidates();
      setCandidates(candidatesData);

      const votes = await web3Service.getTotalVotes();
      setTotalVotes(votes);

      const regCount = await web3Service.getRegisteredVoterCount();
      setRegisteredVoterCount(regCount);

      const votersList = await web3Service.getVoters();
      setVoters(votersList);

    } catch (error) {
      console.error('Error loading blockchain data:', error);
      // Fallback to empty states if contract call fails (e.g. before deployment)
      setCandidates([]);
      setTotalVotes(0);
    }
  };

  const loadPendingVoters = async () => {
    try {
      const pending = await backendService.getPendingVoters();
      setPendingVoters(pending);
    } catch (error) {
      console.error('Error loading pending voters:', error);
    }
  };

  const handleStartVoting = async () => {
    try {
      setLoading(true);
      await web3Service.startVoting();
      showNotification('Voting started successfully!', 'success');
      await loadBlockchainData();
    } catch (error) {
      console.error('Start voting error:', error);
      showNotification('Failed to start voting', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEndVoting = async () => {
    try {
      setLoading(true);
      await web3Service.endVoting();
      showNotification('Voting ended successfully!', 'success');
      await loadBlockchainData();
    } catch (error) {
      console.error('End voting error:', error);
      showNotification('Failed to end voting', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCandidate = async (name, description) => {
    try {
      setLoading(true);
      // Add to blockchain
      const receipt = await web3Service.addCandidate(name, description);
      console.log('Candidate added receipt:', receipt);

      // Add to backend for persistence (optional but good for syncing)
      // We need the ID from the event, but for now we can just refresh
      await loadBlockchainData();
      showNotification('Candidate added successfully!', 'success');
    } catch (error) {
      console.error('Add candidate error:', error);
      showNotification('Failed to add candidate: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCandidate = async (candidateId, candidateName) => {
    if (!window.confirm(`Are you sure you want to delete candidate "${candidateName}"?`)) {
      return;
    }

    try {
      setLoading(true);
      showNotification(`Removing candidate "${candidateName}"...`, 'info');

      // 1. Remove from Blockchain (Soft Delete)
      await web3Service.removeCandidate(candidateId);

      // 2. Remove from Backend
      await backendService.removeCandidate(candidateId);

      showNotification(`Candidate "${candidateName}" removed successfully!`, 'success');
      await loadBlockchainData();
      await loadBackendData();
    } catch (error) {
      console.error('Remove candidate error:', error);
      showNotification('Failed to remove candidate: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadBackendData = async () => {
    try {
      const votersData = await backendService.getVoters();
      setVoters(votersData);

      // Update registered count from backend if blockchain count is 0
      if (registeredVoterCount === 0 && votersData.length > 0) {
        setRegisteredVoterCount(votersData.length);
      }

      const stats = await backendService.getStats();
      if (stats.votedCount) {
        setTotalVotes(stats.votedCount);
      }
    } catch (error) {
      console.log('Backend data not available');
    }
  };

  const handleLogin = async () => {
    if (!account) {
      showNotification('Please connect your wallet first', 'error');
      return;
    }
    if (!isRegistered) {
      showNotification('You must register before logging in', 'error');
      return;
    }
    if (isLoggedIn) {
      showNotification('You are already logged in!', 'info');
      return;
    }

    try {
      setLoading(true);
      await web3Service.login();
      setIsLoggedIn(true);
      showNotification('Login successful!', 'success');
    } catch (error) {
      console.error('Login error:', error);
      showNotification('Login failed: ' + (error.message || 'Unknown error'), 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    if (!account) {
      showNotification('Please connect your wallet first', 'error');
      return;
    }
    if (!isRegistered) {
      showNotification('You must be registered to logout', 'error');
      return;
    }
    if (!isLoggedIn) {
      showNotification('You are not logged in!', 'info');
      return;
    }

    try {
      setLoading(true);
      await web3Service.logout();
      setIsLoggedIn(false);
      showNotification('Logged out successfully!', 'info');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (name, cnic) => {
    try {
      setLoading(true);
      showNotification('Submitting registration request...', 'info');

      const result = await backendService.submitRegistrationRequest(account, name, cnic);

      if (result.success) {
        showNotification('Registration request submitted! Waiting for admin approval.', 'success');
        await checkRegistrationStatus();
      } else {
        // Handle specific errors
        if (result.code === 'WALLET_EXISTS' || (result.error && result.error.includes('already submitted'))) {
          console.log('Request already exists, refreshing status...');
          await checkRegistrationStatus();
          showNotification('Registration request found. Status updated.', 'info');
        } else if (result.code === 'CNIC_EXISTS') {
          showNotification('Error: This CNIC is already in use by another wallet.', 'error');
        } else {
          throw new Error(result.error || 'Unknown error');
        }
      }
    } catch (error) {
      console.error('Registration request error:', error);
      showNotification('Failed to submit request: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteRegistration = async () => {
    if (!registrationStatus || registrationStatus.status !== 'approved') {
      showNotification('Registration not approved yet', 'error');
      return;
    }

    try {
      setLoading(true);
      showNotification('Completing blockchain registration...', 'info');

      // Use the existing registrationStatus which contains name and cnic in the request object
      const voterData = registrationStatus.request || registrationStatus;

      if (!voterData || !voterData.name || !voterData.cnic) {
        showNotification('Voter data incomplete. Please contact admin.', 'error');
        return;
      }

      const receipt = await web3Service.registerVoter(voterData.name, voterData.cnic);
      console.log('Registration Receipt:', receipt);
      const txHash = receipt.transactionHash || receipt.hash || '0x0000000000000000000000000000000000000000';

      await backendService.registerVoter(account, voterData.name, voterData.cnic, txHash);

      showNotification('Blockchain registration successful!', 'success');
      await loadBlockchainData();
      await loadBackendData();
      await checkRegistrationStatus();
    } catch (error) {
      console.error('Blockchain registration error:', error);
      showNotification('Registration failed: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveVoter = async (walletAddress) => {
    try {
      setLoading(true);
      await backendService.approveVoter(walletAddress, account);
      showNotification('Voter approved successfully!', 'success');
      await loadPendingVoters();
    } catch (error) {
      console.error('Approve voter error:', error);
      showNotification('Failed to approve voter: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleRejectVoter = async (walletAddress) => {
    try {
      setLoading(true);
      await backendService.rejectVoter(walletAddress, account);
      showNotification('Voter rejected', 'info');
      await loadPendingVoters();
    } catch (error) {
      console.error('Reject voter error:', error);
      showNotification('Failed to reject voter: ' + error.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (candidateId) => {
    if (!isRegistered) {
      showNotification('Please register first!', 'error');
      return;
    }

    if (!isLoggedIn) {
      showNotification('Please login before voting!', 'error');
      return;
    }

    if (hasVoted) {
      showNotification('You have already voted!', 'error');
      return;
    }

    try {
      setLoading(true);
      showNotification('Processing your vote...', 'info');
      const receipt = await web3Service.vote(candidateId);
      console.log('Vote Receipt:', receipt);
      const txHash = receipt.transactionHash || receipt.hash || '0x0000000000000000000000000000000000000000';

      await backendService.recordVote(account, candidateId, txHash);
      showNotification('Vote cast successfully!', 'success');
      await loadBlockchainData();
      await loadBackendData();
      await checkRegistrationStatus(); // Update hasVoted status
    } catch (error) {
      console.error('Error voting:', error);
      if (error.message.includes('already voted')) {
        showNotification('You have already voted!', 'error');
      } else if (error.message.includes('register first')) {
        showNotification('Please register first!', 'error');
      } else {
        showNotification('Error casting vote. Please try again.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (message, type) => {
    setNotification({ show: true, message, type });
    setTimeout(() => {
      setNotification({ show: false, message: '', type: '' });
    }, 4000);
  };

  return (
    <div className="app">
      <div className="container">
        <header className="header">
          <h1>🗳️ Decentralized Voting System</h1>
          <p className="subtitle">Blockchain-Powered Transparent Voting with Admin Approval</p>
          {isAdmin && <span className="admin-badge">👑 Admin</span>}
        </header>

        {notification.show && (
          <Notification
            message={notification.message}
            type={notification.type}
            onClose={() => setNotification({ show: false, message: '', type: '' })}
          />
        )}

        <div className="main-grid">
          <WalletConnection
            account={account}
            hasVoted={hasVoted}
            isRegistered={isRegistered}
            voterName={voterName}
            onConnect={connectWallet}
            onDisconnect={disconnectWallet}
            loading={loading}
            isLoggedIn={isLoggedIn}
            onLogin={handleLogin}
            onLogout={handleLogout}
            setAccount={setAccount}
          />

          <VotingStats
            totalVotes={totalVotes}
            votingActive={votingActive}
            candidateCount={candidates.filter(c => c.isActive).length}
            registeredVoterCount={registeredVoterCount}
          />
        </div>

        {account && !isRegistered && !isAdmin && (
          <VoterRegistration
            onRegister={handleRegister}
            onCompleteRegistration={handleCompleteRegistration}
            registrationStatus={registrationStatus}
            loading={loading}
          />
        )}

        {isAdmin && (
          <AdminPanel
            account={account}
            votingActive={votingActive}
            pendingVoters={pendingVoters}
            onApproveVoter={handleApproveVoter}
            onRejectVoter={handleRejectVoter}
            onRefresh={async () => {
              await loadBlockchainData();
              await loadBackendData();
              await loadPendingVoters();
            }}
            showNotification={showNotification}
            candidates={candidates}
            onStartVoting={handleStartVoting}
            onEndVoting={handleEndVoting}
            onAddCandidate={handleAddCandidate}
            onRemoveCandidate={handleRemoveCandidate}
          />
        )}

        {candidates.length > 0 && (
          <div className="results-toggle">
            <button
              className={`toggle-results-btn ${showResults ? 'active' : ''}`}
              onClick={() => setShowResults(!showResults)}
            >
              <span className="btn-icon">{showResults ? '📊' : '📈'}</span>
              <span className="btn-text">{showResults ? 'Hide Detailed Results' : 'Show Detailed Results'}</span>
              <span className="btn-arrow">{showResults ? '▲' : '▼'}</span>
            </button>
          </div>
        )}

        {showResults && (
          <Results
            candidates={candidates}
            totalVotes={totalVotes}
            voters={voters}
          />
        )}

        {loading && !candidates.length ? (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading blockchain data...</p>
          </div>
        ) : (
          <>
            <section className="candidates-section">
              <h2>Candidates</h2>
              {candidates.length === 0 ? (
                <div className="no-candidates">
                  <p>No candidates available yet.</p>
                  {isAdmin && <p>Add candidates from the Admin Panel above.</p>}
                </div>
              ) : (
                <div className="candidates-grid">
                  {candidates.filter(c => c.isActive).map(candidate => (
                    <CandidateCard
                      key={candidate.id}
                      candidate={candidate}
                      totalVotes={totalVotes}
                      onVote={handleVote}
                      disabled={!account || hasVoted || !votingActive || loading || !isRegistered || !isLoggedIn}
                      hasVoted={hasVoted}
                      isRegistered={isRegistered}
                      isLoggedIn={isLoggedIn}
                      isAdmin={isAdmin}
                      votingActive={votingActive}
                    />
                  ))}
                </div>
              )}
            </section>

            {!votingActive && candidates.length > 0 && (
              <div className="voting-ended">
                <h3>⚠️ Voting Has Ended</h3>
                <p>Results are now final and recorded on the blockchain</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default App;