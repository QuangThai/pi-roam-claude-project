import { Button, Switch, TextArea } from "@earendil-works/elanor-react";
import type { Props } from "./board-types.ts";
import { Choice } from "./choice.tsx";

const PreferenceSwitch = Switch.Root;
type Preferences = Props["held"]["data"]["config"];
type NotificationRules = {
	enabled: boolean;
	coordinator: boolean;
	threads: string;
};

export function ProjectPreferences({
	section,
	prefs,
	update,
	ruleDraft,
	changeRules,
	dirty,
	savedNotes,
	open,
}: {
	section: string;
	prefs: Preferences;
	update: (next: Preferences) => void;
	ruleDraft: NotificationRules;
	changeRules: (next: NotificationRules) => void;
	dirty: boolean;
	savedNotes: string;
	open: (tab: "Context" | "Memory") => void;
}) {
	return (
		<>
			<section hidden={section !== "Notifications"}>
				<h3>Notifications</h3>
				<small>
					Choose which events add a badge to Overview on this device.
				</small>
				<fieldset className="qp-pref-list" aria-label="Notifications">
					<label className="qp-rule">
						Notify me about this project
						<PreferenceSwitch
							checked={ruleDraft.enabled}
							onCheckedChange={(checked) =>
								changeRules({ ...ruleDraft, enabled: checked })
							}
						>
							<Switch.Thumb />
						</PreferenceSwitch>
					</label>
					<label className="qp-rule">
						Coordinator
						<PreferenceSwitch
							disabled={!ruleDraft.enabled}
							checked={ruleDraft.coordinator}
							onCheckedChange={(checked) =>
								changeRules({
									...ruleDraft,
									coordinator: checked,
								})
							}
						>
							<Switch.Thumb />
						</PreferenceSwitch>
					</label>
					<Choice
						caption="Threads"
						className="qp-rule"
						label="Threads"
						disabled={!ruleDraft.enabled}
						value={ruleDraft.threads}
						onPick={(next) => changeRules({ ...ruleDraft, threads: next })}
						options={[
							{
								value: "All activity",
								label: "Needs you and reviews",
							},
							"When they need you",
							"Off",
						]}
					/>
				</fieldset>
			</section>
			<section className="qp-memory-settings" hidden={section !== "Memory"}>
				<h3>Memory</h3>
				<label>
					Initial goal{" "}
					<small className="qp-count">
						{(prefs.goal?.length ?? 0).toLocaleString("en")} / 8,000
					</small>
					<TextArea
						rows={5}
						maxLength={8000}
						value={prefs.goal ?? ""}
						onChange={(e) => update({ ...prefs, goal: e.target.value })}
					/>
				</label>
				<Button
					type="button"
					density="compact"
					hierarchy="secondary"
					disabled={dirty || prefs.notes !== savedNotes}
					onClick={() => open("Memory")}
				>
					Open project memory
				</Button>
				<label>
					Decisions and notes{" "}
					<small className="qp-count">
						{prefs.notes.length.toLocaleString("en")} / 12,000
					</small>
					<TextArea
						rows={4}
						maxLength={12000}
						value={prefs.notes}
						onChange={(e) => update({ ...prefs, notes: e.target.value })}
					/>
				</label>
			</section>
			<section hidden={section !== "Environment"}>
				<h3>Environment</h3>
				<small>
					Choose where new threads work. Existing sessions keep their folders.
				</small>
				<div className="qp-location-rule">
					<div>
						<strong>
							{prefs.repository?.machine === "local"
								? "This computer"
								: prefs.repository?.machine || "Pi Roam host"}
						</strong>
						<small>
							{prefs.repository?.folder ||
								"New sessions use private scratch folders."}
						</small>
					</div>
					<Button
						hierarchy="secondary"
						density="compact"
						type="button"
						disabled={dirty}
						onClick={() => open("Context")}
					>
						Manage in Context
					</Button>
				</div>
				<h3>Git worktrees</h3>
				<label className="qp-rule">
					Isolate new worker threads
					<PreferenceSwitch
						disabled={!prefs.repository}
						checked={!!prefs.repository && !!prefs.isolate}
						onCheckedChange={(checked) =>
							update({ ...prefs, isolate: checked })
						}
					>
						<Switch.Thumb />
					</PreferenceSwitch>
				</label>
				<small>
					{!prefs.repository
						? "Link a Git repository in Context to enable parallel coding."
						: prefs.isolate
							? "Each new thread starts from committed HEAD on a separate pi-roam/ branch beside the repository. Local edits and ignored files stay in the original folder. Archiving keeps the worktree. Set concurrency in General."
							: "New workers share the linked folder and run one at a time. Existing sessions keep their folders."}
				</small>
				<h3>Project access</h3>
				<fieldset className="qp-pref-list" aria-label="Project access">
					<div className="qp-access-row">
						<label className="qp-rule">
							Accept delegated work
							<PreferenceSwitch
								disabled={prefs.messaging === false}
								checked={!!prefs.delegate && prefs.messaging !== false}
								onCheckedChange={(checked) =>
									update({ ...prefs, delegate: checked })
								}
							>
								<Switch.Thumb />
							</PreferenceSwitch>
						</label>
						<small>
							Allow editors of both projects to start approved tasks here.
							Reports can return to the requesting project. Messaging alone
							never starts a worker.
						</small>
					</div>
					<div className="qp-access-row">
						<label className="qp-rule">
							Let this project and other projects message each other
							<PreferenceSwitch
								checked={prefs.messaging !== false}
								onCheckedChange={(checked) =>
									update({ ...prefs, messaging: checked })
								}
							>
								<Switch.Thumb />
							</PreferenceSwitch>
						</label>
						<small>Turning this off clears saved messaging permissions.</small>
					</div>
					<div className="qp-access-row">
						<label className="qp-rule">
							Let other projects read this project’s context
							<PreferenceSwitch
								checked={!!prefs.access}
								onCheckedChange={(checked) =>
									update({ ...prefs, access: checked })
								}
							>
								<Switch.Thumb />
							</PreferenceSwitch>
						</label>
						<small>
							Editors can import instructions, notes, thread titles, reviewed
							reports, the latest answer and linked documents.
						</small>
					</div>
					<div className="qp-access-row">
						<label className="qp-rule">
							Allow other projects to read repository files
							<PreferenceSwitch
								disabled={!prefs.repository}
								checked={!!prefs.repository && !!prefs.repoAccess}
								onCheckedChange={(checked) =>
									update({ ...prefs, repoAccess: checked })
								}
							>
								<Switch.Thumb />
							</PreferenceSwitch>
						</label>
						<small>
							{prefs.repository
								? "Editors can browse text files and send excerpts to their coordinator. Changing folders resets this permission."
								: "Link a working folder in Context first."}
						</small>
					</div>
					<div className="qp-access-row">
						<label className="qp-rule">
							Allow other projects to manage threads
							<PreferenceSwitch
								checked={!!prefs.threadControl}
								onCheckedChange={(checked) =>
									update({ ...prefs, threadControl: checked })
								}
							>
								<Switch.Thumb />
							</PreferenceSwitch>
						</label>
						<small>
							Editors can stop workers, rename, archive and restore threads.
						</small>
					</div>
				</fieldset>
			</section>
		</>
	);
}
