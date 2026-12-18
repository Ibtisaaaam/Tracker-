import axios from 'axios';

const API_URL = 'http://localhost:5001/api';

class BackendService {
  async initSession(contractAddress, adminAddress, networkType) {
    try {
      const response = await fetch(`${API_URL}/init-session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contractAddress, adminAddress, networkType })
      });
      const data = await response.json();
      console.log('✅ Session initialized:', data);
      return data;
    } catch (error) {
      console.error('❌ Init session error:', error);
      return null;
    }
  }

  async isAdmin(address) {
    try {
      const response = await fetch(`${API_URL}/is-admin/${address}`);
      const data = await response.json();
      return data.isAdmin;
    } catch (error) {
      console.error('❌ Is admin error:', error);
      return false;
    }
  }

  // ===== PENDING VOTER APPROVAL METHODS =====

  async submitRegistrationRequest(walletAddress, name, cnic) {
    try {
      const response = await fetch(`${API_URL}/request-registration`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, name, cnic })
      });
      return await response.json();
    } catch (error) {
      console.error('Submit registration request error:', error);
      throw error;
    }
  }

  async getRegistrationStatus(walletAddress) {
    try {
      const response = await fetch(`${API_URL}/registration-status/${walletAddress}`);
      const data = await response.json();
      // Add hasRequest flag for frontend compatibility
      return {
        ...data,
        hasRequest: data.status === 'pending' || data.status === 'approved' || data.status === 'rejected'
      };
    } catch (error) {
      console.error('Get registration status error:', error);
      return { hasRequest: false };
    }
  }

  async getPendingVoters() {
    try {
      const response = await fetch(`${API_URL}/pending-voters`);
      const data = await response.json();
      return data.pendingVoters || [];
    } catch (error) {
      console.error('Get pending voters error:', error);
      return [];
    }
  }

  async approveVoter(walletAddress, adminAddress) {
    try {
      const response = await fetch(`${API_URL}/approve-voter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, adminAddress })
      });
      return await response.json();
    } catch (error) {
      console.error('Approve voter error:', error);
      throw error;
    }
  }

  async rejectVoter(walletAddress, adminAddress) {
    try {
      const response = await fetch(`${API_URL}/reject-voter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, adminAddress })
      });
      return await response.json();
    } catch (error) {
      console.error('Reject voter error:', error);
      throw error;
    }
  }

  // ===== VOTER REGISTRATION =====

  async registerVoter(walletAddress, name, cnic, registrationTransactionHash) {
    try {
      const response = await fetch(`${API_URL}/register-voter`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, name, cnic, registrationTransactionHash })
      });
      return await response.json();
    } catch (error) {
      console.error('Register voter error:', error);
      throw error;
    }
  }

  async getVoter(address) {
    try {
      const response = await fetch(`${API_URL}/voter/${address}`);
      return await response.json();
    } catch (error) {
      console.error('Get voter error:', error);
      return null;
    }
  }

  async addCandidate(candidateId, name, description, party, imageUrl) {
    try {
      const response = await fetch(`${API_URL}/add-candidate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId, name, description, party, imageUrl })
      });
      return await response.json();
    } catch (error) {
      console.error('Add candidate error:', error);
      throw error;
    }
  }

  async removeCandidate(candidateId) {
    try {
      const response = await fetch(`${API_URL}/remove-candidate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId })
      });
      return await response.json();
    } catch (error) {
      console.error('Remove candidate error:', error);
      throw error;
    }
  }

  async getCandidates() {
    try {
      const response = await fetch(`${API_URL}/candidates`);
      const data = await response.json();
      return data.candidates || [];
    } catch (error) {
      console.error('Get candidates error:', error);
      return [];
    }
  }

  async getVoters() {
    try {
      const response = await fetch(`${API_URL}/voters`);
      const data = await response.json();
      return data.voters || [];
    } catch (error) {
      console.error('Get voters error:', error);
      return [];
    }
  }

  async getStats() {
    try {
      const response = await fetch(`${API_URL}/stats`);
      return await response.json();
    } catch (error) {
      console.error('Get stats error:', error);
      return {};
    }
  }

  async updateVotingStatus(active) {
    try {
      const response = await fetch(`${API_URL}/voting-status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active })
      });
      return await response.json();
    } catch (error) {
      console.error('Update voting status error:', error);
      throw error;
    }
  }

  async recordVote(walletAddress, candidateId, transactionHash) {
    try {
      const response = await fetch(`${API_URL}/record-vote`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, candidateId, transactionHash })
      });
      return await response.json();
    } catch (error) {
      console.error('Record vote error:', error);
      throw error;
    }
  }

  async checkHealth() {
    try {
      const response = await fetch(`${API_URL}/health`);
      const data = await response.json();
      console.log('🏥 Backend health:', data);
      return data;
    } catch (error) {
      console.error('❌ Health check error:', error);
      return {
        status: 'error',
        mongodb: 'disconnected',
        storage: 'unavailable'
      };
    }
  }

  async resetData(adminAddress) {
    try {
      const response = await fetch(`${API_URL}/reset-data`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminAddress })
      });
      return await response.json();
    } catch (error) {
      console.error('Error resetting data:', error);
      throw error;
    }
  }

  getApiUrl() {
    return API_URL;
  }
}

export default new BackendService();