import React, { useEffect } from 'react';
import './WalletConnection.css';

const WalletConnection = ({
  account,
  hasVoted,
  isRegistered,
  voterName,
  onConnect,
  onDisconnect,
  loading,
  isLoggedIn,
  onLogin,
  onLogout,
  setAccount
}) => {

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.substring(0, 6)}...${address.substring(address.length - 4)}`;
  };


  useEffect(() => {
    const autoConnect = async () => {
      if (!window.ethereum) return;

      const saved = localStorage.getItem("connected");
      if (saved === "true") {
        try {
          await onConnect();
        } catch (err) {
          localStorage.removeItem("connected");
        }
      }
    };
    autoConnect();
  }, []);

  // Save login state
  useEffect(() => {
    if (account) {
      localStorage.setItem("connected", "true");
    } else {
      localStorage.removeItem("connected");
    }
  }, [account]);

  return (
    <div className="wallet-card">
      <h2>🔐 Wallet Connection</h2>

      {!account ? (
        <div className="wallet-disconnected">
          <p className="wallet-info">Connect your wallet to participate in voting</p>

          <button
            className="connect-button"
            onClick={onConnect}
            disabled={loading}
          >
            {loading ? 'Connecting...' : 'Connect MetaMask'}
          </button>

          <p className="wallet-note">Make sure MetaMask is installed</p>
        </div>
      ) : (
        <div className="wallet-connected">

          <div className="wallet-header">
            <div className="status-badge connected">
              <span className="status-dot"></span>
              Connected
            </div>

            <button
              className="disconnect-button"
              onClick={onDisconnect}
              disabled={loading}
              title="Disconnect Wallet"
            >
              {loading ? '...' : '🔌 Disconnect'}
            </button>
          </div>

          {isRegistered && voterName && (
            <div className="voter-name-badge">
              <span className="name-icon">👤</span>
              <span className="name-text">{voterName}</span>
            </div>
          )}

          <div className="account-info">
            <span className="label">Account:</span>
            <span className="address">{formatAddress(account)}</span>
          </div>

          <div className="account-full">
            <code>{account}</code>
          </div>

          {isRegistered && !voterName?.includes('Admin') && (
            <div className="login-section">
              {isLoggedIn ? (
                <div className="indicator-badge logged-in">
                  <span>🔑 Logged In</span>
                </div>
              ) : (
                <div className="indicator-badge not-logged-in">
                  <span>🔓 Not Logged In</span>
                </div>
              )}

              <div className="login-buttons">
                {isLoggedIn ? (
                  <button
                    className="logout-button"
                    onClick={onLogout}
                    disabled={loading}
                  >
                    {loading ? 'Logging out...' : 'Logout'}
                  </button>
                ) : (
                  <button
                    className="login-button"
                    onClick={onLogin}
                    disabled={loading}
                  >
                    {loading ? 'Logging in...' : 'Login'}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="status-indicators">
            {isRegistered ? (
              <div className="indicator-badge registered">
                <span>✓ Registered</span>
              </div>
            ) : (
              <div className="indicator-badge not-registered">
                <span>⚠️ Not Registered</span>
              </div>
            )}

            {hasVoted && (
              <div className="indicator-badge voted">
                <span>✓ Voted</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WalletConnection;