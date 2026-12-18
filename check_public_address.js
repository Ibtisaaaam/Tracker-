const fs = require('fs');
const path = require('path');

const votingPath = path.join(__dirname, 'public', 'Voting.json');

try {
  const voting = JSON.parse(fs.readFileSync(votingPath, 'utf8'));
  console.log('Public Artifact Address:', voting.networks['1337']?.address);
} catch (error) {
  console.error('Error reading public artifact:', error.message);
}
