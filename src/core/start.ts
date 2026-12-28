/**
 * Creates, starts and queues each new thread. A retry repeats every step with the same ids, so a thread whose session
 * was created before a failure still receives its assignment. The server ignores steps it has already done.
 */
export async function startThreads(
	titles: Iterable<string>,
	{
		idOf,
		requests,
		add,
		provision,
		enqueue,
	}: {
		idOf: (title: string) => string;
		requests: Map<string, string>;
		add: (id: string, title: string) => Promise<unknown>;
		provision?: (id: string) => Promise<unknown>;
		enqueue: (id: string, request: string) => Promise<unknown>;
	},
) {
	for (const title of titles) {
		const id = idOf(title);
		await add(id, title);
		if (!provision) continue;
		await provision(id);
		const request = requests.get(id) ?? crypto.randomUUID();
		requests.set(id, request);
		await enqueue(id, request);
	}
}
