const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
const multer = require('multer');

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Multer Storage Configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, 'uploads');
    const fs = require('fs');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage });

// Image Upload Endpoint
app.post('/api/upload', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, imageUrl });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// MongoDB Connection
const MONGODB_URI = 'mongodb://localhost:27017/voting-dapp';
let mongoConnected = false;

const connectDB = async () => {
  try {
    await mongoose.connect(MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ MongoDB Connected');
    return true;
  } catch (error) {
    console.warn('⚠️ MongoDB Connection Failed - Falling back to In-Memory Storage');
    console.warn('Error:', error.message);
    return false;
  }
};

const isMongoConnected = () => mongoConnected && mongoose.connection.readyState === 1;

// Schemas
const VoterSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  cnic: { type: String, required: true, unique: true },
  registeredAt: { type: Date, default: Date.now },
  hasVoted: { type: Boolean, default: false },
  votedCandidateId: { type: Number, default: null },
  votedAt: { type: Date, default: null },
  transactionHash: { type: String, default: null },
  registrationTransactionHash: { type: String, default: null }
});

const CandidateSchema = new mongoose.Schema({
  candidateId: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  party: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  voteCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  addedAt: { type: Date, default: Date.now }
});

const PendingVoterSchema = new mongoose.Schema({
  walletAddress: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  cnic: { type: String, required: true, unique: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  requestedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date, default: null },
  rejectedAt: { type: Date, default: null }
});

const VotingSessionSchema = new mongoose.Schema({
  adminAddress: { type: String, required: true },
  votingActive: { type: Boolean, default: false },
  totalVotes: { type: Number, default: 0 },
  startedAt: { type: Date, default: Date.now }
});

// Models
const Voter = mongoose.model('Voter', VoterSchema);
const Candidate = mongoose.model('Candidate', CandidateSchema);
const PendingVoter = mongoose.model('PendingVoter', PendingVoterSchema);
const VotingSession = mongoose.model('VotingSession', VotingSessionSchema);

// In-Memory Storage
const memoryStorage = {
  voters: [],
  candidates: [],
  pendingVoters: [],
  session: null
};

// Helper Functions
const normalizeAddress = (address) => {
  if (!address) return '';
  return address.toLowerCase().trim();
};

const addressesMatch = (addr1, addr2) => {
  return normalizeAddress(addr1) === normalizeAddress(addr2);
};

const validateWalletAddress = (address) => {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
};

const validateCNIC = (cnic) => {
  return /^\d{13}$/.test(cnic.replace(/-/g, ''));
};

// API Routes

// Initialize Voting Session
app.post('/api/init-session', async (req, res) => {
  try {
    const { adminAddress } = req.body;
    const normalizedAdmin = normalizeAddress(adminAddress);

    console.log('🔐 Initializing session for admin:', adminAddress);

    if (isMongoConnected()) {
      // Check if session already exists
      let session = await VotingSession.findOne().sort({ _id: -1 });
      if (session) {
        console.log('📝 Updating existing session');
        session.adminAddress = normalizedAdmin;
        session.votingActive = true;
        await session.save();
      } else {
        console.log('✨ Creating new session');
        session = new VotingSession({
          adminAddress: normalizedAdmin,
          votingActive: true
        });
        await session.save();
      }
      console.log('✅ Session saved:', session.adminAddress);
    } else {
      memoryStorage.session = {
        adminAddress: normalizedAdmin,
        votingActive: true,
        totalVotes: 0,
        startedAt: new Date()
      };
      console.log('✅ Memory session created:', memoryStorage.session.adminAddress);
    }
    res.json({ success: true, message: 'Session initialized' });
  } catch (error) {
    console.error('❌ Session init error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Current Session (for debugging)
app.get('/api/session', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const session = await VotingSession.findOne().sort({ _id: -1 });
      return res.json({ success: true, session });
    } else {
      return res.json({ success: true, session: memoryStorage.session });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Request Voter Registration
app.post('/api/request-registration', async (req, res) => {
  try {
    const { walletAddress, name, cnic } = req.body;
    const normalizedWallet = normalizeAddress(walletAddress);

    if (!validateWalletAddress(normalizedWallet) || !validateCNIC(cnic)) {
      return res.status(400).json({ success: false, error: 'Invalid data format' });
    }

    if (isMongoConnected()) {
      // Check if wallet already requested
      const walletExists = await PendingVoter.findOne({ walletAddress: normalizedWallet });
      if (walletExists) {
        return res.status(400).json({
          success: false,
          error: 'Registration request already submitted for this wallet',
          code: 'WALLET_EXISTS'
        });
      }

      // Check if CNIC already requested
      const cnicExists = await PendingVoter.findOne({ cnic });
      if (cnicExists) {
        return res.status(400).json({
          success: false,
          error: 'CNIC is already in use by another wallet request',
          code: 'CNIC_EXISTS'
        });
      }

      const pendingVoter = new PendingVoter({ walletAddress: normalizedWallet, name, cnic });
      await pendingVoter.save();
    } else {
      // Check if wallet already requested
      const walletExists = memoryStorage.pendingVoters.some(v =>
        addressesMatch(v.walletAddress, normalizedWallet)
      );
      if (walletExists) {
        return res.status(400).json({
          success: false,
          error: 'Registration request already submitted for this wallet',
          code: 'WALLET_EXISTS'
        });
      }

      // Check if CNIC already requested
      const cnicExists = memoryStorage.pendingVoters.some(v => v.cnic === cnic);
      if (cnicExists) {
        return res.status(400).json({
          success: false,
          error: 'CNIC is already in use by another wallet request',
          code: 'CNIC_EXISTS'
        });
      }

      memoryStorage.pendingVoters.push({
        walletAddress: normalizedWallet,
        name,
        cnic,
        status: 'pending',
        requestedAt: new Date()
      });
    }
    return res.json({ success: true, message: 'Registration request submitted' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Registration Status
app.get('/api/registration-status/:walletAddress', async (req, res) => {
  try {
    const walletAddress = normalizeAddress(req.params.walletAddress);

    if (isMongoConnected()) {
      const pendingVoter = await PendingVoter.findOne({ walletAddress });
      if (pendingVoter) {
        return res.json({
          hasRequest: true,
          status: pendingVoter.status,
          name: pendingVoter.name,
          cnic: pendingVoter.cnic,
          requestedAt: pendingVoter.requestedAt,
          approvedAt: pendingVoter.approvedAt,
          rejectedAt: pendingVoter.rejectedAt,
          request: {
            name: pendingVoter.name,
            cnic: pendingVoter.cnic
          }
        });
      }
      return res.json({ hasRequest: false });
    } else {
      const pendingVoter = memoryStorage.pendingVoters.find(v =>
        addressesMatch(v.walletAddress, walletAddress)
      );
      if (pendingVoter) {
        return res.json({
          hasRequest: true,
          ...pendingVoter,
          request: {
            name: pendingVoter.name,
            cnic: pendingVoter.cnic
          }
        });
      }
      return res.json({ hasRequest: false });
    }
  } catch (error) {
    res.status(500).json({ hasRequest: false, error: error.message });
  }
});

// Get Pending Voters
app.get('/api/pending-voters', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const pending = await PendingVoter.find({ status: 'pending' }).sort({ requestedAt: -1 });
      return res.json({ success: true, pendingVoters: pending });
    } else {
      const pending = memoryStorage.pendingVoters.filter(v => v.status === 'pending');
      return res.json({ success: true, pendingVoters: pending });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Approve Voter
app.post('/api/approve-voter', async (req, res) => {
  try {
    const { walletAddress, adminAddress } = req.body;
    const normalizedWallet = normalizeAddress(walletAddress);
    const normalizedAdmin = normalizeAddress(adminAddress);

    console.log('🔍 Approve request - Admin:', adminAddress);
    console.log('🔍 Voter wallet:', walletAddress);

    // Verify Admin
    if (isMongoConnected()) {
      const session = await VotingSession.findOne().sort({ _id: -1 });
      console.log('📊 Current session admin:', session?.adminAddress);
      console.log('📊 Request admin:', normalizedAdmin);

      if (!session) {
        return res.status(403).json({ success: false, error: 'No active session found' });
      }

      if (!addressesMatch(session.adminAddress, normalizedAdmin)) {
        return res.status(403).json({
          success: false,
          error: 'Only admin can approve',
          debug: {
            sessionAdmin: session.adminAddress,
            requestAdmin: normalizedAdmin
          }
        });
      }

      const pending = await PendingVoter.findOne({ walletAddress: normalizedWallet });
      if (!pending) return res.status(404).json({ success: false, error: 'Request not found' });

      pending.status = 'approved';
      pending.approvedAt = new Date();
      await pending.save();
      console.log('✅ Voter approved in MongoDB');
    } else {
      console.log('📊 Memory session admin:', memoryStorage.session?.adminAddress);
      console.log('📊 Request admin:', normalizedAdmin);

      if (!memoryStorage.session) {
        return res.status(403).json({ success: false, error: 'No active session found' });
      }

      if (!addressesMatch(memoryStorage.session.adminAddress, normalizedAdmin)) {
        return res.status(403).json({
          success: false,
          error: 'Only admin can approve',
          debug: {
            sessionAdmin: memoryStorage.session.adminAddress,
            requestAdmin: normalizedAdmin
          }
        });
      }

      const pending = memoryStorage.pendingVoters.find(v =>
        addressesMatch(v.walletAddress, normalizedWallet)
      );
      if (!pending) return res.status(404).json({ success: false, error: 'Request not found' });

      pending.status = 'approved';
      pending.approvedAt = new Date();
      console.log('✅ Voter approved in memory');
    }

    return res.json({ success: true, message: 'Voter approved' });
  } catch (error) {
    console.error('❌ Approve error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Reject Voter
app.post('/api/reject-voter', async (req, res) => {
  try {
    const { walletAddress, adminAddress } = req.body;
    const normalizedWallet = normalizeAddress(walletAddress);
    const normalizedAdmin = normalizeAddress(adminAddress);

    // Verify Admin
    if (isMongoConnected()) {
      const session = await VotingSession.findOne().sort({ _id: -1 });
      if (!session || !addressesMatch(session.adminAddress, normalizedAdmin)) {
        return res.status(403).json({ success: false, error: 'Only admin can reject' });
      }

      const pending = await PendingVoter.findOne({ walletAddress: normalizedWallet });
      if (!pending) return res.status(404).json({ success: false, error: 'Request not found' });

      pending.status = 'rejected';
      pending.rejectedAt = new Date();
      await pending.save();
    } else {
      if (!memoryStorage.session || !addressesMatch(memoryStorage.session.adminAddress, normalizedAdmin)) {
        return res.status(403).json({ success: false, error: 'Only admin can reject' });
      }

      const pending = memoryStorage.pendingVoters.find(v =>
        addressesMatch(v.walletAddress, normalizedWallet)
      );
      if (!pending) return res.status(404).json({ success: false, error: 'Request not found' });

      pending.status = 'rejected';
      pending.rejectedAt = new Date();
    }

    return res.json({ success: true, message: 'Voter rejected' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get All Voters
app.get('/api/voters', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const voters = await Voter.find({}).sort({ registeredAt: -1 });
      return res.json({ success: true, voters });
    } else {
      return res.json({ success: true, voters: memoryStorage.voters });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Register Voter (Finalize)
app.post('/api/register-voter', async (req, res) => {
  try {
    const { walletAddress, name, cnic, registrationTransactionHash } = req.body;
    const normalizedWallet = normalizeAddress(walletAddress);

    if (!validateWalletAddress(normalizedWallet) || !validateCNIC(cnic)) {
      return res.status(400).json({ success: false, error: 'Invalid data' });
    }

    if (isMongoConnected()) {
      const exists = await Voter.findOne({ $or: [{ walletAddress: normalizedWallet }, { cnic }] });
      if (exists) return res.status(400).json({ success: false, error: 'Already registered' });

      const voter = new Voter({
        walletAddress: normalizedWallet,
        name,
        cnic,
        registrationTransactionHash
      });
      await voter.save();
    } else {
      const exists = memoryStorage.voters.some(v =>
        addressesMatch(v.walletAddress, normalizedWallet) || v.cnic === cnic
      );
      if (exists) return res.status(400).json({ success: false, error: 'Already registered' });

      memoryStorage.voters.push({
        walletAddress: normalizedWallet,
        name,
        cnic,
        registrationTransactionHash,
        registeredAt: new Date(),
        hasVoted: false
      });
    }
    return res.json({ success: true, message: 'Voter registered' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Record Vote
app.post('/api/record-vote', async (req, res) => {
  try {
    const { walletAddress, candidateId, transactionHash } = req.body;
    const normalizedWallet = normalizeAddress(walletAddress);

    if (isMongoConnected()) {
      const voter = await Voter.findOne({ walletAddress: normalizedWallet });
      if (!voter) return res.status(404).json({ success: false, error: 'Voter not found' });
      if (voter.hasVoted) return res.status(400).json({ success: false, error: 'Already voted' });

      voter.hasVoted = true;
      voter.votedCandidateId = candidateId;
      voter.votedAt = new Date();
      voter.transactionHash = transactionHash;
      await voter.save();

      await Candidate.findOneAndUpdate({ candidateId }, { $inc: { voteCount: 1 } }, { upsert: true });
      await VotingSession.findOneAndUpdate({ votingActive: true }, { $inc: { totalVotes: 1 } });
    } else {
      const voter = memoryStorage.voters.find(v => addressesMatch(v.walletAddress, normalizedWallet));
      if (!voter) return res.status(404).json({ success: false, error: 'Voter not found' });
      if (voter.hasVoted) return res.status(400).json({ success: false, error: 'Already voted' });

      voter.hasVoted = true;
      voter.votedCandidateId = candidateId;
      voter.votedAt = new Date();
      voter.transactionHash = transactionHash;

      const candidate = memoryStorage.candidates.find(c => c.candidateId === candidateId);
      if (candidate) candidate.voteCount++;
      else memoryStorage.candidates.push({ candidateId, voteCount: 1, addedAt: new Date(), isActive: true });

      if (memoryStorage.session) memoryStorage.session.totalVotes++;
    }
    return res.json({ success: true, message: 'Vote recorded' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Add Candidate
app.post('/api/add-candidate', async (req, res) => {
  try {
    const { candidateId, name, party, imageUrl } = req.body;

    if (isMongoConnected()) {
      await Candidate.findOneAndUpdate(
        { candidateId },
        { name, party, imageUrl, isActive: true },
        { upsert: true, new: true }
      );
    } else {
      const candidate = memoryStorage.candidates.find(c => c.candidateId === candidateId);
      if (candidate) {
        candidate.name = name;
        candidate.party = party;
        candidate.imageUrl = imageUrl;
        candidate.isActive = true;
      } else {
        memoryStorage.candidates.push({
          candidateId,
          name,
          party,
          imageUrl,
          voteCount: 0,
          isActive: true,
          addedAt: new Date()
        });
      }
    }
    return res.json({ success: true, message: 'Candidate added/updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Remove Candidate (Soft Delete)
app.post('/api/remove-candidate', async (req, res) => {
  try {
    const { candidateId } = req.body;

    if (isMongoConnected()) {
      await Candidate.findOneAndUpdate({ candidateId }, { isActive: false });
    } else {
      const candidate = memoryStorage.candidates.find(c => c.candidateId === candidateId);
      if (candidate) candidate.isActive = false;
    }
    return res.json({ success: true, message: 'Candidate removed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Reset Data Endpoint
app.post('/api/reset-data', async (req, res) => {
  try {
    const { adminAddress } = req.body;
    if (!adminAddress) return res.status(403).json({ success: false, error: 'Admin address required' });

    if (isMongoConnected()) {
      await PendingVoter.deleteMany({});
      await Voter.deleteMany({});
      await Candidate.deleteMany({});
      await VotingSession.deleteMany({});
      console.log('🗑️ MongoDB data cleared');
    } else {
      memoryStorage.pendingVoters = [];
      memoryStorage.voters = [];
      memoryStorage.candidates = [];
      memoryStorage.session = null;
      console.log('🗑️ Memory storage cleared');
    }
    res.json({ success: true, message: 'Data reset successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Candidates
app.get('/api/candidates', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const allCandidates = await Candidate.find({});
      return res.json({ success: true, candidates: allCandidates });
    } else {
      return res.json({ success: true, candidates: memoryStorage.candidates });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get Stats
app.get('/api/stats', async (req, res) => {
  try {
    if (isMongoConnected()) {
      const session = await VotingSession.findOne({ votingActive: true });
      return res.json({ totalVotes: session ? session.totalVotes : 0 });
    } else {
      return res.json({ totalVotes: memoryStorage.session ? memoryStorage.session.totalVotes : 0 });
    }
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start Server
const PORT = process.env.PORT || 5001;
app.listen(PORT, async () => {
  console.log(`🚀 Server running on port ${PORT}`);
  mongoConnected = await connectDB();
  console.log(`📦 Storage Mode: ${mongoConnected ? 'MongoDB' : 'In-Memory'}`);
  console.log(`🔌 API Endpoints available at http://localhost:${PORT}/api`);
});