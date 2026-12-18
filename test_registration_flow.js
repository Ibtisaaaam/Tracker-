const fetch = require('node-fetch');

const API_URL = 'http://localhost:5001/api';

// Generate random wallet and CNIC
const randomWallet = '0x' + Array(40).fill(0).map(() => Math.floor(Math.random() * 16).toString(16)).join('');
const randomCNIC = Array(13).fill(0).map(() => Math.floor(Math.random() * 10)).join(''); // Use join('') instead of toString('')
const name = 'Test User';

async function test() {
    try {
        console.log(`Testing Registration Flow with:`);
        console.log(`Wallet: ${randomWallet}`);
        console.log(`CNIC: ${randomCNIC}`);

        // 1. Check initial status
        console.log('\n1. Checking initial status...');
        let res = await fetch(`${API_URL}/registration-status/${randomWallet}`);
        let status = await res.json();
        console.log('Initial Status:', status);

        if (status.hasRequest) {
            console.error('⚠️ Random wallet already has request? This should not happen.');
            return;
        }

        // 2. Submit request
        console.log('\n2. Submitting registration request...');
        res = await fetch(`${API_URL}/request-registration`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                walletAddress: randomWallet,
                name,
                cnic: randomCNIC
            })
        });
        const result = await res.json();
        console.log('Submission Result:', result);

        if (!result.success) {
            console.error('❌ Submission failed:', result.error);
            return;
        }

        // 3. Check status again
        console.log('\n3. Checking status after submission...');
        res = await fetch(`${API_URL}/registration-status/${randomWallet}`);
        status = await res.json();
        console.log('Status after submission:', status);

        if (status.hasRequest && status.request.name === name) {
            if (status.status === 'pending') {
                console.log('✅ SUCCESS: Pending state verified.');
            } else {
                console.error(`❌ FAILURE: Status is ${status.status}, expected pending.`);
            }
        } else {
            console.error('❌ FAILURE: Pending state NOT found or data mismatch.');
        }

    } catch (error) {
        console.error('❌ Test execution error:', error);
    }
}

test();
