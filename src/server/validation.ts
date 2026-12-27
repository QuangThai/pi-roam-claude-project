import {
	type Ctx,
	forbidden,
	idOf,
	invalid,
	type PiRoamPrincipal,
	type SessionId as SessionKey,
	ThingsList,
	until,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import type { Location } from "@earendil-works/pi-roam/v1/harness";
import { AgentKind, ROOT_MAIN } from "@earendil-works/pi-roam/v1/sessions";
import { resourceUrl } from "../core/library.ts";

export function sameFolder(a?: Location, b?: Location) {
	return a?.machine === b?.machine && a?.folder === b?.folder;
}
export async function locationOf(
	session: SessionKey,
	ctx: Ctx<PiRoamPrincipal>,
) {
	const things = await ctx.get(ThingsList, {
		workspace: session,
		kind: AgentKind.name,
		from: "",
	});
	const [row] = (await until(things.list, (l) => l.rows.length > 0, ctx)).rows;
	const agentId = row && idOf(AgentKind, row);
	if (!agentId) throw forbidden("No visible agent for this session.");
	const agent = withTicks(
		await ctx.get(AgentKind.contract, { workspace: session, thing: agentId }),
		"read",
	);
	if (!agent) throw forbidden("Cannot verify the worker location.");
	const settings = await until(agent.settings, () => true, ctx);
	const root = settings.rows.find((s) => s.conversation === ROOT_MAIN);
	const location =
		root?.location ?? (await until(agent.location, () => true, ctx));
	if (!location)
		throw forbidden("Cannot start work without a verified working folder.");
	return location;
}
export function checkedUrl(
	raw: string,
	type: Parameters<typeof resourceUrl>[1],
) {
	try {
		return resourceUrl(raw, type);
	} catch (e) {
		throw invalid("args", e instanceof Error ? e.message : "Invalid URL.");
	}
}
