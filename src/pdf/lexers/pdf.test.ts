import { jest } from "@jest/globals";

const getDocument = jest.fn<() => { promise: Promise<unknown>; destroy: () => Promise<void> }>();
jest.unstable_mockModule("pdfjs-dist", () => ({ getDocument }));

const { tokenizePDF } = await import("./pdf");

beforeEach(() => getDocument.mockReset());

test("cancels a pending PDF loading task and releases it", async () => {
	const destroy = jest.fn(async () => {});
	getDocument.mockReturnValue({ promise: new Promise(() => {}), destroy });
	const controller = new AbortController();
	const loading = tokenizePDF("pending.pdf", controller.signal);

	controller.abort();

	await expect(loading).rejects.toMatchObject({ name: "AbortError" });
	expect(destroy).toHaveBeenCalledTimes(1);
});

test("releases a loading task that fails and does not start an already cancelled one", async () => {
	const destroy = jest.fn(async () => {});
	getDocument.mockReturnValue({ promise: Promise.reject(new Error("load failed")), destroy });
	await expect(tokenizePDF("broken.pdf")).rejects.toThrow("load failed");
	expect(destroy).toHaveBeenCalledTimes(1);

	getDocument.mockClear();
	const controller = new AbortController();
	controller.abort();
	await expect(tokenizePDF("cancelled.pdf", controller.signal)).rejects.toMatchObject({
		name: "AbortError",
	});
	expect(getDocument).not.toHaveBeenCalled();
});
