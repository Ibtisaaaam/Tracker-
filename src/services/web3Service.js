import Web3 from 'web3';

class Web3Service {
  constructor() {
    this.web3 = null;
    this.contract = null;
    this.account = null;
    this.voteEventSubscription = null;
  }

  async init() {
    if (window.ethereum) {
      this.web3 = new Web3(window.ethereum);
      try {
        // Request account access
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        this.account = accounts[0];

        // Get network ID
        const networkId = await this.web3.eth.net.getId();

        // Load contract
        await this.loadContract(networkId);

        // Setup listeners
        this.setupListeners();

        return this.account;
      } catch (error) {
        console.error("User denied account access or error occurred", error);
        if (error.code === 4001) {
          throw new Error("Please allow access to your MetaMask wallet");
        } else {
          throw error;
        }
      }
    } else {
      console.log('Non-Ethereum browser detected. You should consider trying MetaMask!');
      throw new Error("Please install MetaMask to use this application");
    }
  }

  async getAccount() {
    return this.account;
  }

  async loadContract(networkId) {
    try {
      // Get contract address from config
      let contractAddress;
      let configNetworkId;

      try {
        // Fetch config.json from public folder to avoid caching issues
        const response = await fetch('/config.json');
        const config = await response.json();
        contractAddress = config.contractAddress;
        configNetworkId = config.networkId;
      } catch (e) {
        console.error('Failed to load config.json', e);
      }

      if (!contractAddress) {
        throw new Error('Contract address not found in config');
      }

      // Check if we are on the correct network
      if (configNetworkId && networkId !== BigInt(configNetworkId)) {
        console.warn(`Network ID mismatch: Expected ${configNetworkId}, got ${networkId}`);
        // Optional: Trigger network switch here if needed
      }

      console.log(`📄 Loading contract at: ${contractAddress}`);

      // Fetch Voting.json from public folder
      const votingResponse = await fetch('/Voting.json');
      const votingArtifact = await votingResponse.json();

      // Initialize contract
      this.contract = new this.web3.eth.Contract(
        votingArtifact.abi,
        contractAddress
      );

      // Verify contract is working
      const admin = await this.contract.methods.admin().call();
      console.log(`✅ Contract loaded. Admin: ${admin}`);

    } catch (error) {
      console.error('❌ Error loading contract:', error);
      throw error;
    }
  }

  async switchToGanache() {
    if (!window.ethereum) return;

    try {
      // Fetch config to get the correct RPC URL
      const response = await fetch('/config.json');
      const config = await response.json();
      const rpcUrl = config.rpcUrl || 'http://127.0.0.1:8545';

      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: '0x539', // 1337 in hex
          chainName: 'Ganache Local',
          nativeCurrency: {
            name: 'Ethereum',
            symbol: 'ETH',
            decimals: 18
          },
          rpcUrls: [rpcUrl],
          blockExplorerUrls: null
        }]
      });
      console.log('✅ Switched to Ganache network');
    } catch (error) {
      console.error('❌ Error switching network:', error);
      throw error;
    }
  }

  setupListeners() {
    if (!window.ethereum) return;

    // Account changed
    window.ethereum.on('accountsChanged', (accounts) => {
      if (accounts.length === 0) {
        console.log('Please connect to MetaMask');
      } else {
        this.account = accounts[0];
        console.log(`👤 Account changed: ${this.account}`);
        window.location.reload();
      }
    });

    // Chain changed
    window.ethereum.on('chainChanged', (chainId) => {
      window.location.reload();
    });
  }

  async getCandidates() {
    const total = await this.contract.methods.getCandidateCount().call();
    const candidates = [];

    for (let i = 1; i <= total; i++) {
      const candidate = await this.contract.methods.candidates(i).call();

      // Handle tuple return (fallback to indices if names are missing)
      // Tuple: (id, name, description, voteCount, isActive)
      const id = Number(candidate.id || candidate[0]);
      const name = candidate.name || candidate[1];
      const fullDescription = candidate.description || candidate[2];
      const voteCount = Number(candidate.voteCount || candidate[3]);
      const isActive = candidate.isActive !== undefined ? candidate.isActive : candidate[4];

      // Parse description, party, and image URL
      let imageUrl = '';
      let party = '';
      let description = fullDescription || '';

      // 1. Extract Image URL (separated by |||)
      if (description.includes('|||')) {
        const parts = description.split('|||');
        description = parts[0];
        imageUrl = parts[1];
      }

      // 2. Extract Party Name (separated by " - ")
      // Format: "Party Name - Actual Description"
      if (description.includes(' - ')) {
        const parts = description.split(' - ');
        // Assume the first part is the party name if it's short enough (e.g., < 50 chars)
        if (parts[0].length < 50) {
          party = parts[0];
          description = parts.slice(1).join(' - '); // Join the rest back in case description has hyphens
        }
      }

      candidates.push({
        id: id,
        name: name,
        description: description,
        party: party,
        voteCount: voteCount,
        isActive: isActive,
        imageUrl: imageUrl
      });
    }
    return candidates;
  }

  async vote(candidateId) {
    return await this.contract.methods.vote(candidateId).send({
      from: this.account,
      gas: 300000
    });
  }

  async hasVoted() {
    return await this.contract.methods.hasVoted(this.account).call();
  }

  async isAdmin() {
    const admin = await this.contract.methods.admin().call();
    return admin.toLowerCase() === this.account.toLowerCase();
  }

  async getAdminAddress() {
    return await this.contract.methods.admin().call();
  }

  async isVotingActive() {
    return await this.contract.methods.votingActive().call();
  }

  async getTotalVotes() {
    return await this.contract.methods.totalVotes().call();
  }

  async addCandidate(name, description) {
    return await this.contract.methods.addCandidate(name, description).send({
      from: this.account,
      gas: 300000
    });
  }

  // 👇 NEW: Remove Candidate
  async removeCandidate(candidateId) {
    return await this.contract.methods.removeCandidate(candidateId).send({
      from: this.account,
      gas: 100000
    });
  }

  async startVoting() {
    return await this.contract.methods.startVoting().send({
      from: this.account,
      gas: 100000
    });
  }

  // Contract has endVoting(), not stopVoting()
  async stopVoting() {
    return await this.contract.methods.endVoting().send({
      from: this.account,
      gas: 100000
    });
  }

  // Direct call to contract's endVoting
  async endVoting() {
    return await this.contract.methods.endVoting().send({
      from: this.account,
      gas: 100000
    });
  }

  async connectWallet() {
    await this.init();
    return this.account;
  }

  async getAllCandidates() {
    return await this.getCandidates();
  }

  async getVoters() {
    try {
      const addresses = await this.contract.methods.getAllVoterAddresses().call();
      const voters = [];
      for (const addr of addresses) {
        const info = await this.getVoterInfo(addr);
        voters.push({ ...info, walletAddress: addr });
      }
      return voters;
    } catch (error) {
      console.error('Error getting voters:', error);
      return [];
    }
  }

  async getVoterInfo(address) {
    try {
      const voter = await this.contract.methods.voters(address).call();
      // Handle tuple return: (hasVoted, votedCandidateId, timestamp, voterName, cnic, isRegistered, walletAddress, isLoggedIn)
      return {
        isRegistered: voter.isRegistered !== undefined ? voter.isRegistered : voter[5],
        hasVoted: voter.hasVoted !== undefined ? voter.hasVoted : voter[0],
        voterName: voter.voterName || voter[3],
        cnic: voter.cnic || voter[4],
        isLoggedIn: voter.isLoggedIn !== undefined ? voter.isLoggedIn : voter[7]
      };
    } catch (error) {
      console.error('Error getting voter info:', error);
      return {
        isRegistered: false,
        hasVoted: false,
        voterName: '',
        cnic: '',
        isLoggedIn: false
      };
    }
  }

  async isUserLoggedIn(address) {
    try {
      const voter = await this.contract.methods.voters(address).call();
      // isLoggedIn is index 7 in the struct/tuple
      return (voter.isLoggedIn !== undefined ? voter.isLoggedIn : voter[7]) || false;
    } catch (error) {
      console.error('Error checking login status:', error);
      return false;
    }
  }

  async getRegisteredVoterCount() {
    try {
      return Number(await this.contract.methods.registeredVoterCount().call());
    } catch (error) {
      console.error('Error getting registered voter count:', error);
      return 0;
    }
  }

  async registerVoter(name, cnic) {
    const admin = await this.getAdminAddress();
    console.log(`Debug: Account: ${this.account}, Admin: ${admin}`);

    if (this.account.toLowerCase() === admin.toLowerCase()) {
      throw new Error('Admin cannot register as a voter. Please switch to a voter account.');
    }

    // Simulate the transaction first to check for reverts
    try {
      await this.contract.methods.registerVoter(name, cnic).call({ from: this.account });
    } catch (error) {
      console.error("Transaction simulation failed:", error);
      // Extract revert reason if possible
      throw new Error(`Transaction would fail: ${error.message}`);
    }

    return await this.contract.methods.registerVoter(name, cnic).send({
      from: this.account,
      gas: 600000
    });
  }

  async login() {
    return await this.contract.methods.login().send({
      from: this.account,
      gas: 100000
    });
  }

  async logout() {
    return await this.contract.methods.logout().send({
      from: this.account,
      gas: 100000
    });
  }

  getContractAddress() {
    return this.contract ? this.contract.options.address : null;
  }

  listenToVoteEvents(callback) {
    if (!this.contract) {
      console.warn('Contract not initialized, cannot listen to events');
      return;
    }

    try {
      // Listen to VoteCast events
      this.voteEventSubscription = this.contract.events.VoteCast({
        fromBlock: 'latest'
      })
        .on('data', (event) => {
          console.log('Vote event received:', event);
          callback({
            voter: event.returnValues.voter,
            candidateId: event.returnValues.candidateId,
            timestamp: new Date().toISOString(),
            transactionHash: event.transactionHash
          });
        })
        .on('error', (error) => {
          console.error('Error listening to vote events:', error);
        });
    } catch (error) {
      console.error('Error setting up vote event listener:', error);
    }
  }

  removeVoteEventListeners() {
    if (this.voteEventSubscription) {
      this.voteEventSubscription.unsubscribe();
      this.voteEventSubscription = null;
    }
  }

  async resetElection() {
    try {
      const accounts = await this.web3.eth.getAccounts();
      await this.contract.methods.resetElection().send({ from: accounts[0] });
    } catch (error) {
      console.error('Error resetting election:', error);
      throw error;
    }
  }
}

// Create singleton instance
const web3Service = new Web3Service();

export default web3Service;