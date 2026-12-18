const Voting = artifacts.require("Voting");

contract("Voting", (accounts) => {
  let votingInstance;
  const [owner, voter1, voter2, voter3] = accounts;

  beforeEach(async () => {
    votingInstance = await Voting.new({ from: owner });
  });

  describe("Deployment", () => {
    it("should set the correct admin", async () => {
      const admin = await votingInstance.admin();
      assert.equal(admin, owner, "Admin should be the deployer");
    });

    it("should initialize with voting inactive", async () => {
      const votingActive = await votingInstance.votingActive();
      assert.equal(votingActive, false, "Voting should be inactive initially");
    });

    it("should have zero candidates initially", async () => {
      const candidateCount = await votingInstance.candidateCount();
      assert.equal(candidateCount.toNumber(), 0, "Should have no candidates");
    });

    it("should have zero total votes initially", async () => {
      const totalVotes = await votingInstance.totalVotes();
      assert.equal(totalVotes.toNumber(), 0, "Should have zero votes");
    });
  });

  describe("Adding Candidates", () => {
    it("should allow admin to add candidates", async () => {
      await votingInstance.addCandidate("Candidate A", "Focus on education", { from: owner });
      
      const candidateCount = await votingInstance.candidateCount();
      assert.equal(candidateCount.toNumber(), 1, "Should have 1 candidate");

      const candidate = await votingInstance.getCandidate(1);
      assert.equal(candidate.name, "Candidate A", "Candidate name mismatch");
      assert.equal(candidate.description, "Focus on education", "Description mismatch");
    });

    it("should not allow non-admin to add candidates", async () => {
      try {
        await votingInstance.addCandidate("Candidate X", "Description", { from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "Only admin", "Error message should contain 'Only admin'");
      }
    });

    it("should increment candidate count correctly", async () => {
      await votingInstance.addCandidate("Candidate A", "Desc A", { from: owner });
      await votingInstance.addCandidate("Candidate B", "Desc B", { from: owner });
      await votingInstance.addCandidate("Candidate C", "Desc C", { from: owner });
      
      const candidateCount = await votingInstance.candidateCount();
      assert.equal(candidateCount.toNumber(), 3, "Should have 3 candidates");
    });

    it("should emit CandidateAdded event", async () => {
      const result = await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      
      assert.equal(result.logs[0].event, "CandidateAdded", "Event name mismatch");
      assert.equal(result.logs[0].args.candidateId.toNumber(), 1, "Candidate ID mismatch");
      assert.equal(result.logs[0].args.name, "Candidate A", "Candidate name mismatch");
    });
  });

  describe("Starting Voting", () => {
    it("should allow admin to start voting after adding candidates", async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      await votingInstance.startVoting({ from: owner });
      
      const votingActive = await votingInstance.votingActive();
      assert.equal(votingActive, true, "Voting should be active");
    });

    it("should not start voting without candidates", async () => {
      try {
        await votingInstance.startVoting({ from: owner });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "Add candidates", "Error message mismatch");
      }
    });

    it("should not allow non-admin to start voting", async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      
      try {
        await votingInstance.startVoting({ from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "Only admin", "Error message should contain 'Only admin'");
      }
    });

    it("should emit VotingStarted event", async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      const result = await votingInstance.startVoting({ from: owner });
      
      assert.equal(result.logs[0].event, "VotingStarted", "Event name mismatch");
    });
  });

  describe("Voting", () => {
    beforeEach(async () => {
      await votingInstance.addCandidate("Candidate A", "Description A", { from: owner });
      await votingInstance.addCandidate("Candidate B", "Description B", { from: owner });
      await votingInstance.startVoting({ from: owner });
    });

    it("should allow user to vote", async () => {
      await votingInstance.vote(1, { from: voter1 });
      
      const candidate = await votingInstance.getCandidate(1);
      assert.equal(candidate.voteCount.toNumber(), 1, "Vote count should be 1");
      
      const totalVotes = await votingInstance.totalVotes();
      assert.equal(totalVotes.toNumber(), 1, "Total votes should be 1");
    });

    it("should not allow voting twice", async () => {
      await votingInstance.vote(1, { from: voter1 });
      
      try {
        await votingInstance.vote(2, { from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "already voted", "Error message mismatch");
      }
    });

    it("should not allow voting for invalid candidate", async () => {
      try {
        await votingInstance.vote(999, { from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "Invalid candidate", "Error message mismatch");
      }
    });

    it("should not allow voting when inactive", async () => {
      await votingInstance.endVoting({ from: owner });
      
      try {
        await votingInstance.vote(1, { from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "not active", "Error message mismatch");
      }
    });

    it("should record voter information correctly", async () => {
      await votingInstance.vote(1, { from: voter1 });
      
      const voterInfo = await votingInstance.getVoterInfo(voter1);
      assert.equal(voterInfo.hasVoted, true, "hasVoted should be true");
      assert.equal(voterInfo.votedCandidateId.toNumber(), 1, "Voted candidate ID mismatch");
    });

    it("should emit VoteCast event", async () => {
      const result = await votingInstance.vote(1, { from: voter1 });
      
      assert.equal(result.logs[0].event, "VoteCast", "Event name mismatch");
      assert.equal(result.logs[0].args.voter, voter1, "Voter address mismatch");
      assert.equal(result.logs[0].args.candidateId.toNumber(), 1, "Candidate ID mismatch");
    });

    it("should correctly count multiple votes", async () => {
      await votingInstance.vote(1, { from: voter1 });
      await votingInstance.vote(1, { from: voter2 });
      await votingInstance.vote(2, { from: voter3 });
      
      const candidate1 = await votingInstance.getCandidate(1);
      const candidate2 = await votingInstance.getCandidate(2);
      
      assert.equal(candidate1.voteCount.toNumber(), 2, "Candidate 1 should have 2 votes");
      assert.equal(candidate2.voteCount.toNumber(), 1, "Candidate 2 should have 1 vote");
      
      const totalVotes = await votingInstance.totalVotes();
      assert.equal(totalVotes.toNumber(), 3, "Total votes should be 3");
    });
  });

  describe("Ending Voting", () => {
    beforeEach(async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      await votingInstance.startVoting({ from: owner });
    });

    it("should allow admin to end voting", async () => {
      await votingInstance.endVoting({ from: owner });
      
      const votingActive = await votingInstance.votingActive();
      assert.equal(votingActive, false, "Voting should be inactive");
    });

    it("should not allow non-admin to end voting", async () => {
      try {
        await votingInstance.endVoting({ from: voter1 });
        assert.fail("Should have thrown an error");
      } catch (error) {
        assert.include(error.message, "Only admin", "Error message should contain 'Only admin'");
      }
    });

    it("should emit VotingEnded event", async () => {
      const result = await votingInstance.endVoting({ from: owner });
      assert.equal(result.logs[0].event, "VotingEnded", "Event name mismatch");
    });
  });

  describe("Getting Winner", () => {
    beforeEach(async () => {
      await votingInstance.addCandidate("Candidate A", "Description A", { from: owner });
      await votingInstance.addCandidate("Candidate B", "Description B", { from: owner });
      await votingInstance.addCandidate("Candidate C", "Description C", { from: owner });
      await votingInstance.startVoting({ from: owner });
    });

    it("should correctly determine winner", async () => {
      await votingInstance.vote(2, { from: voter1 });
      await votingInstance.vote(2, { from: voter2 });
      await votingInstance.vote(1, { from: voter3 });
      
      const winner = await votingInstance.getWinner();
      assert.equal(winner.winnerId.toNumber(), 2, "Winner ID should be 2");
      assert.equal(winner.winnerName, "Candidate B", "Winner name mismatch");
      assert.equal(winner.winnerVoteCount.toNumber(), 2, "Winner vote count should be 2");
    });

    it("should handle tie by returning first candidate with max votes", async () => {
      await votingInstance.vote(1, { from: voter1 });
      await votingInstance.vote(2, { from: voter2 });
      
      const winner = await votingInstance.getWinner();
      assert.equal(winner.winnerVoteCount.toNumber(), 1, "Winner should have 1 vote");
    });
  });

  describe("Getting All Candidates", () => {
    it("should return all candidates correctly", async () => {
      await votingInstance.addCandidate("Candidate A", "Desc A", { from: owner });
      await votingInstance.addCandidate("Candidate B", "Desc B", { from: owner });
      await votingInstance.addCandidate("Candidate C", "Desc C", { from: owner });
      
      const candidates = await votingInstance.getAllCandidates();
      assert.equal(candidates.length, 3, "Should have 3 candidates");
      assert.equal(candidates[0].name, "Candidate A", "First candidate name mismatch");
      assert.equal(candidates[1].name, "Candidate B", "Second candidate name mismatch");
      assert.equal(candidates[2].name, "Candidate C", "Third candidate name mismatch");
    });

    it("should return empty array when no candidates", async () => {
      const candidates = await votingInstance.getAllCandidates();
      assert.equal(candidates.length, 0, "Should have no candidates");
    });
  });

  describe("Edge Cases", () => {
    it("should handle zero votes scenario", async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      await votingInstance.startVoting({ from: owner });
      
      const totalVotes = await votingInstance.totalVotes();
      assert.equal(totalVotes.toNumber(), 0, "Total votes should be 0");
    });

    it("should maintain vote count after voting ends", async () => {
      await votingInstance.addCandidate("Candidate A", "Description", { from: owner });
      await votingInstance.startVoting({ from: owner });
      await votingInstance.vote(1, { from: voter1 });
      await votingInstance.endVoting({ from: owner });
      
      const candidate = await votingInstance.getCandidate(1);
      assert.equal(candidate.voteCount.toNumber(), 1, "Vote count should be maintained");
    });
  });
});