const fs = require('fs');
const path = require('path');

const votingPath = path.join(__dirname, 'public', 'Voting.json');
const voting = JSON.parse(fs.readFileSync(votingPath, 'utf8'));

console.log('Network 1337 Address:', voting.networks['1337']?.address);
