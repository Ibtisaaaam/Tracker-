const hre = require("hardhat");

async function main() {
  console.log("Deploying Voting Contract...");

  // Get the contract factory
  const Voting = await hre.ethers.getContractFactory("Voting");
  
  // Deploy the contract
  const voting = await Voting.deploy();
  await voting.waitForDeployment();

  const votingAddress = await voting.getAddress();
  console.log(`Voting contract deployed to: ${votingAddress}`);

  // Add some initial candidates
  console.log("\nAdding initial candidates...");
  
  const tx1 = await voting.addCandidate(
    "Candidate A",
    "Focus on education and healthcare"
  );
  await tx1.wait();
  console.log("✓ Candidate A added");

  const tx2 = await voting.addCandidate(
    "Candidate B",
    "Economic development and job creation"
  );
  await tx2.wait();
  console.log("✓ Candidate B added");

  const tx3 = await voting.addCandidate(
    "Candidate C",
    "Environmental sustainability and clean energy"
  );
  await tx3.wait();
  console.log("✓ Candidate C added");

  // Start voting
  console.log("\nStarting voting...");
  const tx4 = await voting.startVoting();
  await tx4.wait();
  console.log("✓ Voting started");

  console.log("\n=================================");
  console.log("Deployment Summary:");
  console.log("=================================");
  console.log(`Contract Address: ${votingAddress}`);
  console.log(`Network: ${hre.network.name}`);
  console.log(`Total Candidates: 3`);
  console.log(`Voting Status: Active`);
  console.log("=================================");

  // Save deployment info
  const fs = require("fs");
  const deploymentInfo = {
    contractAddress: votingAddress,
    network: hre.network.name,
    deployedAt: new Date().toISOString(),
    candidates: [
      { id: 1, name: "Candidate A" },
      { id: 2, name: "Candidate B" },
      { id: 3, name: "Candidate C" }
    ]
  };

  fs.writeFileSync(
    "./deployment-info.json",
    JSON.stringify(deploymentInfo, null, 2)
  );
  console.log("\n✓ Deployment info saved to deployment-info.json");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });