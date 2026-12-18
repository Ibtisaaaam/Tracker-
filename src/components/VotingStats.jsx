import React from 'react';
import './VotingStats.css';

const VotingStats = ({ totalVotes, votingActive, candidateCount, registeredVoterCount }) => {
  // Convert BigInt to Number for display
  const totalVotesNum = Number(totalVotes);
  const registeredVoterCountNum = Number(registeredVoterCount);

  return (
    <div className="stats-card">
      <h2>📊 Voting Statistics</h2>

      <div className="stats-grid">
        <div className="stat-item">
          <span className="stat-label">Total Votes</span>
          <span className="stat-value votes">{totalVotesNum}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Candidates</span>
          <span className="stat-value candidates">{candidateCount}</span>
        </div>

        <div className="stat-item">
          <span className="stat-label">Registered Voters</span>
          <span className="stat-value registered">{registeredVoterCountNum}</span>
        </div>

        <div className="stat-item full-width">
          <span className="stat-label">Status</span>
          <span className={`stat-value status ${votingActive ? 'active' : 'ended'}`}>
            {votingActive ? '🟢 Active' : '🔴 Ended'}
          </span>
        </div>
      </div>

      <div className="blockchain-info">
        <div className="info-row">
          <span>🔗 Blockchain</span>
          <span className="info-value">Ethereum</span>
        </div>
        <div className="info-row">
          <span>🔒 Security</span>
          <span className="info-value">Immutable</span>
        </div>
      </div>
    </div>
  );
};

export default VotingStats;