import { PDFDataRangeTransport } from "pdfjs-dist";
import { tokenizePDF } from "./pdf";

test("cancelling a real PDF.js loading task aborts its pending transport", async () => {
	let requested!: () => void;
	const requestStarted = new Promise<void>((resolve) => (requested = resolve));
	let transportAborted = false;
	class StalledTransport extends PDFDataRangeTransport {
		requestDataRange() {
			requested();
		}
		abort() {
			transportAborted = true;
		}
	}

	const transport = new StalledTransport(100000, new Uint8Array());
	const controller = new AbortController();
	const loading = tokenizePDF({ range: transport, disableStream: true }, controller.signal);
	let timeout: ReturnType<typeof setTimeout> | undefined;
	try {
		await Promise.race([
			requestStarted,
			loading.then(async ([, destroy]) => {
				await destroy();
				throw new Error("The stalled PDF unexpectedly loaded");
			}),
			new Promise<never>((_, reject) => {
				timeout = setTimeout(() => reject(new Error("PDF.js did not request a range")), 10000);
			}),
		]);
		controller.abort();
		await expect(loading).rejects.toMatchObject({ name: "AbortError" });
		expect(transportAborted).toBe(true);
	} finally {
		if (timeout) clearTimeout(timeout);
		controller.abort();
		await loading.catch(() => {});
	}
}, 15000);
