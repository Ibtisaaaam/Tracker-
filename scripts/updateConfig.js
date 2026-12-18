const fs = require('fs');
const path = require('path');

const buildPath = path.join(__dirname, '../build/contracts/Voting.json');
const configPath = path.join(__dirname, '../public/config.json');

try {
    // Read Voting.json
    if (!fs.existsSync(buildPath)) {
        console.error('❌ Error: build/contracts/Voting.json not found. Run truffle migrate first.');
        process.exit(1);
    }

    const votingArtifact = JSON.parse(fs.readFileSync(buildPath, 'utf8'));
    const networkId = '1337'; // Ganache network ID
    const deployment = votingArtifact.networks[networkId];

    if (!deployment) {
        console.error(`❌ Error: Contract not deployed to network ${networkId}.`);
        process.exit(1);
    }

    const newAddress = deployment.address;
    console.log(`📄 Found deployed contract at: ${newAddress}`);

    // Read config.json
    let config = {};
    if (fs.existsSync(configPath)) {
        config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }

    // Update config
    config.contractAddress = newAddress;
    config.networkId = parseInt(networkId);

    // Write config.json
    // Write config.json
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    console.log('✅ public/config.json updated successfully!');

    // Copy Voting.json to public folder for runtime fetch
    const publicDir = path.join(__dirname, '../public');
    if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
    }
    const publicArtifactPath = path.join(publicDir, 'Voting.json');
    fs.copyFileSync(buildPath, publicArtifactPath);
    console.log('✅ public/Voting.json updated successfully!');

} catch (error) {
    console.error('❌ Error updating config:', error);
    process.exit(1);
}
