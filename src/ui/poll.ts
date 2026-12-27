// SDK actions settle with a result. Only use this for reads or idempotent registration.
// Returning zero stops periodic checks until the next visibility or connection change.
export function poll<T>(
	read: () => Promise<{ kind: "done"; value: T } | { kind: "failed" | "busy" }>,
	receive: (value: T) => number,
) {
	let stopped = false,
		running = false,
		retry = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	async function refresh() {
		if (stopped || running) return;
		clearTimeout(timer);
		running = true;
		const result = await read();
		running = false;
		if (stopped) return;
		let delay: number;
		if (result.kind === "done") {
			retry = 0;
			delay = receive(result.value);
		} else {
			retry = Math.min(15000, retry ? retry * 2 : 1500);
			delay = retry;
		}
		if (delay && !document.hidden) timer = setTimeout(refresh, delay);
	}
	function wake() {
		clearTimeout(timer);
		if (!document.hidden) void refresh();
	}
	document.addEventListener("visibilitychange", wake);
	window.addEventListener("online", wake);
	void refresh();
	return () => {
		stopped = true;
		clearTimeout(timer);
		document.removeEventListener("visibilitychange", wake);
		window.removeEventListener("online", wake);
	};
}
