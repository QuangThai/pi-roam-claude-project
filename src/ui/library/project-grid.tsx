import { Button } from "@earendil-works/elanor-react";
import { type ReactNode, useEffect, useRef, useState } from "react";

const pageSize = 48;

export function ProjectGrid<T>({
	items,
	children,
}: {
	items: readonly T[];
	children: (row: T) => ReactNode;
}) {
	const [limit, setLimit] = useState(pageSize);
	const more = useRef<HTMLButtonElement>(null);
	const grid = useRef<HTMLDivElement>(null);
	const remaining = items.length - limit;
	useEffect(() => {
		const button = more.current;
		if (!button || typeof IntersectionObserver === "undefined") return;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (entry?.isIntersecting && button !== document.activeElement) {
					setLimit(limit + pageSize);
				}
			},
			{ rootMargin: "240px" },
		);
		observer.observe(button);
		return () => observer.disconnect();
	}, [limit, remaining]);
	return (
		<>
			<div className="qp-grid" ref={grid} tabIndex={-1}>
				{items.slice(0, limit).map(children)}
			</div>
			{remaining > 0 && (
				<Button
					hierarchy="tertiary"
					density="compact"
					type="button"
					className="qp-show-more"
					ref={more}
					onClick={() => {
						// Keep focus inside the dialog while the last Show more button unmounts.
						grid.current?.focus({ preventScroll: true });
						setLimit(limit + pageSize);
						requestAnimationFrame(() =>
							grid.current?.children[limit]?.querySelector("button")?.focus(),
						);
					}}
				>
					Show more ({remaining} remaining)
				</Button>
			)}
		</>
	);
}
