const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

async function verify() {
    const configPath = path.join(__dirname, '..', 'src', 'config.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

    console.log(`Checking configuration:`);
    console.log(`RPC URL: ${config.rpcUrl}`);
    console.log(`Contract Address: ${config.contractAddress}`);

    // Use 127.0.0.1 to avoid IPv6 issues
    const rpcUrl = config.rpcUrl.replace('localhost', '127.0.0.1');
    console.log(`RPC URL (Resolved): ${rpcUrl}`);

    const web3 = new Web3(rpcUrl);

    try {
        const code = await web3.eth.getCode(config.contractAddress);
        if (code === '0x') {
            console.log('❌ NO CONTRACT found at this address!');
            return;
        } else {
            console.log('✅ Contract CODE FOUND at this address.');
            console.log(`Code length: ${code.length}`);
        }

        const netId = await web3.eth.net.getId();
        console.log(`Network ID: ${netId}`);

        if (netId != config.networkId) {
            console.log(`⚠️ Network ID Mismatch! Config: ${config.networkId}, Actual: ${netId}`);
        }

        // Load ABI
        const artifactPath = path.join(__dirname, '..', 'build', 'contracts', 'Voting.json');
        if (!fs.existsSync(artifactPath)) {
            console.log('❌ Artifact not found at ' + artifactPath);
            return;
        }
        const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));

        console.log('Initializing contract...');
        const contract = new web3.eth.Contract(artifact.abi, config.contractAddress);

        console.log('Testing getCandidateCount()...');
        const count = await contract.methods.getCandidateCount().call();
        console.log(`✅ Candidate Count: ${count}`);

        if (count > 0) {
            console.log('Testing candidates(1)...');
            const candidate = await contract.methods.candidates(1).call();
            console.log(`✅ Candidate 1: ${candidate.name}`);
        }

        console.log('Testing admin()...');
        const admin = await contract.methods.admin().call();
        console.log(`✅ Admin: ${admin}`);

        console.log('Testing votingActive()...');
        const active = await contract.methods.votingActive().call();
        console.log(`✅ Voting Active: ${active}`);

        console.log('Testing totalVotes()...');
        const totalVotes = await contract.methods.totalVotes().call();
        console.log(`✅ Total Votes: ${totalVotes}`);

        console.log('Testing registeredVoterCount()...');
        const voterCount = await contract.methods.registeredVoterCount().call();
        console.log(`✅ Registered Voter Count: ${voterCount}`);

        console.log('Testing voters(admin)...');
        // Admin address from config or deployment info
        const adminAddr = '0x488a8898110A54960945Dbe4ddF31e234C530983';
        const voter = await contract.methods.voters(adminAddr).call();
        console.log(`✅ Voter (Admin): Registered=${voter.isRegistered}, Name=${voter.voterName}`);

    } catch (error) {
        console.error('❌ Verification Failed:', error.message);
        if (error.message.includes('Parameter decoding error')) {
            console.error('CRITICAL: This confirms ABI mismatch or invalid return data.');
        }
    }
}

verify();
