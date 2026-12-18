const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

async function verify() {
    console.log('🔍 Starting connection verification...');

    // 1. Read Config
    const configPath = path.join(__dirname, 'public', 'config.json');
    if (!fs.existsSync(configPath)) {
        console.error('❌ public/config.json not found!');
        return;
    }
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    console.log('📄 Config:', config);

    // 2. Test Multiple Endpoints
    const endpoints = [
        'http://127.0.0.1:8545',
        'http://127.0.0.1:7545',
        'http://localhost:8545',
        'http://localhost:7545'
    ];

    let connectedWeb3 = null;
    let connectedEndpoint = '';

    for (const endpoint of endpoints) {
        console.log(`\nTesting ${endpoint}...`);
        const web3 = new Web3(endpoint);
        try {
            const isListening = await web3.eth.net.isListening();
            console.log(`✅ SUCCESS! Blockchain is running at ${endpoint}`);
            connectedWeb3 = web3;
            connectedEndpoint = endpoint;
            break;
        } catch (e) {
            console.log(`❌ Failed to connect to ${endpoint}`);
        }
    }

    if (!connectedWeb3) {
        console.error('\n❌ Could not connect to ANY blockchain provider.');
        console.error('👉 Please ensure Ganache is running.');
        return;
    }

    // 3. Check Network ID
    try {
        const netId = await connectedWeb3.eth.net.getId();
        console.log(`🌐 Network ID: ${netId}`);
        if (netId != config.networkId) {
            console.error(`❌ Network ID mismatch! Config: ${config.networkId}, Actual: ${netId}`);
            console.log(`👉 Update config.json to use Network ID: ${netId}`);
        } else {
            console.log('✅ Network ID matches.');
        }
    } catch (e) {
        console.error('❌ Error getting network ID:', e.message);
    }

    // 4. Check Contract Code
    try {
        const code = await connectedWeb3.eth.getCode(config.contractAddress);
        if (code === '0x') {
            console.error(`❌ No contract code found at ${config.contractAddress}`);
            console.error('👉 The contract is NOT deployed at this address on this network.');
            console.error('👉 Solution: Run "truffle migrate --reset" and update config.json with the new address.');
        } else {
            console.log('✅ Contract code found at address.');
        }
    } catch (e) {
        console.error('❌ Error checking contract code:', e.message);
    }
}

verify();
