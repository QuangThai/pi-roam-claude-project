import { useLayoutEffect, useRef } from "react";

export function useTabStrip(
	overviewTab: string,
	visible: boolean,
	scheduleOpen: boolean,
) {
	const tabStrip = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const strip = tabStrip.current;
		if (!strip || !visible) return;
		function reveal() {
			if (!strip) return;
			const current = strip.querySelector<HTMLElement>(
				'[aria-selected="true"]',
			);
			if (!current) return;
			const view = strip.getBoundingClientRect(),
				item = current.getBoundingClientRect();
			if (item.right > view.right) strip.scrollLeft += item.right - view.right;
			else if (item.left < view.left) strip.scrollLeft -= view.left - item.left;
		}
		reveal();
		const resize = new ResizeObserver(reveal);
		resize.observe(strip);
		return () => resize.disconnect();
	}, [overviewTab, visible, scheduleOpen]);
	return tabStrip;
}
