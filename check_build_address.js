const fs = require('fs');
const path = require('path');

const votingPath = path.join(__dirname, 'build', 'contracts', 'Voting.json');
const voting = JSON.parse(fs.readFileSync(votingPath, 'utf8'));

console.log('Build Artifact Address:', voting.networks['1337']?.address);
