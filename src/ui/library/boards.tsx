import type { ParamsOf } from "@earendil-works/pi-roam/v1";
import { useHeldEach } from "@earendil-works/pi-roam/v1/web";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Board } from "../../../contract.ts";

const cardFields = ["config", "archived", "links", "threads"] as const;
type Params = ParamsOf<typeof Board.contract>;
type Hold = ReturnType<
	typeof useHeldEach<typeof Board.contract, typeof cardFields>
>[number];
const loading: Hold = { kind: "loading" };
const GROUP = 16;
const PAUSE = 100;

function Followed({
	params,
	report,
}: {
	params: readonly Params[];
	report: (params: readonly Params[], holds: readonly Hold[]) => void;
}) {
	const holds = useHeldEach(Board.contract, params, cardFields);
	useEffect(() => report(params, holds), [params, holds, report]);
	return null;
}

/**
 * The board behind each project card. Pi sends boards one by one, and one list of holds is read again in full for each
 * of them. Small groups and a shared pause keep a long project list from redrawing once per board.
 */
export function useProjectBoards(params: readonly Params[]) {
	const latest = useRef(new Map<string, Hold>());
	const timer = useRef<number>(undefined);
	const [shown, show] = useState<ReadonlyMap<string, Hold>>(new Map());
	const report = useCallback(
		(asked: readonly Params[], holds: readonly Hold[]) => {
			for (const [i, hold] of holds.entries())
				if (asked[i]) latest.current.set(asked[i].thing, hold);
			timer.current ??= window.setTimeout(() => {
				timer.current = undefined;
				show(new Map(latest.current));
			}, PAUSE);
		},
		[],
	);
	useEffect(
		() => () => {
			window.clearTimeout(timer.current);
			timer.current = undefined;
		},
		[],
	);
	const groups = useMemo(
		() =>
			Array.from({ length: Math.ceil(params.length / GROUP) }, (_, i) =>
				params.slice(i * GROUP, (i + 1) * GROUP),
			),
		[params],
	);
	return {
		boards: useMemo(
			() => params.map((p) => shown.get(p.thing) ?? loading),
			[params, shown],
		),
		followers: groups.map((group, i) => (
			<Followed key={String(i)} params={group} report={report} />
		)),
	};
}
