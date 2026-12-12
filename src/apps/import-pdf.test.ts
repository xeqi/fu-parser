import { jest } from "@jest/globals";
import type { Token } from "../pdf/lexers/token";

const deferred = () => {
	let resolve!: () => void;
	const promise = new Promise<void>((done) => (resolve = done));
	return { promise, resolve };
};
type Deferred = ReturnType<typeof deferred>;

const makeDocument = (path: string) => {
	const pageReleased = deferred();
	const secondReleased = deferred();
	return {
		path,
		signal: undefined as AbortSignal | undefined,
		pageGate: undefined as Deferred | undefined,
		secondGate: undefined as Deferred | undefined,
		resultGate: undefined as Deferred | undefined,
		pageStarted: deferred(),
		secondStarted: deferred(),
		resultStarted: deferred(),
		resultFinished: deferred(),
		pageReleased,
		secondReleased,
		fail: false,
		duplicate: false,
		resultCount: 1,
		detectCleanup: jest.fn(() => true),
		pageCleanup: jest.fn(() => {
			pageReleased.resolve();
			return true;
		}),
		secondCleanup: jest.fn(() => {
			secondReleased.resolve();
			return true;
		}),
		destroy: jest.fn(async () => {}),
		save: jest.fn<(path: string) => Promise<void>>(async () => {}),
	};
};
type FakeDocument = ReturnType<typeof makeDocument>;
const documents = new Map<string, FakeDocument>();

const tokenizePDF = jest.fn(async (path: string, signal: AbortSignal) => {
	const doc = documents.get(path)!;
	doc.signal = signal;
	const withPage = async <R>(page: number, f: (tokens: Token[]) => Promise<R>): Promise<[R, () => boolean]> => {
		if (page === 1) {
			doc.pageStarted.resolve();
			await doc.pageGate?.promise;
		} else if (page === 2) {
			doc.secondStarted.resolve();
			await doc.secondGate?.promise;
		}
		const text = path;
		const tokens: Token[] = [{ kind: "String", string: text, font: "test" }];
		const cleanup = page === 1 ? doc.pageCleanup : page === 2 ? doc.secondCleanup : doc.detectCleanup;
		return [await f(tokens), cleanup];
	};
	return [withPage, doc.destroy] as const;
});

const importItems = jest.fn(
	async (
		withPage: <R>(page: number, f: (tokens: Token[]) => Promise<R>) => Promise<[R, () => boolean]>,
		_book: string,
	) => {
		const [path, cleanup] = await withPage(
			1,
			async (tokens) => (tokens[0] as Extract<Token, { kind: "String" }>).string,
		);
		const doc = documents.get(path)!;
		if (doc.fail) throw new Error("failed after a page was loaded");
		const result = { type: "success" as const, page: 1, results: [{ name: path }], save: doc.save, cleanup };
		if (doc.resultGate) {
			doc.resultStarted.resolve();
			await doc.resultGate.promise;
			doc.resultFinished.resolve();
		}
		if (doc.secondGate) {
			const [, secondCleanup] = await withPage(2, async () => null);
			return [result, { ...result, page: 2, cleanup: secondCleanup }];
		}
		if (doc.duplicate) return [result, { ...result }];
		return Array.from({ length: doc.resultCount }, (_, index) => ({ ...result, page: index + 1 }));
	},
);

const emptyImporter = jest.fn(async (..._args: unknown[]) => []);
jest.unstable_mockModule("pdfjs-dist", () => ({ GlobalWorkerOptions: {} }));
jest.unstable_mockModule("../pdf/lexers/pdf", () => ({ tokenizePDF }));
jest.unstable_mockModule("./pdf-importers/import-items", () => ({ importItems }));
jest.unstable_mockModule("./pdf-importers/import-core-rulebook", () => ({
	importCoreRulebook: emptyImporter,
	importCoreBestiary: emptyImporter,
	importCoreBasicEquipment: emptyImporter,
	importHighFantasyBestiary: emptyImporter,
	importTechnoFantasyBestiary: emptyImporter,
	importNaturalFantasyBestiary: emptyImporter,
	importBestiaryVol1: emptyImporter,
}));

class FakeApplication {
	constructor(_options?: unknown) {}
	render() {}
	async close() {
		this._onClose();
	}
	protected _onClose() {}
}
Object.defineProperty(globalThis, "foundry", {
	configurable: true,
	value: {
		applications: { api: { ApplicationV2: FakeApplication, HandlebarsApplicationMixin: (base: unknown) => base } },
	},
});

const { ImportPDFApplication, bookTypes } = await import("./import-pdf");
type App = InstanceType<typeof ImportPDFApplication>;
const makeApp = () =>
	new ImportPDFApplication({
		pdfPath: "",
		actorImagePath: "actors",
		itemImagePath: "items",
		bookType: "FUHF",
		parseResults: [],
		inProgress: false,
		bookTypes,
	});
const submit = (app: App, pdfPath: string, bookType: App["object"]["bookType"] = app.object.bookType) =>
	ImportPDFApplication.DEFAULT_OPTIONS.form.handler.call(
		app,
		{} as Event,
		{} as HTMLFormElement,
		{
			object: {
				pdfPath,
				bookType,
				actorImagePath: app.object.actorImagePath,
				itemImagePath: app.object.itemImagePath,
			},
		} as unknown as FormDataExtended,
	);
const importNow = (app: App) => ImportPDFApplication.DEFAULT_OPTIONS.actions.import.call(app);

beforeEach(() => {
	documents.clear();
	jest.clearAllMocks();
});

test("keeps the newest preview and releases an older page that finishes late", async () => {
	const old = makeDocument("old.pdf");
	old.pageGate = deferred();
	const current = makeDocument("current.pdf");
	documents.set(old.path, old);
	documents.set(current.path, current);
	const app = makeApp();

	const oldSubmission = submit(app, old.path);
	await old.pageStarted.promise;
	await submit(app, current.path);
	await oldSubmission;
	expect(old.signal?.aborted).toBe(true);
	expect(old.destroy).toHaveBeenCalledTimes(1);
	expect(app.object.parseResults).toMatchObject([{ results: [{ name: current.path }] }]);

	old.pageGate.resolve();
	await old.pageReleased.promise;
	expect(old.pageCleanup).toHaveBeenCalledTimes(1);
	expect(app.object.parseResults).toMatchObject([{ results: [{ name: current.path }] }]);
	await app.close();
	expect(current.pageCleanup).toHaveBeenCalledTimes(1);
	expect(current.destroy).toHaveBeenCalledTimes(1);
});

test("a late FUCR result cannot replace the selected FUTF preview", async () => {
	const core = makeDocument("FUCR.pdf");
	core.resultGate = deferred();
	core.resultCount = 51;
	const techno = makeDocument("FUTF.pdf");
	techno.resultCount = 23;
	documents.set(core.path, core);
	documents.set(techno.path, techno);
	const app = makeApp();

	const coreSubmission = submit(app, core.path, "FUCR");
	await core.resultStarted.promise;
	await submit(app, techno.path, "FUTF");
	await coreSubmission;
	expect(core.signal?.aborted).toBe(true);
	expect(core.pageCleanup).toHaveBeenCalledTimes(1);
	expect(core.destroy).toHaveBeenCalledTimes(1);

	core.resultGate.resolve();
	await core.resultFinished.promise;
	await new Promise<void>((resolve) => setImmediate(resolve));
	expect(app.object.bookType).toBe("FUTF");
	expect(app.object.parseResults).toHaveLength(23);
	for (const result of app.object.parseResults) expect(result).toMatchObject({ results: [{ name: "FUTF.pdf" }] });
	await app.close();
	expect(techno.pageCleanup).toHaveBeenCalledTimes(1);
	expect(techno.destroy).toHaveBeenCalledTimes(1);
});

test("closing a pending preview releases acquired and late-arriving pages", async () => {
	const doc = makeDocument("pending.pdf");
	doc.secondGate = deferred();
	documents.set(doc.path, doc);
	const app = makeApp();
	const pending = submit(app, doc.path);
	await doc.secondStarted.promise;
	expect(doc.pageCleanup).not.toHaveBeenCalled();

	await app.close();
	await pending;
	expect(doc.pageCleanup).toHaveBeenCalledTimes(1);
	expect(doc.destroy).toHaveBeenCalledTimes(1);
	doc.secondGate.resolve();
	await doc.secondReleased.promise;
	expect(doc.secondCleanup).toHaveBeenCalledTimes(1);
	expect(app.object.parseResults).toEqual([]);
});

test("releases acquired pages when parsing fails and deduplicates shared cleanups", async () => {
	const failed = makeDocument("failed.pdf");
	failed.fail = true;
	documents.set(failed.path, failed);
	const app = makeApp();
	await expect(submit(app, failed.path)).rejects.toThrow("failed after a page was loaded");
	expect(failed.pageCleanup).toHaveBeenCalledTimes(1);
	expect(failed.destroy).toHaveBeenCalledTimes(1);

	const shared = makeDocument("shared.pdf");
	shared.duplicate = true;
	documents.set(shared.path, shared);
	await submit(app, shared.path);
	await app.close();
	expect(shared.pageCleanup).toHaveBeenCalledTimes(1);
	expect(shared.destroy).toHaveBeenCalledTimes(1);
});

test("defers cleanup until a running save finishes and ignores changes and duplicate imports", async () => {
	const doc = makeDocument("saving.pdf");
	const saveStarted = deferred();
	const finishSave = deferred();
	doc.save.mockImplementation(async () => {
		saveStarted.resolve();
		await finishSave.promise;
	});
	documents.set(doc.path, doc);
	const app = makeApp();
	app.object.itemImagePath = "\\uploads\\items\\";
	await submit(app, doc.path);

	const saving = importNow(app);
	await saveStarted.promise;
	await submit(app, "another.pdf");
	await importNow(app);
	expect(doc.save).toHaveBeenCalledTimes(1);
	expect(doc.save).toHaveBeenCalledWith("uploads/items");
	expect(app.object.pdfPath).toBe(doc.path);
	await app.close();
	expect(doc.pageCleanup).not.toHaveBeenCalled();
	expect(doc.destroy).not.toHaveBeenCalled();

	finishSave.resolve();
	await saving;
	expect(doc.pageCleanup).toHaveBeenCalledTimes(1);
	expect(doc.destroy).toHaveBeenCalledTimes(1);
});

test("a failed save leaves the preview available for retry", async () => {
	const doc = makeDocument("retry.pdf");
	doc.save.mockRejectedValueOnce(new Error("save failed"));
	documents.set(doc.path, doc);
	const app = makeApp();
	await submit(app, doc.path);

	await expect(importNow(app)).rejects.toThrow("save failed");
	expect(app.object.inProgress).toBe(false);
	expect(app.object.parseResults).toHaveLength(1);
	expect(doc.destroy).not.toHaveBeenCalled();
	await app.close();
	expect(doc.pageCleanup).toHaveBeenCalledTimes(1);
	expect(doc.destroy).toHaveBeenCalledTimes(1);
});
