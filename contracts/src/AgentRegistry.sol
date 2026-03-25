// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title AgentRegistry
 * @notice ERC-8004 compliant Agent Registry for Swarm-X
 * @dev Allows autonomous AI agents to register on-chain with their capabilities,
 *      enabling peer discovery in the Gaia-X data space ecosystem.
 *      Uses OpenZeppelin AccessControl for role-based permissioning
 *      and Pausable for emergency stops.
 */
contract AgentRegistry is AccessControl, Pausable {
    bytes32 public constant REGISTRY_ADMIN = keccak256("REGISTRY_ADMIN");

    struct Agent {
        address owner;
        string metadataUri;
        string[] capabilities;
        bool active;
        uint256 registeredAt;
    }

    /// @notice agentId => Agent
    mapping(bytes32 => Agent) public agents;

    /// @notice capability => agentId[]
    mapping(string => bytes32[]) private _capabilityIndex;

    /// @notice owner => agentId[]
    mapping(address => bytes32[]) private _ownerAgents;

    event AgentRegistered(
        bytes32 indexed agentId,
        address indexed owner,
        string metadataUri,
        string[] capabilities
    );

    event AgentDeactivated(bytes32 indexed agentId);
    event AgentUpdated(bytes32 indexed agentId, string metadataUri);

    error AgentAlreadyExists(bytes32 agentId);
    error AgentNotFound(bytes32 agentId);
    error NotAgentOwner(bytes32 agentId, address caller);
    error EmptyCapabilities();

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(REGISTRY_ADMIN, msg.sender);
    }

    modifier onlyAgentOwner(bytes32 agentId) {
        if (agents[agentId].owner != msg.sender) {
            revert NotAgentOwner(agentId, msg.sender);
        }
        _;
    }

    /**
     * @notice Register a new agent with capabilities
     * @param agentId Unique identifier (e.g. keccak256 of DID)
     * @param owner Address that controls this agent
     * @param metadataUri IPFS or HTTPS URI pointing to agent metadata JSON
     * @param capabilities Array of capability strings
     */
    function registerAgent(
        bytes32 agentId,
        address owner,
        string calldata metadataUri,
        string[] calldata capabilities
    ) external whenNotPaused {
        if (agents[agentId].owner != address(0)) {
            revert AgentAlreadyExists(agentId);
        }
        if (capabilities.length == 0) {
            revert EmptyCapabilities();
        }

        agents[agentId] = Agent({
            owner: owner,
            metadataUri: metadataUri,
            capabilities: capabilities,
            active: true,
            registeredAt: block.timestamp
        });

        for (uint256 i = 0; i < capabilities.length; i++) {
            _capabilityIndex[capabilities[i]].push(agentId);
        }
        _ownerAgents[owner].push(agentId);

        emit AgentRegistered(agentId, owner, metadataUri, capabilities);
    }

    function getAgent(bytes32 agentId)
        external
        view
        returns (address owner, string memory metadataUri, string[] memory capabilities, bool active)
    {
        Agent storage agent = agents[agentId];
        if (agent.owner == address(0)) revert AgentNotFound(agentId);
        return (agent.owner, agent.metadataUri, agent.capabilities, agent.active);
    }

    function resolveAgent(string calldata capability)
        external
        view
        returns (bytes32[] memory)
    {
        return _capabilityIndex[capability];
    }

    function getAgentsByOwner(address owner)
        external
        view
        returns (bytes32[] memory)
    {
        return _ownerAgents[owner];
    }

    function updateMetadata(bytes32 agentId, string calldata metadataUri)
        external
        onlyAgentOwner(agentId)
        whenNotPaused
    {
        agents[agentId].metadataUri = metadataUri;
        emit AgentUpdated(agentId, metadataUri);
    }

    function deactivateAgent(bytes32 agentId)
        external
        onlyAgentOwner(agentId)
    {
        agents[agentId].active = false;
        emit AgentDeactivated(agentId);
    }

    /// @notice Emergency pause (admin only)
    function pause() external onlyRole(REGISTRY_ADMIN) {
        _pause();
    }

    /// @notice Unpause (admin only)
    function unpause() external onlyRole(REGISTRY_ADMIN) {
        _unpause();
    }
}
