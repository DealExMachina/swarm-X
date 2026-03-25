// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Test.sol";
import "../src/AgentRegistry.sol";

contract AgentRegistryTest is Test {
    AgentRegistry public registry;

    address public deployer = makeAddr("deployer");
    address public emitter = makeAddr("emitter");
    address public auditor = makeAddr("auditor");

    bytes32 public emitterAgentId = keccak256("bond-emitter-agent");
    bytes32 public auditorAgentId = keccak256("auditor-agent");

    function setUp() public {
        vm.prank(deployer);
        registry = new AgentRegistry();
    }

    function test_registerAgent() public {
        string[] memory caps = new string[](2);
        caps[0] = "bond-issuance";
        caps[1] = "data-reporting";

        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://QmEmitterMetadata", caps);

        (address owner, string memory uri, string[] memory capabilities, bool active) =
            registry.getAgent(emitterAgentId);

        assertEq(owner, emitter);
        assertEq(uri, "ipfs://QmEmitterMetadata");
        assertEq(capabilities.length, 2);
        assertEq(capabilities[0], "bond-issuance");
        assertTrue(active);
    }

    function test_resolveByCapability() public {
        string[] memory emitterCaps = new string[](1);
        emitterCaps[0] = "bond-issuance";

        string[] memory auditorCaps = new string[](2);
        auditorCaps[0] = "external-review";
        auditorCaps[1] = "bond-issuance";

        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter", emitterCaps);

        vm.prank(auditor);
        registry.registerAgent(auditorAgentId, auditor, "ipfs://auditor", auditorCaps);

        bytes32[] memory bondAgents = registry.resolveAgent("bond-issuance");
        assertEq(bondAgents.length, 2);

        bytes32[] memory reviewAgents = registry.resolveAgent("external-review");
        assertEq(reviewAgents.length, 1);
        assertEq(reviewAgents[0], auditorAgentId);
    }

    function test_deactivateAgent() public {
        string[] memory caps = new string[](1);
        caps[0] = "bond-issuance";

        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter", caps);

        vm.prank(emitter);
        registry.deactivateAgent(emitterAgentId);

        (, , , bool active) = registry.getAgent(emitterAgentId);
        assertFalse(active);
    }

    function test_revert_duplicateRegistration() public {
        string[] memory caps = new string[](1);
        caps[0] = "bond-issuance";

        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter", caps);

        vm.expectRevert(
            abi.encodeWithSelector(AgentRegistry.AgentAlreadyExists.selector, emitterAgentId)
        );
        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter2", caps);
    }

    function test_revert_notOwner() public {
        string[] memory caps = new string[](1);
        caps[0] = "bond-issuance";

        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter", caps);

        vm.expectRevert(
            abi.encodeWithSelector(AgentRegistry.NotAgentOwner.selector, emitterAgentId, auditor)
        );
        vm.prank(auditor);
        registry.deactivateAgent(emitterAgentId);
    }

    function test_pause() public {
        vm.prank(deployer);
        registry.pause();

        string[] memory caps = new string[](1);
        caps[0] = "bond-issuance";

        vm.expectRevert();
        vm.prank(emitter);
        registry.registerAgent(emitterAgentId, emitter, "ipfs://emitter", caps);
    }
}
