const Web3 = require("web3");
const fs = require("fs");

// Ganache CLI par connect ho rahe hain
const web3 = new Web3("http://127.0.0.1:8545");

// ABI aur address import karo
const contractABI = JSON.parse(fs.readFileSync("./build/contracts/Voting.json")).abi;
const contractAddress = "0x65Cacc330Ad61De13177Be48678C7F23637d466C";

const contract = new web3.eth.Contract(contractABI, contractAddress);

async function main() {
  const accounts = await web3.eth.getAccounts();
  console.log("Connected Account:", accounts[0]);

  // Example: Candidate add karna
  await contract.methods.addCandidate("Alice").send({ from: accounts[0] });
  await contract.methods.addCandidate("Bob").send({ from: accounts[0] });

  const candidates = await contract.methods.getCandidates().call();
  console.log("Candidates:", candidates);
}

main();
