import { jest } from "@jest/globals";
import { saveImage } from "./project-fu";

const setupImageUpload = () => {
	let smoothingAtDraw = true;
	const context = {
		imageSmoothingEnabled: true,
		drawImage: jest.fn(() => {
			smoothingAtDraw = context.imageSmoothingEnabled;
		}),
	};
	const canvas = {
		width: 0,
		height: 0,
		getContext: jest.fn(() => context),
		toBlob: (callback: (blob: Blob | null) => void) => callback(new Blob(["image"], { type: "image/png" })),
	};
	const upload = jest.fn(async () => ({ path: "uploaded/icon.png" }));
	Object.defineProperty(globalThis, "document", {
		configurable: true,
		value: { createElement: jest.fn(() => canvas) },
	});
	Object.defineProperty(globalThis, "foundry", {
		configurable: true,
		value: { applications: { apps: { FilePicker: { implementation: { upload } } } } },
	});
	return { canvas, context, upload, smoothingAtDraw: () => smoothingAtDraw };
};

afterEach(() => {
	Reflect.deleteProperty(globalThis, "document");
	Reflect.deleteProperty(globalThis, "foundry");
});

test("enlarges a 16x16 icon without smoothing before uploading it", async () => {
	const { canvas, context, upload, smoothingAtDraw } = setupImageUpload();
	const bitmap = {};
	const image = { width: 16, height: 16, bitmap };

	await expect(saveImage(image, "icon.png", "")).resolves.toBe("uploaded/icon.png");

	expect([canvas.width, canvas.height]).toEqual([256, 256]);
	expect(smoothingAtDraw()).toBe(false);
	expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 256, 256);
	expect(upload).toHaveBeenCalledWith("data", "", expect.any(File), {}, { notify: false });
});

test.each([
	[64, 64],
	[16, 32],
])("preserves the original %ix%i image", async (width, height) => {
	const { canvas, context, smoothingAtDraw } = setupImageUpload();
	const bitmap = {};
	const image = { width, height, bitmap };

	await expect(saveImage(image, "image.png", "")).resolves.toBe("uploaded/icon.png");

	expect([canvas.width, canvas.height]).toEqual([width, height]);
	expect(smoothingAtDraw()).toBe(true);
	expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0);
});
