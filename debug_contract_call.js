const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

async function debugCall() {
    const configPath = path.join(__dirname, 'src', 'config.json');
    const votingPath = path.join(__dirname, 'public', 'Voting.json');

    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    const votingArtifact = JSON.parse(fs.readFileSync(votingPath, 'utf8'));

    const web3 = new Web3(config.rpcUrl || 'http://127.0.0.1:8545');
    const address = config.contractAddress;

    console.log(`Connecting to ${config.rpcUrl}`);
    console.log(`Contract Address: ${address}`);

    const contract = new web3.eth.Contract(votingArtifact.abi, address);

    try {
        console.log('Attempting to call admin()...');
        const admin = await contract.methods.admin().call();
        console.log(`✅ Success! Admin is: ${admin}`);
    } catch (error) {
        console.error('❌ Call failed!');
        console.error('Error Name:', error.name);
        console.error('Error Message:', error.message);
        if (error.data) console.error('Error Data:', error.data);
    }
}

debugCall();
