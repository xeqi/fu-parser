import { Image, WeaponCategory } from "../pdf/model/common";
import { adaptSpellSystem } from "./system-compat";

/* eslint-disable @typescript-eslint/no-namespace */
declare global {
	const game: {
		packs: { get(id: string): CompendiumPack | undefined };
		folders: Collection<Folder>;
		user: { isGM: boolean };
		items: Collection<Item>;
		version: string;
	};
	const CONFIG: { Item?: { dataModels?: Record<string, unknown> } };
	const Hooks: {
		on(s: "renderSettings", f: (app: unknown, html: HTMLElement | ArrayLike<HTMLElement>) => unknown): null;
	};
	const Folder: { create(payload: { name: string; type: string; folder?: string }): Promise<Folder> };
	const Item: { create<T extends Item>(payload: T): Promise<T & Document> };
	const Actor: { create<T extends Actor>(payload: T): Promise<T & Document> };
	type UploadResult = { path: string } | null | false | Record<string, never>;
	interface FilePickerImpl {
		/**
		 * Dispatch a POST request to the server containing a directory path and a file to upload
		 * @param {string} source   The data source to which the file should be uploaded
		 * @param {string} path     The destination path
		 * @param {File} file       The File object to upload
		 * @param {object} [body={}]  Additional file upload options sent in the POST body
		 * @param {object} [options]  Additional options to configure how the method behaves
		 * @param {boolean} [options.notify=true] Display a UI notification when the upload is processed
		 * @returns {Promise<object>}  The response object
		 */
		upload(
			source: string,
			path: string,
			file: File,
			body?: { [key: string]: string | Blob },
			options?: { notify?: boolean },
		): Promise<UploadResult>;
		createDirectory(source: string, target: string, options?: { [key: string]: unknown }): Promise<string>;
		browse(
			source: string,
			target: string,
			options?: { [key: string]: unknown },
		): Promise<{ target: string; dirs: string[]; files: string[] }>;
	}
	// v13 namespaced locations for helpers whose bare globals are removed in v15.
	namespace foundry.applications.apps {
		const FilePicker: { implementation: FilePickerImpl };
	}
	namespace foundry.utils {
		function duplicate<T>(original: T): T;
	}
	const ui: {
		notifications: {
			error(message: string, options?: { permanent?: boolean }): void;
			warn(message: string, options?: { permanent?: boolean }): void;
			info(message: string, options?: { permanent?: boolean }): void;
		};
	};
	class FormDataExtended extends FormData {
		object: Record<string, unknown>;
	}
	namespace foundry.applications.api {
		type ApplicationConfiguration = {
			id: string;
			classes: string[];
			tag: string;
			window: Partial<{
				title: string;
				icon: string | false;
				resizable: boolean;
				minimizable: boolean;
				contentClasses: string[];
			}>;
			position: Partial<{
				width: number | "auto";
				height: number | "auto";
				top: number;
				left: number;
			}>;
			actions: Record<string, (this: never, event: PointerEvent, target: HTMLElement) => unknown>;
			form: Partial<{
				handler: (this: never, event: Event, form: HTMLFormElement, formData: FormDataExtended) => unknown;
				submitOnChange: boolean;
				closeOnSubmit: boolean;
			}>;
		};
		type RenderOptions = { force?: boolean; [key: string]: unknown };
		type HandlebarsTemplatePart = { template: string; classes?: string[]; scrollable?: string[] };
		class ApplicationV2 {
			constructor(options?: Partial<ApplicationConfiguration>);
			static DEFAULT_OPTIONS: Partial<ApplicationConfiguration>;
			options: ApplicationConfiguration;
			get element(): HTMLElement;
			render(options?: boolean | RenderOptions): Promise<this>;
			close(options?: unknown): Promise<this>;
			protected _prepareContext(options: RenderOptions): Promise<Record<string, unknown>>;
			protected _onRender(context: Record<string, unknown>, options: RenderOptions): void;
			protected _onClose(options: RenderOptions): void;
		}
		function HandlebarsApplicationMixin<TBase extends typeof ApplicationV2>(
			Base: TBase,
		): TBase & { PARTS: Record<string, HandlebarsTemplatePart> };
	}
}
/* eslint-enable @typescript-eslint/no-namespace */

type CompendiumIndexEntry = { _id: string; name: string; flags?: { core?: { sourceId?: string } } };

type CompendiumPack = {
	getIndex(options?: { fields?: string[] }): Promise<Collection<CompendiumIndexEntry>>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	getDocument(id: string): Promise<{ toObject(): any }>;
	getSingleItemByFuid?(fuid: string): Promise<FUItem | null>;
};

type Folder = {
	_id: string;
	name: string;
	type: string;
	getSubfolders(): Collection<Folder>;
};

type Document = {
	createEmbeddedDocuments<T extends Item>(type: "Item", data: T[]): Promise<T[]>;
	update(data: unknown): Promise<void>;
	rest(ip?: boolean): Promise<unknown>;
};

type Item = {
	name: string;
	img?: string;
	folder?: string;
	type: string;
};

type Actor = {
	type: string;
	name: string;
	img?: string;
	prototypeToken?: { texture: { src: string } };
	folder?: string;
};

type Collection<Q> = {
	contents: Array<Q>;
	[Symbol.iterator](): Iterator<Q>;
	find(f: (q: Q) => boolean): Q | null;
};

export type SpellSystem = Extract<FUItem, { type: "spell" }>["system"];

// projectfu 5.x (Foundry v14) restricts spell duration to fixed choices; older versions take free text.
const getSpellDurationChoices = (): string[] | null => {
	if (typeof CONFIG === "undefined") return null;
	type SpellModel = { schema?: { fields?: { duration?: { fields?: { value?: { choices?: unknown } } } } } };
	const model = CONFIG.Item?.dataModels?.spell as SpellModel | undefined;
	const choices = model?.schema?.fields?.duration?.fields?.value?.choices;
	if (Array.isArray(choices)) return choices.map(String);
	if (choices && typeof choices === "object") return Object.keys(choices);
	return null;
};

export const adaptSpell = (system: SpellSystem): SpellSystem => adaptSpellSystem(system, getSpellDurationChoices());

export const getFolder = async (folders: readonly string[], type: string) => {
	let folder: Folder | null = null;
	for (const folderName of folders) {
		if (folder) {
			folder =
				folder.getSubfolders().find((f) => f.name === folderName) ||
				(await Folder.create({ name: folderName, type, folder: folder._id }));
		} else {
			folder =
				game.folders.find((f) => f.name === folderName && f.type == type) ||
				(await Folder.create({ name: folderName, type }));
		}
	}
	return folder;
};

// Collapse a user-provided path into a clean relative path FilePicker accepts.
export const normalizeImagePath = (path: string): string =>
	path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\/+/, "").replace(/\/+$/, "");

const getFilePicker = (): FilePickerImpl => foundry.applications.apps.FilePicker.implementation;

const ensuredDirectories = new Set<string>();

// Create each missing segment of `path`, then confirm with browse. createDirectory
// throws both for existing dirs and real failures, so browse is what tells them apart.
const ensureDirectory = async (source: string, path: string): Promise<void> => {
	if (!path || ensuredDirectories.has(path)) return;
	let current = "";
	for (const segment of path.split("/").filter((s) => s.length > 0)) {
		current = current ? `${current}/${segment}` : segment;
		try {
			await getFilePicker().createDirectory(source, current, {});
		} catch {
			// Already exists, or failed for another reason.
		}
	}
	try {
		await getFilePicker().browse(source, path);
	} catch {
		throw new Error(
			`Could not create or access the image directory "${path}" under the "${source}" source. ` +
				`Check that the path is valid and that your user has permission to upload files.`,
		);
	}
	ensuredDirectories.add(path);
};

// Report a directory failure once per path.
const reportedDirectoryErrors = new Set<string>();
export const saveImage = async (img: Image, name: string, imagePath: string): Promise<string | false> => {
	const path = normalizeImagePath(imagePath);
	try {
		await ensureDirectory("data", path);
	} catch (err) {
		console.log(err);
		if (!reportedDirectoryErrors.has(path)) {
			reportedDirectoryErrors.add(path);
			ui.notifications.error(err instanceof Error ? err.message : String(err), { permanent: true });
		}
		return false;
	}
	try {
		const canvas = document.createElement("canvas");
		canvas.width = img.width;
		canvas.height = img.height;
		const ctx = canvas.getContext("2d");
		if (ctx !== null && "bitmap" in img) {
			ctx.drawImage(img.bitmap as ImageBitmap, 0, 0);

			const blob = await new Promise<Blob | null>(function (resolve, _reject) {
				canvas.toBlob(function (blob) {
					resolve(blob);
				});
			});
			if (blob) {
				const result = await getFilePicker().upload(
					"data",
					path,
					new File([blob], name),
					{},
					{ notify: false },
				);
				if (result && typeof result === "object" && "path" in result && typeof result.path === "string") {
					return result.path;
				}
			}
		}
	} catch (err) {
		console.log(err);
	}
	return false;
};

export type ATTR = "mig" | "wlp" | "dex" | "ins";
export type CATEGORY =
	"arcane" | "bow" | "flail" | "firearm" | "spear" | "thrown" | "heavy" | "dagger" | "brawling" | "sword";

// "untyped" exists in every supported projectfu release (2.4.0+).
type DamageType = "untyped" | "physical" | "air" | "bolt" | "dark" | "earth" | "fire" | "ice" | "light" | "poison";

type Base = {
	description: string;
	source?: string;
};
type SystemItem = {
	cost: { value: number };
};
type Defensive = {
	def: { value: number; attribute?: ATTR };
	mdef: { value: number; attribute?: ATTR };
	init: { value: number };
};

type Equippable = {
	isMartial: { value: boolean };
	quality?: { value: string };
	isEquipped?: { value: boolean; slot: string };
};

type Weaponize = {
	attributes: {
		primary: { value: ATTR };
		secondary: { value: ATTR };
	};
	accuracy: { value: number };
	damage: { value: number };
	type: { value: "melee" | "ranged" };
	category: { value: CATEGORY };
	hands: { value: "one-handed" | "two-handed" };
	damageType: { value: DamageType };
};

type RollInfo = {
	hasRoll: { value: boolean };
	rollInfo?: {
		useWeapon?: {
			accuracy: { value: boolean };
			damage: { value: boolean };
			hrZero: { value: boolean };
		};
		attributes?: {
			primary: { value: ATTR };
			secondary: { value: ATTR };
		};
		accuracy?: { value: number };
		damage?: {
			hasDamage: { value: boolean };
			value: number;
			type: { value: DamageType };
		};
	};
};

type HasBehavior = {
	isBehavior: boolean;
	weight: { value: number };
};

type HasProgress = {
	hasClock: { value: boolean };
	progress?: { current: number; step: number; max: number };
};

type Bonds = {
	name: string;
	admInf: string;
	loyMis: string;
	affHat: string;
	strength: number;
};

// Vehicle-related type definitions
export type VehicleFrameFeature = {
	frame: string;
	passengers: number;
	distanceMultiplier: number;
	moduleSlots: number;
	description: string;
};

export type WeaponModuleFeature = {
	quality: string;
	description: string;
	accuracy: {
		attr1: ATTR;
		attr2: ATTR;
		modifier: number;
		defense: string;
	};
	damage: {
		bonus: number;
		type: string;
	};
	type: "melee" | "ranged" | "shield";
	category: string;
	complex: boolean;
	shield?: {
		defense: number;
		magicDefense: number;
	};
};

export type ArmorModuleFeature = {
	martial: boolean;
	quality: string;
	defense: {
		modifier: number;
		attribute: string;
	};
	magicDefense: {
		modifier: number;
		attribute: string;
	};
	description: string;
};

export type SupportModuleFeature = {
	description: string;
	complex: boolean;
};

export type FUItem = Item &
	(
		| {
				type: "heroic";
				system: Base & {
					subtype: { value: string };
					class: { value: string };
				};
		  }
		| {
				type: "skill";
				system: Base & {
					level: { value: number; max: number };
				};
		  }
		| {
				type: "class";
				system: Base & {
					level: { value: number };
					benefits: {
						resources: {
							hp: { value: number };
							mp: { value: number };
							ip: { value: number };
						};
						martials: {
							melee: { value: boolean };
							ranged: { value: boolean };
							armor: { value: boolean };
							shields: { value: boolean };
						};
						rituals: {
							arcanism: { value?: boolean };
							chimerism: { value?: boolean };
							elementalism: { value?: boolean };
							entropism: { value?: boolean };
							ritualism: { value: boolean };
							spiritism: { value?: boolean };
						};
					};
				};
		  }
		| {
				type: "weapon";
				system: Base &
					SystemItem &
					Equippable &
					Weaponize &
					HasBehavior & {
						isCustomWeapon: { value: boolean };
					};
		  }
		| {
				type: "customWeapon";
				system: {
					description: string;
					source?: { value: string };
					fuid: string;
					isFavored: { value: boolean };
					showTitleCard: { value: boolean };
					cost: number;
					isMartial: boolean;
					defense: "def" | "mdef";
					isTransforming: boolean;
					activeForm: "primaryForm" | "secondaryForm";
					primaryForm: {
						def: number;
						mdef: number;
						attributes: {
							primary: ATTR;
							secondary: ATTR;
						};
						accuracy: number;
						damage: {
							value: number;
							type: DamageType;
						};
						type: "melee" | "ranged";
						category: WeaponCategory;
						name?: string;
					};
					secondaryForm: {
						def: number;
						mdef: number;
						attributes: {
							primary: ATTR;
							secondary: ATTR;
						};
						accuracy: number;
						damage: {
							value: number;
							type: DamageType;
						};
						type: "melee" | "ranged";
						category: WeaponCategory;
						name?: string;
					};
					traits: string[];
					slots: string;
					items: unknown[];
					summary: string;
					quality: string;
				};
		  }
		| {
				type: "armor" | "accessory" | "shield";
				system: Base & SystemItem & Equippable & Defensive & HasBehavior;
		  }
		| {
				type: "consumable";
				system: Base & { ipCost: { value: number } };
		  }
		| {
				type: "treasure";
				system: Base & {
					cost: { value: number };
					quantity: { value: number };
					origin?: { value: string };
				};
		  }
		| {
				type: "basic";
				system: Base &
					HasBehavior & {
						attributes: {
							primary: { value: ATTR };
							secondary: { value: ATTR };
						};
						accuracy: { value: number };
						damage: { value: number };
						type: { value: "melee" | "ranged" };

						damageType: {
							value: DamageType | null;
						};
						quality: { value: string };
					};
		  }
		| {
				type: "spell";
				system: Base &
					RollInfo &
					HasBehavior & {
						cost?: {
							resource?: "mp" | "hp" | "ip";
							amount?: number;
							perTarget?: boolean;
						};
						targeting?: {
							rule?: string;
							max?: number;
						};
						mpCost: { value: string };
						maxTargets?: { value: string };
						target: { value: string };
						duration: { value: string };
						isOffensive: { value: boolean };
						quality: { value: string };
						opportunity?: string;
						summary?: { value: string };
						traits?: string[];
					};
		  }
		| {
				type: "pcSpell";
				system: Base &
					RollInfo &
					HasBehavior & {
						cost: {
							resource: "mp" | "hp" | "ip";
							amount: number;
							perTarget: boolean;
						};
						targeting: {
							rule: string;
							max?: number;
						};
						mpCost: { value: string };
						maxTargets?: { value: string };
						target: { value: string };
						duration: { value: string };
						isOffensive: { value: boolean };
						quality: { value: string };
					};
		  }
		| {
				type: "miscAbility";
				system: Base & RollInfo & HasBehavior & HasProgress;
		  }
		| {
				type: "rule";
				system: Base &
					HasBehavior &
					HasProgress & {
						fuid?: string;
						summary?: { value: string };
						showTitleCard?: { value: boolean };
						hasRoll?: { value: boolean };
						targeting?: { rule: string; max: number };
					};
		  }
		| {
				type: "optionalFeature";
				system: {
					optionalType: string;
					data: {
						description: string;
					};
				};
		  }
		| {
				type: "optionalFeature";
				system: Base & {
					optionalType: string;
				};
		  }
		// Vehicle Frame
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					cost: { value: number };
					featureType: "projectfu.vehicle";
					source: string;
					data: VehicleFrameFeature;
				};
		  }
		// Weapon Module
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					cost: { value: number };
					featureType: "projectfu.weaponModule";
					source: string;
					data: WeaponModuleFeature;
				};
		  }
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					cost: { value: number };
					featureType: "projectfu.armorModule";
					source: string;
					data: ArmorModuleFeature;
				};
		  }
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					cost: { value: number };
					featureType: "projectfu.supportModule";
					source: string;
					data: SupportModuleFeature;
				};
		  }
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					featureType: string;
					source: string;
					data: {
						merge?: string;
						pulse?: string;
						dismiss?: string;
						domains?: string;
						level?: string;
						duration?: string;
						trigger?: string;
						description?: string;
						combinations?: Record<
							string,
							{
								taste1: string;
								taste2: string;
								effect: string;
							}
						>;
					};
				};
		  }
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					featureType: "projectfu.magiseed";
					source: string;
					data: {
						effectCount?: number;
						effects?: Array<{
							start: number;
							end: number;
							effect: string;
						}>;
					};
				};
		  }
		| {
				type: "classFeature";
				system: {
					fuid: string;
					summary: {
						value: string;
					};
					featureType: "projectfu.ingredient";
					source: string;
					data: {
						taste: "bitter" | "salty" | "sour" | "sweet" | "umami";
						quantity: number;
						description?: string;
						cost?: number | null;
					};
				};
		  }
	);

export type FUActor = Actor & {
	type: "npc";
	system: Base & {
		level: { value: number };
		resources: {
			hp: { value: number; min: number; max: number; bonus: number };
			mp: { value: number; min: number; max: number; bonus: number };
		};
		affinities: {
			physical: { base: number; current: number; bonus: 0 };
			air: { base: number; current: number; bonus: 0 };
			bolt: { base: number; current: number; bonus: 0 };
			dark: { base: number; current: number; bonus: 0 };
			earth: { base: number; current: number; bonus: 0 };
			fire: { base: number; current: number; bonus: 0 };
			ice: { base: number; current: number; bonus: 0 };
			light: { base: number; current: number; bonus: 0 };
			poison: { base: number; current: number; bonus: 0 };
		};
		attributes: {
			dex: { base: number; current: number; bonus: 0 };
			ins: { base: number; current: number; bonus: 0 };
			mig: { base: number; current: number; bonus: 0 };
			wlp: { base: number; current: number; bonus: 0 };
		};
		derived: {
			init: { value: number; bonus: number };
			def: { value: number; bonus: number };
			mdef: { value: number; bonus: number };
			accuracy: { value: number; bonus: number };
			magic: { value: number; bonus: number };
		};
		bonuses: {
			accuracy: {
				accuracyCheck: number;
				magicCheck: number;
			};
		};
	} & {
		resources: {
			ip: { value: number; min: number; max: number };
			fp: { value: number };
		};
		traits: { value: string };
		immunities?: Partial<Record<"slow" | "dazed" | "weak" | "shaken" | "enraged" | "poisoned", { base: boolean }>>;
		species: { value: string };
		villain: { value: "" | "supreme" | "minor" | "major" };
		phases?: { value: number };
		multipart?: { value: string };
		rank: { value: "soldier" | "elite" | "champion" | "companion" | "custom"; replacedSoldiers?: number };
		role?: { value: "brute" | "hunter" | "mage" | "saboteur" | "sentinel" | "support" | "custom" };
		useEquipment: { value: boolean };
		study: { value: 0 };
		source?: string;
	};
};

export type FUActorPC = Actor & {
	type: "character";
	system: Base & {
		level: { value: number };
		resources: {
			hp: { value: number; min: number; max: number; bonus: number };
			mp: { value: number; min: number; max: number; bonus: number };
		};
		affinities: {
			physical: { base: number; current: number; bonus: 0 };
			air: { base: number; current: number; bonus: 0 };
			bolt: { base: number; current: number; bonus: 0 };
			dark: { base: number; current: number; bonus: 0 };
			earth: { base: number; current: number; bonus: 0 };
			fire: { base: number; current: number; bonus: 0 };
			ice: { base: number; current: number; bonus: 0 };
			light: { base: number; current: number; bonus: 0 };
			poison: { base: number; current: number; bonus: 0 };
		};
		attributes: {
			dex: { base: number; current: number; bonus: 0 };
			ins: { base: number; current: number; bonus: 0 };
			mig: { base: number; current: number; bonus: 0 };
			wlp: { base: number; current: number; bonus: 0 };
		};
		derived: {
			init: { value: number; bonus: number };
			def: { value: number; bonus: number };
			mdef: { value: number; bonus: number };
		};
		bonuses: {
			accuracy: {
				accuracyCheck: number;
				accuracyMelee: number;
				accuracyRanged: number;
				magicCheck: number;
			};
			damage: {
				melee: number;
				ranged: number;
				spell: number;
			};
		};
	} & {
		resources: {
			ip: { value: number; min: number; max: number; bonus: number };
			fp: { value: number };
			zenit: { value: number };
			bonds: Bonds[];
			exp: { value: number };
			identity: { name: string };
			pronouns: { name: string };
			theme: { name: string };
			origin: { name: string };
			source?: { value: number };
		};
	};
};
