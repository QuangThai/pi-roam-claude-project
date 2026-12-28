import { Dropdown } from "@earendil-works/elanor-react";
import { usePopup } from "@earendil-works/pi-roam/v1/web";
import { useId, useState } from "react";

type Option = { value: string; label: string };
export function projectOptions(
	rows: readonly { thing: string; name: string }[],
) {
	const seen = new Set<string>(),
		duplicates = new Set<string>();
	for (const { name } of rows) {
		if (seen.has(name)) duplicates.add(name);
		seen.add(name);
	}
	return [
		{ value: "", label: "Choose a project" },
		...rows.map(({ thing, name }) => ({
			value: thing,
			label: duplicates.has(name) ? `${name} · ${thing.slice(-6)}` : name,
		})),
	];
}

export function Choice({
	caption,
	className,
	label,
	value,
	options,
	onPick,
	disabled,
	required,
}: {
	caption?: string;
	className?: string;
	label: string;
	value: string;
	options: readonly (string | Option)[];
	onPick: (value: string) => void;
	disabled?: boolean;
	required?: boolean;
}) {
	const items = options.map((item) =>
		typeof item === "string" ? { value: item, label: item } : item,
	);
	const popup = usePopup();
	const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
	const id = useId();
	const control = (
		<Dropdown.Root<string>
			items={items}
			value={value}
			disabled={disabled}
			required={required}
			open={popup.open}
			onOpenChange={popup.onOpenChange}
			onValueChange={(next, details) => {
				if (popup.open && details.reason !== "item-press") return;
				if (
					next !== null &&
					next !== value &&
					items.some((item) => item.value === next)
				)
					onPick(next);
			}}
		>
			<Dropdown.Trigger
				id={id}
				ref={setTrigger}
				className="qp-dropdown"
				aria-label={label}
				data-choice={value}
				title={items.find((item) => item.value === value)?.label}
			>
				<Dropdown.Value className="qp-dropdown-text" />
				<Dropdown.Icon />
			</Dropdown.Trigger>
			<Dropdown.Portal container={trigger?.closest("dialog") ?? undefined}>
				<Dropdown.Positioner align="start" alignItemWithTrigger={false}>
					<Dropdown.Popup>
						<Dropdown.List>
							{items.map((item) => (
								<Dropdown.Item key={item.value} value={item.value}>
									<Dropdown.ItemText>{item.label}</Dropdown.ItemText>
									<Dropdown.ItemIndicator />
								</Dropdown.Item>
							))}
						</Dropdown.List>
					</Dropdown.Popup>
				</Dropdown.Positioner>
			</Dropdown.Portal>
		</Dropdown.Root>
	);
	return caption ? (
		<label className={className} htmlFor={id}>
			{caption}
			{control}
		</label>
	) : (
		control
	);
}
