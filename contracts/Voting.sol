// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract Voting {
    struct Candidate {
        uint256 id;
        string name;
        string description;
        uint256 voteCount;
        bool isActive;
    }

    struct Voter {
        bool hasVoted;
        uint256 votedCandidateId;
        uint256 timestamp;
        string voterName;
        string cnic;
        bool isRegistered;
        address walletAddress;
        bool isLoggedIn;
    }

    address public admin;
    uint256 public sessionId = 1; // Current session ID

    // Mappings are now nested by sessionId
    mapping(uint256 => mapping(uint256 => Candidate)) private _candidates;
    mapping(uint256 => mapping(address => Voter)) private _voters;
    mapping(uint256 => mapping(string => bool)) private _cnicUsed;
    mapping(uint256 => mapping(string => address)) private _cnicToAddress;
    
    mapping(uint256 => uint256[]) private _candidateIds;
    mapping(uint256 => address[]) private _voterAddresses;
    
    mapping(uint256 => bool) private _votingActive;
    mapping(uint256 => uint256) private _totalVotes;
    mapping(uint256 => uint256) private _candidateCount;
    mapping(uint256 => uint256) private _registeredVoterCount;

    event CandidateAdded(uint256 indexed candidateId, string name);
    event VoteCast(address indexed voter, uint256 indexed candidateId, uint256 timestamp);
    event VotingStarted(uint256 timestamp);
    event VotingEnded(uint256 timestamp);
    event VoterRegistered(address indexed voter, string name, string cnic, uint256 timestamp);
    event VoterLogin(address indexed voter, uint256 timestamp);
    event VoterLogout(address indexed voter, uint256 timestamp);
    event ElectionReset(uint256 newSessionId, uint256 timestamp);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }

    modifier votingIsActive() {
        require(_votingActive[sessionId], "Voting is not active");
        _;
    }

    constructor() {
        admin = msg.sender;
        _votingActive[sessionId] = false;
        _totalVotes[sessionId] = 0;
        _candidateCount[sessionId] = 0;
        _registeredVoterCount[sessionId] = 0;
    }

    // --- Public Getters to mimic old mappings ---

    function candidates(uint256 _id) public view returns (uint256, string memory, string memory, uint256, bool) {
        Candidate memory c = _candidates[sessionId][_id];
        return (c.id, c.name, c.description, c.voteCount, c.isActive);
    }

    function voters(address _addr) public view returns (bool, uint256, uint256, string memory, string memory, bool, address, bool) {
        Voter memory v = _voters[sessionId][_addr];
        return (v.hasVoted, v.votedCandidateId, v.timestamp, v.voterName, v.cnic, v.isRegistered, v.walletAddress, v.isLoggedIn);
    }

    function cnicUsed(string memory _cnic) public view returns (bool) {
        return _cnicUsed[sessionId][_cnic];
    }

    function cnicToAddress(string memory _cnic) public view returns (address) {
        return _cnicToAddress[sessionId][_cnic];
    }

    function votingActive() public view returns (bool) {
        return _votingActive[sessionId];
    }

    function totalVotes() public view returns (uint256) {
        return _totalVotes[sessionId];
    }

    function candidateCount() public view returns (uint256) {
        return _candidateCount[sessionId];
    }

    function registeredVoterCount() public view returns (uint256) {
        return _registeredVoterCount[sessionId];
    }

    function candidateIds(uint256 index) public view returns (uint256) {
        return _candidateIds[sessionId][index];
    }

    function voterAddresses(uint256 index) public view returns (address) {
        return _voterAddresses[sessionId][index];
    }

    // --- Core Functions ---

    function registerVoter(string memory _name, string memory _cnic) public {
        require(msg.sender != admin, "Admin cannot register as voter");
        require(!_voters[sessionId][msg.sender].isRegistered, "Already registered");
        require(bytes(_name).length > 0 && bytes(_name).length <= 50, "Invalid name");
        require(bytes(_cnic).length == 13, "CNIC must be 13 digits");
        require(!_cnicUsed[sessionId][_cnic], "This CNIC is already registered");

        bytes memory cnicBytes = bytes(_cnic);
        for(uint i = 0; i < cnicBytes.length; i++) {
            require(cnicBytes[i] >= 0x30 && cnicBytes[i] <= 0x39, "CNIC must contain only digits");
        }

        _voters[sessionId][msg.sender] = Voter({
            hasVoted: false,
            votedCandidateId: 0,
            timestamp: 0,
            voterName: _name,
            cnic: _cnic,
            isRegistered: true,
            walletAddress: msg.sender,
            isLoggedIn: false
        });

        _cnicUsed[sessionId][_cnic] = true;
        _cnicToAddress[sessionId][_cnic] = msg.sender;
        _voterAddresses[sessionId].push(msg.sender);
        _registeredVoterCount[sessionId]++;

        emit VoterRegistered(msg.sender, _name, _cnic, block.timestamp);
    }

    function addCandidate(string memory _name, string memory _description) public onlyAdmin {
        require(!_votingActive[sessionId], "Cannot add candidates while voting is active");
        require(bytes(_name).length > 0, "Name cannot be empty");

        _candidateCount[sessionId]++;
        uint256 newId = _candidateCount[sessionId];
        
        _candidates[sessionId][newId] = Candidate({
            id: newId,
            name: _name,
            description: _description,
            voteCount: 0,
            isActive: true
        });
        _candidateIds[sessionId].push(newId);
        emit CandidateAdded(newId, _name);
    }

    function startVoting() public onlyAdmin {
        require(!_votingActive[sessionId], "Voting is already active");
        require(_candidateCount[sessionId] > 0, "Add candidates first");
        _votingActive[sessionId] = true;
        emit VotingStarted(block.timestamp);
    }

    function endVoting() public onlyAdmin {
        require(_votingActive[sessionId], "Voting is not active");
        _votingActive[sessionId] = false;
        emit VotingEnded(block.timestamp);
    }

    function removeCandidate(uint256 _candidateId) public onlyAdmin {
        require(!_votingActive[sessionId], "Cannot remove candidates while voting is active");
        require(_candidateId > 0 && _candidateId <= _candidateCount[sessionId], "Invalid candidate ID");
        _candidates[sessionId][_candidateId].isActive = false;
    }

    function vote(uint256 _candidateId) public votingIsActive {
        require(_voters[sessionId][msg.sender].isRegistered, "Register first");
        require(!_voters[sessionId][msg.sender].hasVoted, "Already voted");
        require(_candidateId > 0 && _candidateId <= _candidateCount[sessionId], "Invalid candidate ID");
        require(_candidates[sessionId][_candidateId].isActive, "Candidate is not active");

        _voters[sessionId][msg.sender].hasVoted = true;
        _voters[sessionId][msg.sender].votedCandidateId = _candidateId;
        _voters[sessionId][msg.sender].timestamp = block.timestamp;

        _candidates[sessionId][_candidateId].voteCount++;
        _totalVotes[sessionId]++;

        emit VoteCast(msg.sender, _candidateId, block.timestamp);
    }

    function login() public {
        require(_voters[sessionId][msg.sender].isRegistered, "You must be registered to login");
        _voters[sessionId][msg.sender].isLoggedIn = true;
        emit VoterLogin(msg.sender, block.timestamp);
    }

    function logout() public {
        require(_voters[sessionId][msg.sender].isRegistered, "You must be registered to logout");
        _voters[sessionId][msg.sender].isLoggedIn = false;
        emit VoterLogout(msg.sender, block.timestamp);
    }

    function resetElection() public onlyAdmin {
        sessionId++;
        _votingActive[sessionId] = false;
        _totalVotes[sessionId] = 0;
        _candidateCount[sessionId] = 0;
        _registeredVoterCount[sessionId] = 0;
        emit ElectionReset(sessionId, block.timestamp);
    }

    // --- Helper Views ---

    function isUserLoggedIn(address _voter) public view returns (bool) {
        return _voters[sessionId][_voter].isLoggedIn;
    }

    function getVoterInfo(address _voter) public view returns (
        bool hasVoted,
        uint256 votedCandidateId,
        uint256 timestamp,
        string memory voterName,
        string memory cnic,
        bool isRegistered
    ) {
        Voter memory v = _voters[sessionId][_voter];
        return (v.hasVoted, v.votedCandidateId, v.timestamp, v.voterName, v.cnic, v.isRegistered);
    }

    function getAllCandidates() public view returns (Candidate[] memory) {
        uint256 count = _candidateCount[sessionId];
        Candidate[] memory allCandidates = new Candidate[](count);
        for (uint256 i = 0; i < count; i++) {
            allCandidates[i] = _candidates[sessionId][_candidateIds[sessionId][i]];
        }
        return allCandidates;
    }

    function getAllVoterAddresses() public view returns (address[] memory) {
        return _voterAddresses[sessionId];
    }

    function getVoterByCNIC(string memory _cnic) public view returns (
        address voterAddress,
        string memory voterName,
        bool hasVoted,
        bool isRegistered
    ) {
        address addr = _cnicToAddress[sessionId][_cnic];
        Voter memory v = _voters[sessionId][addr];
        return (addr, v.voterName, v.hasVoted, v.isRegistered);
    }

    function getWinner() public view returns (
        uint256 winnerId,
        string memory winnerName,
        uint256 winnerVoteCount
    ) {
        uint256 count = _candidateCount[sessionId];
        require(count > 0, "No candidates");
        
        uint256 maxVotes = 0;
        uint256 winningCandidateId = 0;

        for (uint256 i = 0; i < count; i++) {
            uint256 cid = _candidateIds[sessionId][i];
            if (_candidates[sessionId][cid].voteCount > maxVotes) {
                maxVotes = _candidates[sessionId][cid].voteCount;
                winningCandidateId = cid;
            }
        }

        Candidate memory winner = _candidates[sessionId][winningCandidateId];
        return (winner.id, winner.name, winner.voteCount);
    }

    function isAdmin(address _addr) public view returns (bool) {
        return _addr == admin;
    }

    function isVotingActive() public view returns (bool) {
        return _votingActive[sessionId];
    }

    function getTotalVotes() public view returns (uint256) {
        return _totalVotes[sessionId];
    }

    function getCandidateCount() public view returns (uint256) {
        return _candidateCount[sessionId];
    }

    function getRegisteredVoterCount() public view returns (uint256) {
        return _registeredVoterCount[sessionId];
    }
}