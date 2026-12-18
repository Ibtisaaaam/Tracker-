const { execSync } = require('child_process');
const path = require('path');

function runCommand(command) {
    try {
        console.log(`\n🚀 Running: ${command}`);
        execSync(command, { stdio: 'inherit', cwd: path.join(__dirname, '..') });
    } catch (error) {
        console.error(`❌ Command failed: ${command}`);
        process.exit(1);
    }
}

async function refreshAll() {
    console.log('=================================');
    console.log('🔄 REFRESHING APPLICATION DATA');
    console.log('=================================');

    // 1. Reset Database
    runCommand('node scripts/reset-db.js');

    // 2. Redeploy Contracts (Reset Blockchain State)
    // Assuming 'development' network for local reset
    runCommand('truffle migrate --reset --network development');

    // 3. Initialize Backend
    runCommand('node scripts/init-backend.js');

    console.log('\n=================================');
    console.log('✅ REFRESH COMPLETE');
    console.log('=================================');
}

refreshAll();
