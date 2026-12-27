import { Button, TextArea } from "@earendil-works/elanor-react";
import { useState } from "react";

export function PlanReview({
	review,
	draft,
	edit,
	issue,
	count,
	duplicate,
	disabled,
	location,
}: {
	review: boolean;
	draft: string;
	edit: (text: string) => void;
	issue: string;
	count: number;
	duplicate: boolean;
	disabled: boolean;
	location: string;
}) {
	const [editing, setEditing] = useState(!review);
	const cannotSubmit = disabled || !count || !!issue;
	return (
		<>
			<h3>{review ? "Review threads" : "New thread"}</h3>
			{editing || issue ? (
				<>
					<TextArea
						aria-label="Assignments"
						aria-invalid={!!issue}
						rows={5}
						placeholder="Describe the work…"
						value={draft}
						onChange={(e) => edit(e.target.value)}
					/>
					<p aria-live="polite">
						{issue ||
							(duplicate
								? "Duplicate lines are combined."
								: "One task per line, up to 12 tasks.")}
					</p>
				</>
			) : (
				<>
					<ol>
						{Array.from(
							new Set(
								draft
									.split("\n")
									.map((t) => t.trim())
									.filter(Boolean),
							),
						).map((t) => (
							<li key={t}>{t}</li>
						))}
					</ol>
					<Button
						type="button"
						hierarchy="tertiary"
						density="compact"
						onClick={() => setEditing(true)}
					>
						Edit tasks
					</Button>
				</>
			)}
			<p>
				{location}. Threads use project instructions and notes. Saving a draft
				starts no work.
			</p>
			<div className="qp-submit">
				<Button
					hierarchy="secondary"
					density="compact"
					type="submit"
					value="draft"
					disabled={cannotSubmit}
				>
					Save draft
				</Button>
				<Button
					hierarchy="primary"
					density="compact"
					type="submit"
					value="start"
					disabled={cannotSubmit}
				>
					{count > 1 ? `Start ${count} threads` : "Start thread"}
				</Button>
			</div>
		</>
	);
}
