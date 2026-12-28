import { Button, Modal } from "@earendil-works/elanor-react";
import { useState } from "react";

export function useDiscard() {
	const [pending, ask] = useState<(() => void) | null>(null);
	function dismiss(dirty: boolean, leave: () => void) {
		if (dirty) ask(() => leave);
		else leave();
	}
	const prompt = pending && (
		<Modal.Root
			open
			onOpenChange={(open) => {
				if (!open) ask(null);
			}}
		>
			<Modal.Portal>
				<Modal.Backdrop />
				<Modal.Viewport>
					<Modal.Popup className="qp-discard">
						<Modal.Title>Discard unsaved changes?</Modal.Title>
						<div>
							<Button
								type="button"
								hierarchy="primary"
								density="compact"
								onClick={() => ask(null)}
							>
								Keep editing
							</Button>
							<Button
								type="button"
								hierarchy="secondary"
								density="compact"
								onClick={() => {
									ask(null);
									pending();
								}}
							>
								Discard changes
							</Button>
						</div>
					</Modal.Popup>
				</Modal.Viewport>
			</Modal.Portal>
		</Modal.Root>
	);
	return { dismiss, prompt };
}
