const fetch = require('node-fetch');

const API_URL = 'http://localhost:5001/api';

// Utilities
// Use timestamp to ensure uniqueness across runs
const ts = Date.now();
const randomWallet = () => '0x' + Array(40).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
const randomCNIC = () => {
    // Generate 13 digits, ensuring no collision with previous fixed values
    return String(Date.now()).slice(-13);
};

const wallet1 = randomWallet();
const wallet2 = randomWallet();
const cnic1 = randomCNIC();

async function test() {
    console.log('--- Testing Error Handling Logic (V2) ---');
    console.log(`Wallet 1: ${wallet1}`);
    console.log(`Wallet 2: ${wallet2}`);
    console.log(`CNIC 1: ${cnic1}\n`);

    try {
        // 1. Initial Registration (Success)
        console.log('1. Attempting initial registration (Should Succeed)...');
        let res = await fetch(`${API_URL}/request-registration`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ walletAddress: wallet1, name: 'User 1', cnic: cnic1 })
        });
        let result = await res.json();
        console.log('Result:', result);

        if (!result.success) {
            console.error('❌ Step 1 Failed! Exiting.');
            return;
        }

        // 2. Duplicate Wallet (Should Fail with WALLET_EXISTS)
        console.log('\n2. Attempting duplicate wallet registration (Should Fail with WALLET_EXISTS)...');
        res = await fetch(`${API_URL}/request-registration`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ walletAddress: wallet1, name: 'User 1 Again', cnic: '9999999999999' })
        });
        result = await res.json();
        console.log('Result:', result);

        if (result.success === false && result.code === 'WALLET_EXISTS') {
            console.log('✅ Success: Correctly identified duplicate wallet.');
        } else {
            console.error('❌ Failure: Expected WALLET_EXISTS, got:', result);
        }

        // 3. Duplicate CNIC (Should Fail with CNIC_EXISTS)
        console.log('\n3. Attempting duplicate CNIC registration (Should Fail with CNIC_EXISTS)...');
        res = await fetch(`${API_URL}/request-registration`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ walletAddress: wallet2, name: 'User 2', cnic: cnic1 })
        });
        result = await res.json();
        console.log('Result:', result);

        if (result.success === false && result.code === 'CNIC_EXISTS') {
            console.log('✅ Success: Correctly identified duplicate CNIC.');
        } else {
            console.error('❌ Failure: Expected CNIC_EXISTS, got:', result);
        }

    } catch (error) {
        console.error('Test Error:', error);
    }
}

test();
