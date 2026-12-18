// Calls one assistant tool against the fake backend, keeping the account state in a JSON file between calls.
// Used to record Example runs: node scripts/tool.ts <state.json> <tool_name> '<json input>' [confirmed|declined]
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createAccount, type Account } from "../src/api/brightwave.ts";
import { runTool, type PlanDecision } from "../src/assistant/tools.ts";

const [stateFile, name, inputJson, decision] = process.argv.slice(2);
if (!stateFile || !name || !inputJson) throw new Error("usage: node scripts/tool.ts <state.json> <tool_name> '<json input>' [confirmed|declined]");

const account: Account = existsSync(stateFile) ? JSON.parse(readFileSync(stateFile, "utf8")) : createAccount();
const outcome = runTool(account, name, JSON.parse(inputJson), decision as PlanDecision | undefined);
writeFileSync(stateFile, JSON.stringify(account, null, 2));
console.log(JSON.stringify({ is_error: outcome.isError, content: outcome.content }));
