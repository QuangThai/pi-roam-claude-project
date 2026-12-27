import type { Runs } from "../../contract.ts";
export const emptyProof: Runs[number]["proof"] = {
	checks: "Not run",
	files: "",
	risks: "",
	answerAt: 0,
};
export function schedule(runs: Runs, limit: number): Runs {
	let available = limit - runs.filter((r) => r.state === "Active").length;
	return runs.map((r) =>
		r.state === "Queued" && available-- > 0 ? { ...r, state: "Active" } : r,
	);
}
export function enqueue(
	runs: Runs,
	id: string,
	request: string,
	limit: number,
	approval = { input: "", owner: "", approved: false },
): Runs {
	if (
		runs.some(
			(r) =>
				r.request === request ||
				(r.id === id && (r.state === "Active" || r.state === "Queued")),
		)
	)
		return runs;
	return schedule(
		[
			...runs,
			{
				id,
				request,
				state: "Queued",
				report: "",
				baseline: -1,
				proof: emptyProof,
				...approval,
			},
		],
		limit,
	);
}
export function finish(
	runs: Runs,
	request: string,
	state: "Reported" | "Reviewed" | "Cancelled",
	report: string,
	limit: number,
	proof = emptyProof,
): Runs {
	return schedule(
		runs.map((r) =>
			r.request === request &&
			(r.state === "Active" || (r.state === "Queued" && state === "Cancelled"))
				? { ...r, state, report, proof }
				: r,
		),
		limit,
	);
}
