const { Web3 } = require('web3');
const fs = require('fs');
const path = require('path');

async function checkCode() {
    const configPath = path.join(__dirname, 'src', 'config.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

    const web3 = new Web3(config.rpcUrl || 'http://127.0.0.1:8545');
    const address = config.contractAddress;

    console.log(`Checking code at ${address} on ${config.rpcUrl}...`);

    try {
        const code = await web3.eth.getCode(address);
        if (code === '0x' || code === '0x0') {
            console.log('FAIL: No code found at address. Contract is NOT deployed here.');
        } else {
            console.log(`SUCCESS: Code found! Length: ${code.length} chars.`);
        }
    } catch (error) {
        console.error('Error connecting to provider:', error.message);
    }
}

checkCode();
