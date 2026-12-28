import { Button, Input, Modal } from "@earendil-works/elanor-react";
import { ErrorLine, useAction } from "@earendil-works/pi-roam/v1/web";
import { type RefObject, useState } from "react";
import type { Props } from "../board-types.ts";

export function RenameThread({
	held,
	id,
	title,
	close,
	returnTo,
}: Pick<Props, "held"> & {
	id: string;
	title: string;
	close: () => void;
	returnTo: RefObject<HTMLButtonElement | null>;
}) {
	const write = held.can.write,
		action = useAction(held);
	const [name, change] = useState(title);
	return (
		<Modal.Root
			open
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<Modal.Portal>
				<Modal.Backdrop />
				<Modal.Viewport>
					<Modal.Popup className="qp-rename-dialog" finalFocus={returnTo}>
						<Modal.Title>Rename thread</Modal.Title>
						<form
							onSubmit={(e) => {
								e.preventDefault();
								if (!write || !name.trim() || action.pending) return;
								action.run(async (ctx) => {
									await write.manage(
										{
											action: "Rename",
											title: name.trim(),
											expected: title,
											id,
										},
										ctx,
									);
									close();
								});
							}}
						>
							<Input
								required
								aria-label="Rename thread"
								value={name}
								maxLength={240}
								onChange={(e) => change(e.target.value)}
							/>
							<ErrorLine text={action.error} />
							<div className="qp-form-actions">
								<Button
									hierarchy="secondary"
									density="compact"
									type="button"
									onClick={close}
								>
									Cancel
								</Button>
								<Button
									hierarchy="primary"
									density="compact"
									type="submit"
									disabled={!name.trim() || action.pending}
								>
									Save name
								</Button>
							</div>
						</form>
					</Modal.Popup>
				</Modal.Viewport>
			</Modal.Portal>
		</Modal.Root>
	);
}
