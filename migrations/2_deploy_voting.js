const Voting = artifacts.require("Voting");
const fs = require("fs");
const path = require("path");

module.exports = async function (deployer, network, accounts) {
  console.log("\n=================================");
  console.log("🗳️  Deploying Voting Contract");
  console.log("=================================\n");

  const adminAccount = accounts[0];
  console.log(`Network: ${network}`);
  console.log(`Admin Account: ${adminAccount}\n`);

  // Deploy contract
  await deployer.deploy(Voting);
  const votingInstance = await Voting.deployed();

  console.log(`✅ Contract deployed at: ${votingInstance.address}\n`);

  // Add Pakistani Political Candidates
  console.log("📝 Adding Pakistani Political Candidates...");

  try {
    await votingInstance.addCandidate(
      "Imran Khan",
      "PTI - Pakistan Tehreek-e-Insaf"
    );
    console.log("   ✓ Imran Khan (PTI) added");

    await votingInstance.addCandidate(
      "Nawaz Sharif",
      "PML-N - Pakistan Muslim League (Nawaz)"
    );
    console.log("   ✓ Nawaz Sharif (PML-N) added");

    await votingInstance.addCandidate(
      "Asif Ali Zardari",
      "PPP - Pakistan Peoples Party"
    );
    console.log("   ✓ Asif Ali Zardari (PPP) added");

    // Start voting
    console.log("\n🚀 Starting voting...");
    await votingInstance.startVoting();
    console.log("   ✓ Voting started\n");

    // Get deployment summary
    const totalCandidates = await votingInstance.getCandidateCount();
    const votingActive = await votingInstance.votingActive();

    console.log("=================================");
    console.log("📊 Deployment Summary");
    console.log("=================================");
    console.log(`Contract Address: ${votingInstance.address}`);
    console.log(`Network: ${network}`);
    console.log(`Admin: ${adminAccount}`);
    console.log(`Total Candidates: ${totalCandidates.toString()}`);
    console.log(`Voting Active: ${votingActive}`);
    console.log("=================================\n");

    // Save deployment info to JSON file
    const deploymentInfo = {
      contractAddress: votingInstance.address,
      network: network,
      networkId: await web3.eth.net.getId(),
      admin: adminAccount,
      deployedAt: new Date().toISOString(),
      votingActive: votingActive,
      totalCandidates: totalCandidates.toString(),
      candidates: [
        { id: 1, name: "Imran Khan", party: "PTI" },
        { id: 2, name: "Nawaz Sharif", party: "PML-N" },
        { id: 3, name: "Asif Ali Zardari", party: "PPP" }
      ]
    };

    const deploymentPath = path.join(__dirname, "..", "deployment-info.json");
    fs.writeFileSync(
      deploymentPath,
      JSON.stringify(deploymentInfo, null, 2)
    );
    console.log("✅ Deployment info saved to deployment-info.json\n");

    // Save config for frontend (src)
    const frontendConfig = {
      contractAddress: votingInstance.address,
      networkId: await web3.eth.net.getId(),
      rpcUrl: "http://127.0.0.1:8545"
    };

    const configPath = path.join(__dirname, "..", "src", "config.json");
    if (fs.existsSync(path.dirname(configPath))) {
      fs.writeFileSync(
        configPath,
        JSON.stringify(frontendConfig, null, 2)
      );
      console.log("✅ Frontend config saved to src/config.json\n");
    }

    // Save config for public folder
    const publicConfigPath = path.join(__dirname, "..", "public", "config.json");
    if (fs.existsSync(path.dirname(publicConfigPath))) {
      fs.writeFileSync(
        publicConfigPath,
        JSON.stringify(frontendConfig, null, 2)
      );
      console.log("✅ Frontend config saved to public/config.json\n");
    }

    console.log("🎉 Deployment completed successfully!\n");

    // Copy Voting.json to public folder
    const srcArtifact = path.join(__dirname, "..", "build", "contracts", "Voting.json");
    const destArtifact = path.join(__dirname, "..", "public", "Voting.json");

    if (fs.existsSync(srcArtifact)) {
      fs.copyFileSync(srcArtifact, destArtifact);
      console.log("✅ Voting.json copied to public folder\n");
    } else {
      console.error("⚠️ Warning: Could not find Voting.json in build/contracts\n");
    }

  } catch (error) {
    console.error("\n❌ Error during deployment:", error.message);
    throw error;
  }
};