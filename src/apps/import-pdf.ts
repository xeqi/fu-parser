import * as pdfjsLib from "pdfjs-dist";
import { tokenizePDF } from "../pdf/lexers/pdf";
import {
	importCoreRulebook,
	importCoreBestiary,
	importCoreBasicEquipment,
	importHighFantasyBestiary,
	importTechnoFantasyBestiary,
	importNaturalFantasyBestiary,
	importBestiaryVol1,
} from "./pdf-importers/import-core-rulebook";
import { importItems } from "./pdf-importers/import-items";
import { normalizeImagePath } from "../external/project-fu";

// Relative url that foundry serves for the compiled webworker
pdfjsLib.GlobalWorkerOptions.workerSrc = "modules/fu-parser/pdf.worker.js";

// Foundry v10 creates these methods, but pdfjs does not like extra methods on Object that are enumerable,
// so fix the compatibility issue
for (const prop of ["deepFlatten", "equals", "partition", "filterJoin", "findSplice"]) {
	Object.defineProperty(Array.prototype, prop, {
		enumerable: false,
	});
}

export type ParseResult = { page: number } & (
	| { type: "success"; isActor?: boolean; save: (imagePath: string) => Promise<void>; cleanup: () => boolean }
	| { type: "failure"; errors: { found: string; error: string; distance: number }[] }
	| { type: "too many"; count: number; errors: { found: string; error: string; distance: number }[] }
);

const parsePdf = async (
	pdfPath: string,
	bookType: BookType,
	signal: AbortSignal,
): Promise<[ParseResult[], () => Promise<void>]> => {
	const [withPage, destroy] = await tokenizePDF(pdfPath, signal);
	const cleanups = new Set<() => boolean>();
	let disposed = false;
	let destroying: Promise<void> | undefined;
	const dispose = () =>
		(destroying ??= (async () => {
			disposed = true;
			for (const cleanup of cleanups) {
				try {
					cleanup();
				} catch (error) {
					console.error("Could not release PDF page", error);
				}
			}
			await destroy();
		})());
	const trackedWithPage: typeof withPage = async (pageNum, f) => {
		if (disposed) throw new DOMException("PDF import cancelled", "AbortError");
		const [result, cleanup] = await withPage(pageNum, f);
		let cleaned = false;
		let cleanupResult = false;
		const release = () => {
			if (!cleaned) {
				cleaned = true;
				cleanups.delete(release);
				cleanupResult = cleanup();
			}
			return cleanupResult;
		};
		if (disposed) {
			try {
				release();
			} catch (error) {
				console.error("Could not release PDF page", error);
			}
			throw new DOMException("PDF import cancelled", "AbortError");
		}
		cleanups.add(release);
		return [result, release];
	};
	let onAbort: () => void;
	const aborted = new Promise<never>((_, reject) => {
		onAbort = () => {
			void dispose().catch((error) => console.error("Could not release PDF document", error));
			reject(new DOMException("PDF import cancelled", "AbortError"));
		};
		if (signal.aborted) onAbort();
		else signal.addEventListener("abort", onAbort, { once: true });
	});

	try {
		const parsing = (async (): Promise<ParseResult[]> => {
			switch (bookType) {
				case "FUCR_LEGACY":
					return importCoreRulebook(trackedWithPage);
				case "FUCR":
					return [
						...(await importItems(trackedWithPage, bookType)),
						...(await importCoreBasicEquipment(trackedWithPage)),
						...(await importCoreBestiary(trackedWithPage)),
					];
				case "FUHF":
					return [
						...(await importItems(trackedWithPage, bookType)),
						...(await importHighFantasyBestiary(trackedWithPage)),
					];
				case "FUTF":
					return [
						...(await importItems(trackedWithPage, bookType)),
						...(await importTechnoFantasyBestiary(trackedWithPage)),
					];
				case "FUNF":
					return [
						...(await importItems(trackedWithPage, bookType)),
						...(await importNaturalFantasyBestiary(trackedWithPage)),
					];
				case "FUBA":
					return importBestiaryVol1(trackedWithPage);
			}
		})();
		return [await Promise.race([parsing, aborted]), dispose];
	} catch (error) {
		try {
			await dispose();
		} catch (cleanupError) {
			console.error("Could not release PDF document", cleanupError);
		}
		throw error;
	} finally {
		signal.removeEventListener("abort", onAbort!);
	}
};

const releasePDFResources = async (results: ParseResult[], destroy?: () => Promise<void>) => {
	const cleanups = new Set(
		results.filter((result): result is Extract<ParseResult, { type: "success" }> => result.type === "success")
			.map((result) => result.cleanup),
	);
	for (const cleanup of cleanups) {
		try {
			cleanup();
		} catch (error) {
			console.error("Could not release PDF page", error);
		}
	}
	try {
		await destroy?.();
	} catch (error) {
		console.error("Could not release PDF document", error);
	}
};

export type BookType = (typeof BOOK_TYPES)[number];
export const BOOK_TYPES = ["FUCR", "FUCR_LEGACY", "FUHF", "FUTF", "FUNF", "FUBA"] as const;
export const bookTypes = {
	FUCR: "Core Rulebook (v1.1)",
	FUCR_LEGACY: "Core Rulebook (v1.02)",
	FUHF: "High Fantasy Atlas (v1.1)",
	FUTF: "Techno Fantasy Atlas (v1.1)",
	FUNF: "Natural Fantasy Atlas (v1.1)",
	FUBA: "Bestiary Vol.1",
};

type ImportPDFSubmissionData = {
	pdfPath: string;
	actorImagePath: string;
	itemImagePath: string;
	bookType: BookType;
};

type ImportPDFData = ImportPDFSubmissionData & {
	parseResults: ParseResult[];
	destroy?: () => Promise<void>;
	inProgress: boolean;
	bookTypes: Record<BookType, string>;
};

export class ImportPDFApplication extends foundry.applications.api.HandlebarsApplicationMixin(
	foundry.applications.api.ApplicationV2,
) {
	object: ImportPDFData;
	#previewGeneration = 0;
	#previewAbort?: AbortController;
	#closed = false;

	constructor(object: ImportPDFData, options?: Partial<foundry.applications.api.ApplicationConfiguration>) {
		super(options);
		this.object = object;
	}

	static DEFAULT_OPTIONS = {
		id: "fu-parser-import-pdf",
		tag: "form",
		classes: ["fu-parser"],
		window: {
			title: "Fabula Ultima PDF importer",
			resizable: true,
		},
		position: {
			width: 450,
			height: 700,
		},
		form: {
			handler: ImportPDFApplication.#onSubmit,
			submitOnChange: true,
			closeOnSubmit: false,
		},
		actions: {
			import: ImportPDFApplication.#onImport,
			toggleCollapse: ImportPDFApplication.#onToggleCollapse,
		},
	};

	static PARTS = {
		form: { template: "modules/fu-parser/templates/import-pdf.hbs", scrollable: [".fu-parser-parse-list"] },
	};

	static async #onSubmit(
		this: ImportPDFApplication,
		_event: Event,
		_form: HTMLFormElement,
		formData: FormDataExtended,
	) {
		if (this.#closed || this.object.inProgress) return;
		const data = formData.object as ImportPDFSubmissionData;
		if (data.actorImagePath != this.object.actorImagePath) {
			this.object.actorImagePath = data.actorImagePath;
			if (!this.object.itemImagePath && data.actorImagePath) {
				this.object.itemImagePath = data.actorImagePath;
			}
		}

		if (data.itemImagePath != this.object.itemImagePath) {
			this.object.itemImagePath = data.itemImagePath;
		}

		if (data.pdfPath != this.object.pdfPath || data.bookType != this.object.bookType) {
			const generation = ++this.#previewGeneration;
			this.#previewAbort?.abort();
			this.#previewAbort = undefined;
			const cleanup = this.cleanupPDFResources();
			this.object.pdfPath = data.pdfPath;
			this.object.bookType = data.bookType;
			const { pdfPath, bookType } = this.object;
			this.render();
			await cleanup;
			if (this.#closed || generation !== this.#previewGeneration) return;
			if (pdfPath !== "") {
				const controller = new AbortController();
				this.#previewAbort = controller;
				try {
					const [results, destroy] = await parsePdf(pdfPath, bookType, controller.signal);
					if (this.#closed || generation !== this.#previewGeneration) {
						await releasePDFResources(results, destroy);
						return;
					}
					this.object.parseResults = results;
					this.object.destroy = destroy;
				} catch (error) {
					if (this.#closed || generation !== this.#previewGeneration) return;
					throw error;
				} finally {
					if (this.#previewAbort === controller) this.#previewAbort = undefined;
				}
			}
		}
		this.render();
	}

	static async #onImport(this: ImportPDFApplication) {
		if (this.#closed || this.object.inProgress || this.object.parseResults.length === 0) return;
		this.object.inProgress = true;
		this.render();
		try {
			const actorImagePath = normalizeImagePath(this.object.actorImagePath);
			const itemImagePath = normalizeImagePath(this.object.itemImagePath);
			for (const p of this.object.parseResults) {
				if (p.type === "success") {
					const imagePath = p.isActor ? actorImagePath : itemImagePath;
					await p.save(imagePath);
				}
			}
			if (!this.#closed) await this.close();
		} finally {
			this.object.inProgress = false;
			if (this.#closed) await this.cleanupPDFResources();
			else this.render();
		}
	}

	static #onToggleCollapse(this: ImportPDFApplication, _event: PointerEvent, target: HTMLElement) {
		target.classList.toggle("fu-parser-active");
		const content = target.nextElementSibling as HTMLElement | null;
		if (content?.style.maxHeight) {
			content.style.maxHeight = "";
		} else if (content) {
			content.style.maxHeight = content.scrollHeight + "px";
		}
	}

	protected async _prepareContext(): Promise<ImportPDFData & { disabled: boolean }> {
		return {
			...this.object,
			disabled:
				this.object.actorImagePath === "" ||
				this.object.itemImagePath === "" ||
				this.object.pdfPath === "" ||
				this.object.parseResults.length == 0 ||
				this.object.inProgress,
		};
	}

	protected _onClose() {
		this.#closed = true;
		this.#previewGeneration++;
		this.#previewAbort?.abort();
		this.#previewAbort = undefined;
		if (!this.object.inProgress) void this.cleanupPDFResources();
	}

	private cleanupPDFResources() {
		const { parseResults, destroy } = this.object;
		this.object.parseResults = [];
		delete this.object.destroy;
		return releasePDFResources(parseResults, destroy);
	}
}
