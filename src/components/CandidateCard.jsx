import React from 'react';
import './CandidateCard.css';
import imranImg from '../img/Imran.webp';
import nawazImg from '../img/nawaz.jpg';
import zardariImg from '../img/zardari.webp';

const CandidateCard = ({ candidate, totalVotes, onVote, disabled, hasVoted, isRegistered, isLoggedIn, isAdmin, votingActive }) => {
  // Convert BigInt to Number to avoid mixing types
  const voteCount = Number(candidate.voteCount);
  const totalVotesNum = Number(totalVotes);

  const percentage = totalVotesNum > 0
    ? ((voteCount / totalVotesNum) * 100).toFixed(1)
    : 0;

  // Get candidate info with images
  const getCandidateInfo = (candidate) => {
    const name = candidate.name;
    const description = candidate.description;
    const party = candidate.party;

    // Hash Logic to generate a unique vibrant color for each candidate ID
    const vibrantColors = [
      '#4F46E5', // Indigo
      '#0891B2', // Cyan
      '#EA580C', // Orange
      '#BE185D', // Pink
      '#7C3AED', // Violet
      '#059669', // Emerald
      '#D97706', // Amber
      '#DB2777', // Magenta
      '#2563EB', // Blue
      '#DC2626'  // Red
    ];

    // Simple hash function to map ID/Name to an index
    const seed = (candidate.id ? Number(candidate.id) : 0) + name.length;
    const colorIndex = seed % vibrantColors.length;
    const dynamicColor = vibrantColors[colorIndex];

    // Priority 1: Check for Hardcoded Legacy Candidates (Imran, Nawaz, Zardari)
    // We check this FIRST to ensure they get their specific images and titles
    if (name.includes('Imran') || (party && party.includes('PTI')) || description.includes('PTI')) {
      return {
        party: 'PTI',
        color: '#DC2626',
        fullName: 'Pakistan Tehreek-e-Insaf',
        symbol: '🦇',
        image: imranImg,
        leaderTitle: 'Chairman PTI'
      };
    } else if (name.includes('Nawaz') || (party && party.includes('PML-N')) || description.includes('PML-N')) {
      return {
        party: 'PML-N',
        color: '#16A34A',
        fullName: 'Pakistan Muslim League-Nawaz',
        symbol: '🦁',
        image: nawazImg,
        leaderTitle: 'President PML-N'
      };
    } else if (name.includes('Zardari') || (party && party.includes('PPP')) || description.includes('PPP')) {
      return {
        party: 'PPP',
        color: '#000000',
        fullName: 'Pakistan Peoples Party',
        symbol: '➳',
        image: zardariImg,
        leaderTitle: 'Co-Chairman PPP'
      };
    }

    // Priority 2: Use dynamic data from backend if available
    if (candidate.party || candidate.imageUrl) {
      return {
        party: candidate.party || 'IND',
        color: candidate.party === 'PTI' ? '#DC2626' :
          candidate.party === 'PML-N' ? '#16A34A' :
            candidate.party === 'PPP' ? '#000000' : dynamicColor,
        fullName: candidate.party === 'PTI' ? 'Pakistan Tehreek-e-Insaf' :
          candidate.party === 'PML-N' ? 'Pakistan Muslim League-Nawaz' :
            candidate.party === 'PPP' ? 'Pakistan Peoples Party' : 'Independent',
        symbol: candidate.party === 'PTI' ? '🦇' :
          candidate.party === 'PML-N' ? '🦁' :
            candidate.party === 'PPP' ? '➳' : '⭐',
        image: candidate.imageUrl || 'https://via.placeholder.com/150',
        leaderTitle: `Candidate - ${candidate.party || 'Independent'}`
      };
    }

    // Priority 3: Fallback for unknown candidates without extra data
    return {
      party: 'IND',
      color: dynamicColor,
      fullName: 'Independent',
      symbol: '⭐',
      image: 'https://via.placeholder.com/150',
      leaderTitle: 'Independent Candidate'
    };
  };

  const candidateInfo = getCandidateInfo(candidate);

  // Determine button message based on login/registration status
  let buttonContent;
  if (!votingActive) {
    buttonContent = (
      <>
        <span className="lock-icon">⏸️</span>
        <span>Voting Paused</span>
      </>
    );
  } else if (hasVoted) {
    buttonContent = (
      <>
        <span className="check-icon">✓</span>
        <span>Already Voted</span>
      </>
    );
  } else if (!isRegistered) {
    buttonContent = (
      <>
        <span className="lock-icon">🔒</span>
        <span>Register First</span>
      </>
    );
  } else if (!isLoggedIn) {
    buttonContent = (
      <>
        <span className="lock-icon">🔒</span>
        <span>Login First</span>
      </>
    );
  } else {
    buttonContent = (
      <>
        <span className="vote-icon">🗳️</span>
        <span>Vote for {candidate.name}</span>
        <span className="vote-arrow">→</span>
      </>
    );
  }

  return (
    <div className="candidate-card" style={{ '--party-color': candidateInfo.color }}>
      <div className="card-ribbon" style={{ backgroundColor: candidateInfo.color }}>
        <span className="party-badge-ribbon">
          <span className="party-symbol">{candidateInfo.symbol}</span>
          <span className="party-name">{candidateInfo.party}</span>
        </span>
      </div>

      <div className="candidate-image-section">
        <div className="image-wrapper">
          <img
            src={candidateInfo.image}
            alt={candidate.name}
            className="candidate-image"
            onError={(e) => {
              e.target.src = 'https://via.placeholder.com/150/cccccc/666666?text=' + candidateInfo.party;
            }}
          />
          <div className="image-overlay" style={{ background: `linear-gradient(to top, ${candidateInfo.color}, transparent)` }}></div>
        </div>
        <div className="vote-count-floating">
          <span className="votes-number">{voteCount}</span>
          <span className="votes-label">votes</span>
        </div>
      </div>

      <div className="candidate-details">
        <h3 className="candidate-name">{candidate.name}</h3>
        <p className="leader-title">{candidateInfo.leaderTitle}</p>
        <p className="party-full-name">
          <span className="party-symbol-inline">{candidateInfo.symbol}</span>
          {candidateInfo.fullName}
        </p>
      </div>

      <div className="candidate-description-section">
        <p className="candidate-description">{candidate.description}</p>
      </div>

      <div className="vote-stats-section">
        <div className="stats-header">
          <span className="stat-label">Vote Share</span>
          <span className="stat-percentage">{percentage}%</span>
        </div>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${percentage}%`,
              backgroundColor: candidateInfo.color
            }}
          >
            <span className="progress-shimmer"></span>
          </div>
        </div>

        <div className="vote-comparison">
          {totalVotesNum > 0 && (
            <span className="vote-ratio">
              {voteCount} of {totalVotesNum} total votes
            </span>
          )}
        </div>
      </div>

      {!isAdmin && (
        <button
          className={`vote-button ${disabled ? 'disabled' : ''} ${hasVoted ? 'voted' : ''}`}
          onClick={() => onVote(candidate.id)}
          disabled={disabled}
          style={{
            backgroundColor: disabled ? '#4B5563' : (hasVoted ? '#059669' : candidateInfo.color)
          }}
        >
          {buttonContent}
        </button>
      )}
    </div>
  );
};

export default CandidateCard;