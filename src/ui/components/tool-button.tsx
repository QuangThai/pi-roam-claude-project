import {
	IconButton,
	type IconButtonProps,
	Tooltip,
} from "@earendil-works/elanor-react";

export function ToolButton({ children, title, ...props }: IconButtonProps) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={<IconButton {...props} />}>
				{children}
			</Tooltip.Trigger>
			<Tooltip.Portal>
				<Tooltip.Positioner side="bottom">
					<Tooltip.Popup>{title ?? props["aria-label"]}</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}
