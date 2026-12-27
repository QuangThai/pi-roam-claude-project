import { Button } from "@earendil-works/elanor-react";
import { ErrorLine, useAction, useMe } from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";
import type { Review } from "../../contract.ts";
import type { Props } from "./board-types.ts";
export function WorktreeReview({
	held,
	id,
}: Pick<Props, "held"> & { id: string }) {
	const tree = held.data.worktrees.find((t) => t.id === id);
	const [review, set] = useState<Review>();
	const request = useAction(held),
		write = held.can.write,
		me = useMe();
	if (!tree) return null;
	return (
		<details className="qp-tree">
			<summary title={tree.branch}>
				Git worktree · {tree.branch.slice(0, 16)}
			</summary>
			<section>
				<strong>Branch</strong>
				<code>{tree.branch}</code>
				<strong>Base commit</strong>
				<code>{tree.base}</code>
				<strong>Working folder</strong>
				<code>{tree.folder}</code>
				<small>
					Kept on disk when you resolve or archive this thread. No automatic
					merge.
				</small>
				{write && me?.kind === "person" && me.person === tree.owner && (
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={request.pending}
						onClick={() =>
							request.run(async (ctx) => {
								set(undefined);
								set(await write.reviewTree({ id }, ctx));
							})
						}
					>
						{request.pending
							? "Reading Git…"
							: review
								? "Refresh changes"
								: "Review changes"}
					</Button>
				)}
				<ErrorLine text={request.error} />
				{review && (
					<>
						<strong>Changes from base · {review.paths.length}</strong>
						<small>
							HEAD {review.head.slice(0, 12)} · Snapshot at last refresh
						</small>
						{!!review.conflicts.length && (
							<p role="alert">
								Unresolved Git conflicts · {review.conflicts.join(", ")}
							</p>
						)}
						{!!review.overlaps.length && (
							<output>
								Also changed in the source or another worktree ·{" "}
								{review.overlaps.join(", ")}. Review before merging.
							</output>
						)}
						{!!review.lines.length && (
							<output>Same lines edited · {review.lines.join(", ")}</output>
						)}
						{review.partial && (
							<small>
								Line comparison incomplete. Review the overlapping paths
								manually.
							</small>
						)}
						{!!review.unavailable && (
							<small>
								Could not compare {review.unavailable} other worktrees.
							</small>
						)}
						{review.paths.length ? (
							<pre>{review.paths.join("\n")}</pre>
						) : (
							<small>No changes from base.</small>
						)}
						{review.diff && (
							<details
								onToggle={(e) => {
									if (e.currentTarget.open)
										e.currentTarget.scrollIntoView({ block: "nearest" });
								}}
							>
								<summary>Tracked file diff</summary>
								<pre>{review.diff}</pre>
							</details>
						)}
						{review.truncated && (
							<small>
								Diff truncated. Inspect the checkout for the full patch.
							</small>
						)}
					</>
				)}
			</section>
		</details>
	);
}
