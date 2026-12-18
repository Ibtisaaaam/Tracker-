const fs = require('fs');
const path = require('path');

async function initBackend() {
    try {
        console.log('🔄 Initializing backend session...');

        const deploymentPath = path.join(__dirname, '../deployment-info.json');
        if (!fs.existsSync(deploymentPath)) {
            throw new Error('deployment-info.json not found. Run migration first.');
        }

        const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
        const { contractAddress, admin, network } = deploymentInfo;

        if (!contractAddress || !admin) {
            throw new Error('Invalid deployment info');
        }

        const API_URL = 'http://localhost:5001/api';

        // Using fetch (requires node 18+)
        const response = await fetch(`${API_URL}/init-session`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contractAddress,
                adminAddress: admin,
                network
            })
        });

        const data = await response.json();

        if (data.success) {
            console.log('✅ Backend session initialized successfully');
            console.log('   Contract:', contractAddress);
            console.log('   Admin:', admin);

            // Add Candidates
            console.log('\n📝 Adding Candidates to Backend...');
            const candidates = [
                {
                    candidateId: 1,
                    name: "Imran Khan",
                    description: "Pakistan Tehreek-e-Insaf (PTI) - Focus on anti-corruption, youth empowerment, and national sovereignty"
                },
                {
                    candidateId: 2,
                    name: "Nawaz Sharif",
                    description: "Pakistan Muslim League-Nawaz (PML-N) - Infrastructure development, economic growth, and trade relations"
                },
                {
                    candidateId: 3,
                    name: "Asif Ali Zardari",
                    description: "Pakistan Peoples Party (PPP) - Democracy, provincial autonomy, and social welfare programs"
                }
            ];

            for (const candidate of candidates) {
                const candResponse = await fetch(`${API_URL}/add-candidate`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(candidate)
                });
                const candData = await candResponse.json();
                if (candData.success) {
                    console.log(`   ✓ Added: ${candidate.name}`);
                } else {
                    console.error(`   ❌ Failed to add ${candidate.name}:`, candData.error);
                }
            }

        } else {
            console.error('❌ Failed to initialize backend:', data.error);
            process.exit(1);
        }

    } catch (error) {
        console.error('❌ Error initializing backend:', error.message);
        process.exit(1);
    }
}

initBackend();
