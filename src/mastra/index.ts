/**
 * mastra/index.ts – Mastra instance wiring all agents together
 */

import { Mastra } from "@mastra/core";
import { projectAgent } from "../agents/project.js";
import { bondEmitterAgent } from "../agents/bond-emitter.js";
import { regulatorAgent } from "../agents/regulator.js";
import { auditorAgent } from "../agents/auditor.js";
import { portfolioManagerAgent } from "../agents/portfolio-manager.js";

export const mastra = new Mastra({
  agents: {
    project: projectAgent,
    bondEmitter: bondEmitterAgent,
    regulator: regulatorAgent,
    auditor: auditorAgent,
    portfolioManager: portfolioManagerAgent,
  },
});
