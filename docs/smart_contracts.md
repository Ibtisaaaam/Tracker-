# Smart Contracts

## Voting.sol

```solidity
pragma solidity ^0.8.0;

contract Voting {
    struct Candidate {
        uint id;
        string name;
        string party;
        string imageUrl;
        uint voteCount;
    }

    struct Voter {
        bool isRegistered;
        bool hasVoted;
        uint votedCandidateId;
    }

    address public admin;
    mapping(address => Voter) public voters;
    mapping(uint => Candidate) public candidates;
    uint public candidatesCount;

    event CandidateAdded(uint id, string name, string party, string imageUrl);
    event VoterRegistered(address voter);
    event VoteCast(address voter, uint candidateId);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    constructor() {
        admin = msg.sender;
    }

    // Admin functions
    function addCandidate(string memory _name, string memory _party, string memory _imageUrl) public onlyAdmin {
        candidatesCount++;
        candidates[candidatesCount] = Candidate(candidatesCount, _name, _party, _imageUrl, 0);
        emit CandidateAdded(candidatesCount, _name, _party, _imageUrl);
    }

    // Voter registration (admin approves)
    function approveVoter(address _voter) public onlyAdmin {
        voters[_voter].isRegistered = true;
        emit VoterRegistered(_voter);
    }

    // Voting function
    function vote(uint _candidateId) public {
        require(voters[msg.sender].isRegistered, "Voter not registered");
        require(!voters[msg.sender].hasVoted, "Already voted");
        require(_candidateId > 0 && _candidateId <= candidatesCount, "Invalid candidate");

        voters[msg.sender].hasVoted = true;
        voters[msg.sender].votedCandidateId = _candidateId;
        candidates[_candidateId].voteCount++;
        emit VoteCast(msg.sender, _candidateId);
    }

    // View functions
    function getCandidates() public view returns (Candidate[] memory) {
        Candidate[] memory allCandidates = new Candidate[](candidatesCount);
        for (uint i = 1; i <= candidatesCount; i++) {
            allCandidates[i-1] = candidates[i];
        }
        return allCandidates;
    }

    function getVoter(address _voter) public view returns (Voter memory) {
        return voters[_voter];
    }
}
```

### Key Functions

- `addCandidate(string name, string party, string imageUrl)` – Admin adds a new candidate.
- `approveVoter(address voter)` – Admin approves a voter registration request.
- `vote(uint candidateId)` – Registered voter casts a vote.
- `getCandidates()` – Returns an array of all candidates with their details and vote counts.
- `getVoter(address voter)` – Returns registration and voting status for a specific voter.

## Migrations.sol

Standard Truffle migration script that deploys `Voting.sol`.

```solidity
pragma solidity ^0.8.0;

const Voting = artifacts.require("Voting");

module.exports = function (deployer) {
  deployer.deploy(Voting);
};
```

These contracts form the core of the voting system, providing immutable storage of candidates, voter approvals, and vote tallies.
