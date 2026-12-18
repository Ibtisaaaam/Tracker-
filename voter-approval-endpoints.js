// ==================== VOTER APPROVAL ENDPOINTS ====================
// ADD THESE ENDPOINTS TO server.js AFTER LINE 249 (after /api/is-admin endpoint)

// Submit registration request
app.post('/api/register-request', async (req, res) => {
    try {
        const { walletAddress, name, cnic } = req.body;

        if (!walletAddress || !name || !cnic) {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields'
            });
        }

        if (!validateWalletAddress(walletAddress)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid wallet address format'
            });
        }

        if (!validateCNIC(cnic)) {
            return res.status(400).json({
                success: false,
                error: 'Invalid CNIC format (must be 13 digits)'
            });
        }

        const normalizedWallet = normalizeAddress(walletAddress);

        if (isMongoConnected()) {
            // Check if already registered
            const existingVoter = await Voter.findOne({
                $or: [
                    { walletAddress: normalizedWallet },
                    { cnic: cnic }
                ]
            });

            if (existingVoter) {
                return res.status(400).json({
                    success: false,
                    error: 'Wallet or CNIC already registered'
                });
            }

            // Check if request already exists
            const existingRequest = await PendingVoter.findOne({
                $or: [
                    { walletAddress: normalizedWallet },
                    { cnic: cnic }
                ]
            });

            if (existingRequest) {
                return res.status(400).json({
                    success: false,
                    error: 'Registration request already submitted'
                });
            }

            // Create pending request
            const pendingVoter = new PendingVoter({
                walletAddress: normalizedWallet,
                name: name.trim(),
                cnic,
                status: 'pending',
                requestedAt: new Date()
            });

            await pendingVoter.save();

            return res.json({
                success: true,
                message: 'Registration request submitted successfully'
            });
        } else {
            // In-memory storage
            if (!memoryStorage.pendingVoters) {
                memoryStorage.pendingVoters = [];
            }

            const exists = memoryStorage.pendingVoters.some(
                v => v.walletAddress === normalizedWallet || v.cnic === cnic
            );

            if (exists) {
                return res.status(400).json({
                    success: false,
                    error: 'Registration request already submitted'
                });
            }

            memoryStorage.pendingVoters.push({
                walletAddress: normalizedWallet,
                name: name.trim(),
                cnic,
                status: 'pending',
                requestedAt: new Date()
            });

            return res.json({
                success: true,
                message: 'Registration request submitted successfully'
            });
        }
    } catch (error) {
        console.error('❌ Register request error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Get registration status
app.get('/api/registration-status/:walletAddress', async (req, res) => {
    try {
        const walletAddress = normalizeAddress(req.params.walletAddress);

        if (!validateWalletAddress(walletAddress)) {
            return res.status(400).json({
                hasRequest: false,
                error: 'Invalid wallet address'
            });
        }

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
                    rejectedAt: pendingVoter.rejectedAt
                });
            }

            return res.json({ hasRequest: false });
        } else {
            const pendingVoter = memoryStorage.pendingVoters?.find(
                v => v.walletAddress === walletAddress
            );

            if (pendingVoter) {
                return res.json({
                    hasRequest: true,
                    ...pendingVoter
                });
            }

            return res.json({ hasRequest: false });
        }
    } catch (error) {
        console.error('❌ Get registration status error:', error);
        res.status(500).json({ hasRequest: false, error: error.message });
    }
});

// Get pending voters
app.get('/api/pending-voters', async (req, res) => {
    try {
        if (isMongoConnected()) {
            const pendingVoters = await PendingVoter.find({ status: 'pending' })
                .sort({ requestedAt: -1 });

            return res.json({
                success: true,
                pendingVoters: pendingVoters.map(v => ({
                    walletAddress: v.walletAddress,
                    name: v.name,
                    cnic: v.cnic,
                    status: v.status,
                    requestedAt: v.requestedAt
                }))
            });
        } else {
            const pendingVoters = (memoryStorage.pendingVoters || [])
                .filter(v => v.status === 'pending');

            return res.json({
                success: true,
                pendingVoters
            });
        }
    } catch (error) {
        console.error('❌ Get pending voters error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Approve voter
app.post('/api/approve-voter', async (req, res) => {
    try {
        const { walletAddress, adminAddress } = req.body;

        if (!walletAddress || !adminAddress) {
            return res.status(400).json({
                success: false,
                error: 'Missing walletAddress or adminAddress'
            });
        }

        const normalizedWallet = normalizeAddress(walletAddress);
        const normalizedAdmin = normalizeAddress(adminAddress);

        // Verify admin
        if (isMongoConnected()) {
            const session = await VotingSession.findOne().sort({ _id: -1 });
            if (!session || session.adminAddress !== normalizedAdmin) {
                return res.status(403).json({
                    success: false,
                    error: 'Only admin can approve voters'
                });
            }
        } else {
            if (memoryStorage.session?.adminAddress !== normalizedAdmin) {
                return res.status(403).json({
                    success: false,
                    error: 'Only admin can approve voters'
                });
            }
        }

        if (isMongoConnected()) {
            const pendingVoter = await PendingVoter.findOne({ walletAddress: normalizedWallet });

            if (!pendingVoter) {
                return res.status(404).json({
                    success: false,
                    error: 'Pending voter not found'
                });
            }

            pendingVoter.status = 'approved';
            pendingVoter.approvedAt = new Date();
            await pendingVoter.save();

            return res.json({
                success: true,
                message: 'Voter approved successfully'
            });
        } else {
            const pendingVoter = memoryStorage.pendingVoters?.find(
                v => v.walletAddress === normalizedWallet
            );

            if (!pendingVoter) {
                return res.status(404).json({
                    success: false,
                    error: 'Pending voter not found'
                });
            }

            pendingVoter.status = 'approved';
            pendingVoter.approvedAt = new Date();

            return res.json({
                success: true,
                message: 'Voter approved successfully'
            });
        }
    } catch (error) {
        console.error('❌ Approve voter error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Reject voter
app.post('/api/reject-voter', async (req, res) => {
    try {
        const { walletAddress, adminAddress } = req.body;

        if (!walletAddress || !adminAddress) {
            return res.status(400).json({
                success: false,
                error: 'Missing walletAddress or adminAddress'
            });
        }

        const normalizedWallet = normalizeAddress(walletAddress);
        const normalizedAdmin = normalizeAddress(adminAddress);

        // Verify admin
        if (isMongoConnected()) {
            const session = await VotingSession.findOne().sort({ _id: -1 });
            if (!session || session.adminAddress !== normalizedAdmin) {
                return res.status(403).json({
                    success: false,
                    error: 'Only admin can reject voters'
                });
            }
        } else {
            if (memoryStorage.session?.adminAddress !== normalizedAdmin) {
                return res.status(403).json({
                    success: false,
                    error: 'Only admin can reject voters'
                });
            }
        }

        if (isMongoConnected()) {
            const pendingVoter = await PendingVoter.findOne({ walletAddress: normalizedWallet });

            if (!pendingVoter) {
                return res.status(404).json({
                    success: false,
                    error: 'Pending voter not found'
                });
            }

            pendingVoter.status = 'rejected';
            pendingVoter.rejectedAt = new Date();
            await pendingVoter.save();

            return res.json({
                success: true,
                message: 'Voter rejected'
            });
        } else {
            const pendingVoter = memoryStorage.pendingVoters?.find(
                v => v.walletAddress === normalizedWallet
            );

            if (!pendingVoter) {
                return res.status(404).json({
                    success: false,
                    error: 'Pending voter not found'
                });
            }

            pendingVoter.status = 'rejected';
            pendingVoter.rejectedAt = new Date();

            return res.json({
                success: true,
                message: 'Voter rejected'
            });
        }
    } catch (error) {
        console.error('❌ Reject voter error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});
