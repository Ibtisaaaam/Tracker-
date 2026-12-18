import React, { useState, useEffect } from 'react';
import './Results.css';

// Helper component for async SHA-256 hashing
const HashedText = ({ text, label }) => {
  const [hash, setHash] = useState('Calculating...');
  const [fullHash, setFullHash] = useState('');

  useEffect(() => {
    const generateHash = async () => {
      if (!text) {
        setHash('N/A');
        return;
      }
      try {
        const msgBuffer = new TextEncoder().encode(text);
        const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        setFullHash(hashHex);
        setHash(`${hashHex.substring(0, 10)}...`);
      } catch (e) {
        console.error('Hashing error:', e);
        setHash('Error');
      }
    };
    generateHash();
  }, [text]);

  const copyToClipboard = () => {
    if (fullHash) {
      navigator.clipboard.writeText(fullHash);
      alert(`${label} SHA-256 hash copied to clipboard!`);
    }
  };

  return (
    <span
      className="hashed-text"
      title={fullHash ? `SHA-256: ${fullHash}\nClick to copy` : label}
      onClick={copyToClipboard}
      style={{ cursor: 'pointer', fontFamily: 'monospace', color: '#667eea', textDecoration: 'underline' }}
    >
      {hash}
    </span>
  );
};

const Results = ({ candidates, totalVotes, voters }) => {
  const [sortBy, setSortBy] = useState('votes'); // 'votes' or 'name'
  const [showVoters, setShowVoters] = useState(false);

  const sortedCandidates = [...candidates].filter(c => c.isActive).sort((a, b) => {
    if (sortBy === 'votes') {
      return Number(b.voteCount) - Number(a.voteCount);
    }
    return a.name.localeCompare(b.name);
  });

  const winner = sortedCandidates.length > 0 ? sortedCandidates[0] : null;
  const votedVoters = voters.filter(v => v.hasVoted);

  const copyToClipboard = (text, label) => {
    navigator.clipboard.writeText(text);
    alert(`${label} copied to clipboard!`);
  };

  return (
    <div className="results-container">
      <div className="results-header">
        <h2>📊 Election Results</h2>
        <div className="results-controls">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="sort-select"
          >
            <option value="votes">Sort by Votes</option>
            <option value="name">Sort by Name</option>
          </select>
          <button
            className="toggle-voters-btn"
            onClick={() => setShowVoters(!showVoters)}
          >
            {showVoters ? '👤 Hide Voters' : '👥 Show Voters'}
          </button>
        </div>
      </div>

      {/* Winner Section */}
      {winner && Number(winner.voteCount) > 0 && (
        <div className="winner-card">
          <div className="winner-badge">🏆 Winner</div>
          <h3>{winner.name}</h3>
          <p className="winner-votes">{Number(winner.voteCount)} votes</p>
          <p className="winner-percentage">
            {Number(totalVotes) > 0 ? ((Number(winner.voteCount) / Number(totalVotes)) * 100).toFixed(1) : 0}% of total votes
          </p>
        </div>
      )}

      {/* Candidates Results */}
      <div className="results-grid">
        {sortedCandidates.map((candidate, index) => {
          const percentage = Number(totalVotes) > 0
            ? ((Number(candidate.voteCount) / Number(totalVotes)) * 100).toFixed(1)
            : 0;

          return (
            <div key={candidate.id} className={`result-card rank-${index + 1}`}>
              <div className="result-rank">#{index + 1}</div>
              <div className="result-info">
                <h4>{candidate.name}</h4>
                <p className="result-description">{candidate.description}</p>
              </div>

              <div className="result-stats">
                <div className="stat-row">
                  <span className="stat-label">Votes:</span>
                  <span className="stat-value">{Number(candidate.voteCount)}</span>
                </div>
                <div className="stat-row">
                  <span className="stat-label">Percentage:</span>
                  <span className="stat-value">{percentage}%</span>
                </div>
              </div>

              <div className="result-bar-container">
                <div
                  className="result-bar"
                  style={{ width: `${percentage}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Voters List */}
      {showVoters && (
        <div className="voters-section">
          <h3>👥 Registered Voters ({votedVoters.length} voted out of {voters.length})</h3>

          {votedVoters.length === 0 ? (
            <div className="no-voters">
              <p>No votes cast yet</p>
            </div>
          ) : (
            <div className="voters-table-container">
              <table className="voters-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Name (SHA-256)</th>
                    <th>CNIC (SHA-256)</th>
                    <th>Voted For</th>
                    <th>Time</th>
                    <th>Vote Hash</th>
                    <th>Reg Hash</th>
                  </tr>
                </thead>
                <tbody>
                  {votedVoters.map((voter, index) => {
                    const votedCandidate = candidates.find(c => c.id === voter.votedCandidateId);
                    const voteTime = voter.votedAt
                      ? new Date(voter.votedAt).toLocaleString()
                      : voter.timestamp
                        ? new Date(voter.timestamp * 1000).toLocaleString()
                        : 'N/A';

                    return (
                      <tr key={voter.walletAddress || index}>
                        <td className="voter-number">{index + 1}</td>
                        <td className="voter-name">
                          <HashedText text={voter.voterName || 'Unknown'} label="Name" />
                        </td>
                        <td className="voter-cnic">
                          <HashedText text={voter.cnic} label="CNIC" />
                        </td>
                        <td className="voted-candidate">{votedCandidate?.name || 'Unknown'}</td>
                        <td className="vote-time">{voteTime}</td>
                        <td className="vote-tx-hash">
                          {voter.transactionHash ? (
                            <span
                              className="tx-hash-link"
                              title={`Full Hash: ${voter.transactionHash}\nClick to copy`}
                              onClick={() => copyToClipboard(voter.transactionHash, 'Vote hash')}
                              style={{
                                cursor: 'pointer',
                                color: '#667eea',
                                textDecoration: 'underline',
                                fontWeight: '600'
                              }}
                            >
                              {voter.transactionHash.substring(0, 10)}...
                            </span>
                          ) : (
                            <span style={{ color: '#999' }}>N/A</span>
                          )}
                        </td>
                        <td className="vote-tx-hash">
                          {voter.registrationTransactionHash ? (
                            <span
                              className="tx-hash-link"
                              title={`Full Hash: ${voter.registrationTransactionHash}\nClick to copy`}
                              onClick={() => copyToClipboard(voter.registrationTransactionHash, 'Registration hash')}
                              style={{
                                cursor: 'pointer',
                                color: '#667eea',
                                textDecoration: 'underline',
                                fontWeight: '600'
                              }}
                            >
                              {voter.registrationTransactionHash.substring(0, 10)}...
                            </span>
                          ) : (
                            <span style={{ color: '#999' }}>N/A</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Stats Summary */}
      <div className="stats-summary">
        <div className="summary-card">
          <span className="summary-icon">🗳️</span>
          <div className="summary-info">
            <span className="summary-value">{Number(totalVotes)}</span>
            <span className="summary-label">Total Votes</span>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">👥</span>
          <div className="summary-info">
            <span className="summary-value">{voters.length}</span>
            <span className="summary-label">Registered Voters</span>
          </div>
        </div>

        <div className="summary-card">
          <span className="summary-icon">📈</span>
          <div className="summary-info">
            <span className="summary-value">
              {voters.length > 0 ? ((votedVoters.length / voters.length) * 100).toFixed(1) : 0}%
            </span>
            <span className="summary-label">Turnout</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Results;