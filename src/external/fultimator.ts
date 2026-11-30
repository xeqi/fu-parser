/** Fultimator v2 types and normalization to legacy (v1) shapes. */
import type {
	Attributes,
	Elements,
	Npc,
	NpcAccuracy,
	NpcAffinities,
	NpcAttack,
	NpcDamage,
	NpcImmunities,
	NpcSpell,
	NpcWeaponAttack,
	PCAccessory,
	PCArmor,
	PCClasses,
	PCConsumable,
	PCCustomWeapon,
	PCInfo,
	PCItem,
	PCModifiers,
	PCQuirk,
	PCSpells,
	PCWeaponAttack,
	Player,
	WeaponCategory,
} from "./fultimator-legacy";

export const isFultimatorV2 = (data: unknown): data is { schemaVersion: number } =>
	typeof data === "object" &&
	data !== null &&
	typeof (data as { schemaVersion?: unknown }).schemaVersion === "number";

type AffinityV2 = "vu" | "rs" | "im" | "ab" | "no";
type ElementKeyV2 = "physical" | "air" | "bolt" | "dark" | "earth" | "fire" | "ice" | "light" | "poison";
export type AffinitiesV2 = Partial<Record<ElementKeyV2, AffinityV2>>;

export type AccuracyV2 = { attr1: string; attr2: string; value?: number; defense?: string };
export type DamageV2 = { value?: number; type?: string; hrZero?: boolean };
type AttributeValueV2 = { base: number };
type NamedTextV2 = { name: string; effect?: string; description?: string };

export type NpcAttackV2 = {
	name: string;
	range?: "melee" | "ranged";
	accuracy?: AccuracyV2;
	damage?: DamageV2;
	effect?: string;
	special?: string[];
	extraDamage?: boolean;
	category?: string;
};

export type NpcSpellV2 = {
	name: string;
	accuracy?: AccuracyV2;
	isOffensive?: boolean;
	damage?: DamageV2;
	cost?: { resource?: string; amount?: number; perTarget?: boolean };
	maxTargets?: number;
	targetDescription?: string;
	duration?: string;
	effect?: string;
	description?: string;
	special?: string[];
	spellType?: string;
};

export type NpcArmorV2 = { name: string; def?: number; mdef?: number; init?: number; cost?: number };

export type NpcV2 = {
	schemaVersion: number;
	id: string;
	uid: string;
	name: string;
	lvl: number;
	imgurl?: string;
	traits?: string;
	description?: string;
	species?: string;
	role?: "brute" | "hunter" | "mage" | "saboteur" | "sentinel" | "support" | "custom";
	rank?: string;
	phases?: number;
	villain?: string;
	multipart?: string;
	label?: string;
	attributes: {
		dexterity: AttributeValueV2;
		insight: AttributeValueV2;
		might: AttributeValueV2;
		willpower: AttributeValueV2;
	};
	affinities?: AffinitiesV2;
	immunities?: NpcImmunities;
	features?: Npc["features"];
	resources?: { hp?: { current?: number; bonus?: number }; mp?: { current?: number; bonus?: number } };
	derived?: Npc["derived"];
	armor?: NpcArmorV2;
	shield?: NpcArmorV2;
	attacks?: NpcAttackV2[];
	weaponattacks?: NpcAttackV2[];
	spells?: NpcSpellV2[];
	actions?: NamedTextV2[];
	special?: NamedTextV2[];
	raregear?: NamedTextV2[];
	notes?: NamedTextV2[];
};

type CustomizationV2 = { name: string; effect: string; martial: boolean; customCost: number };
type WeaponModifiersV2 = { damage?: number; accuracy?: number; def?: number; mdef?: number };

export type WeaponV2 = {
	name: string;
	category?: string;
	range?: string;
	hands?: number;
	martial?: boolean;
	accuracy: AccuracyV2;
	damage: DamageV2;
	quality?: string;
	cost?: number;
	base?: unknown;
};

export type CustomWeaponV2 = {
	name: string;
	category?: string;
	range?: string;
	hands?: number;
	martial?: boolean;
	accuracy: AccuracyV2;
	damage: DamageV2;
	modifiers?: WeaponModifiersV2;
	customizations?: CustomizationV2[];
	quality?: string;
	selectedQuality?: string;
	qualityCost?: number;
	cost?: number;
	isEquipped?: boolean;
	secondName?: string;
	secondCategory?: string;
	secondRange?: string;
	secondAccuracy?: AccuracyV2;
	secondDamage?: DamageV2;
	secondModifiers?: WeaponModifiersV2;
	secondCustomizations?: CustomizationV2[];
	// Written by v8 migration in place of secondName/secondCategory/secondRange.
	secondWeaponName?: string;
	secondSelectedCategory?: string;
	secondSelectedRange?: string;
};

export type DefensiveItemV2 = {
	name: string;
	category?: string;
	def?: number;
	mdef?: number;
	init?: number;
	martial?: boolean;
	quality?: string;
	cost?: number;
	modifiers?: {
		def?: number;
		mdef?: number;
		init?: number;
		magic?: number;
		accuracy?: number;
		damageMelee?: number;
		damageRanged?: number;
	};
	defModifier?: number;
	mDefModifier?: number;
	initModifier?: number;
	magicModifier?: number;
	precModifier?: number;
	damageMeleeModifier?: number;
	damageRangedModifier?: number;
};

type SubItemV2 = { key: string; customName?: string };

type VehicleModuleV2 = {
	key: string;
	type: "pilot_module_weapon" | "pilot_module_armor" | "pilot_module_support";
	customName?: string;
	description?: string;
	cost?: number;
	category?: string;
	range?: string;
	cumbersome?: boolean;
	isShield?: boolean;
	takesTwoHands?: boolean;
	quality?: string;
	qualityCost?: number;
	accuracy?: AccuracyV2;
	damage?: DamageV2;
	def?: number;
	mdef?: number;
	martial?: boolean;
	isComplex?: boolean;
};

type VehicleV2 = {
	frame: string;
	customName?: string;
	description?: string;
	enabled?: boolean;
	maxEnabledModules?: number;
	slots?: { main?: string | null; off?: string | null; armor?: string | null; support?: string[] };
	modules?: VehicleModuleV2[];
};

export type SpellV2 = {
	name?: string;
	spellName?: string;
	spellType?: string;
	class?: string;
	description?: string;
	duration?: string;
	isOffensive?: boolean;
	cost?: { amount?: number; perTarget?: boolean };
	maxTargets?: number;
	targetDescription?: string;
	accuracy?: AccuracyV2;
	domain?: string;
	domainDesc?: string;
	merge?: string;
	mergeDesc?: string;
	dismiss?: string;
	dismissDesc?: string;
	pulse?: string;
	pulseDesc?: string;
	// Not in Fultimator's zod schema, but still saved by its editors.
	skillLevel?: number;
	allYouCanEat?: boolean;
	isMagisphere?: boolean;
	// Sub-items renamed name -> key in v11 migration.
	keys?: (SubItemV2 & { type?: string; status?: string; attribute?: string; recovery?: string })[];
	tones?: (SubItemV2 & { effect?: string })[];
	dances?: (SubItemV2 & { effect?: string; duration?: string })[];
	gifts?: (SubItemV2 & { event?: string; effect?: string })[];
	symbols?: (SubItemV2 & { effect?: string })[];
	therioforms?: (SubItemV2 & { genoclepsis?: string; description?: string })[];
	magiseeds?: (SubItemV2 & {
		description?: string;
		rangeStart?: number;
		rangeEnd?: number;
		effects?: Record<string, unknown>;
	})[];
	gardenDescription?: string;
	invocations?: SubItemV2[];
	tracker?: { innerWellspring?: boolean; chosenWellspring?: string | null };
	cookbook?: {
		effects?: { taste1?: string; taste2?: string; effect?: string; customChoices?: Record<string, unknown> }[];
		ingredientInventory?: { id?: string | number; name?: string; quantity?: number; taste?: string }[];
	};
	vehicles?: VehicleV2[];
};

export type ClassV2 = {
	name: string;
	lvl: number;
	benefits?: {
		hpplus?: number;
		mpplus?: number;
		ipplus?: number;
		martials?: { armor?: boolean; shields?: boolean; melee?: boolean; ranged?: boolean };
		rituals?: {
			ritualism?: boolean;
			arcanism?: boolean;
			chimerism?: boolean;
			elementalism?: boolean;
			entropism?: boolean;
			spiritism?: boolean;
		};
	};
	skills?: { name?: string; currentLvl?: number; maxLvl?: number; description?: string; specialSkill?: string }[];
	heroic?: { name?: string; description?: string }[];
	spells?: SpellV2[];
};

type StatV2 = { base?: number; max?: number; current: number };

export type PlayerV2 = {
	schemaVersion: number;
	id: string;
	uid: string;
	name: string;
	lvl: number;
	imgurl?: string;
	info: PCInfo;
	attributes: {
		might: AttributeValueV2;
		insight: AttributeValueV2;
		willpower: AttributeValueV2;
		dexterity: AttributeValueV2;
	};
	stats: { hp: StatV2; mp: StatV2; ip: StatV2 };
	affinities?: AffinitiesV2;
	classes?: ClassV2[];
	equipment?: {
		weapons?: WeaponV2[];
		customWeapons?: CustomWeaponV2[];
		shields?: DefensiveItemV2[];
		armor?: DefensiveItemV2[];
		accessories?: DefensiveItemV2[];
	}[];
	items?: PCItem[];
	consumables?: PCConsumable[];
	notes?: { name: string; description?: string }[];
	modifiers: PCModifiers;
	quirk?: Partial<PCQuirk>;
};

const ATTRIBUTE_MAP: Record<string, Attributes> = {
	might: "might",
	mig: "might",
	dexterity: "dexterity",
	dex: "dexterity",
	insight: "insight",
	ins: "insight",
	willpower: "will",
	will: "will",
	wlp: "will",
};

export const toLegacyAttr = (attr: string | undefined, fallback: Attributes): Attributes =>
	ATTRIBUTE_MAP[(attr ?? "").toLowerCase()] ?? fallback;

const LEGACY_ELEMENTS: readonly Elements[] = [
	"physical",
	"wind",
	"bolt",
	"dark",
	"earth",
	"fire",
	"ice",
	"light",
	"poison",
	"untyped",
];

/** Maps v2 `air` -> `wind`, preserves `untyped`, falls back to `physical`. */
export const toLegacyElement = (type: string | undefined): Elements => {
	const key = (type ?? "").toLowerCase();
	if (key === "air") return "wind";
	return (LEGACY_ELEMENTS as readonly string[]).includes(key) ? (key as Elements) : "physical";
};

const LEGACY_WEAPON_CATEGORIES: readonly WeaponCategory[] = [
	"Arcane",
	"Bow",
	"Flail",
	"Firearm",
	"Spear",
	"Thrown",
	"Heavy",
	"Dagger",
	"Brawling",
	"Sword",
];

const toLegacyWeaponCategory = (...candidates: (string | undefined)[]): WeaponCategory => {
	for (const candidate of candidates) {
		const key = (candidate ?? "").replace(/_category$/, "").toLowerCase();
		const match = LEGACY_WEAPON_CATEGORIES.find((c) => c.toLowerCase() === key);
		if (match) return match;
	}
	return "Brawling";
};

const toLegacyAccuracy = (accuracy: AccuracyV2 | undefined): NpcAccuracy | undefined =>
	accuracy && {
		attr1: toLegacyAttr(accuracy.attr1, "dexterity"),
		attr2: toLegacyAttr(accuracy.attr2, "might"),
		value: accuracy.value,
		defense: accuracy.defense,
	};

const toLegacyDamage = (damage: DamageV2 | undefined): NpcDamage | undefined =>
	damage && { value: damage.value, type: damage.type, hrZero: damage.hrZero };

const toLegacyAffinities = (affinities: AffinitiesV2 | undefined): NpcAffinities => ({ ...(affinities ?? {}) });

const textOf = (entry: NamedTextV2) => ({ name: entry.name, effect: entry.effect || entry.description || "" });

const NPC_RANKS = [
	"soldier",
	"elite",
	"champion1",
	"champion2",
	"champion3",
	"champion4",
	"champion5",
	"champion6",
	"companion",
] as const;
const NPC_VILLAINS = ["", "supreme", "minor", "major"] as const;

const oneOf = <T extends string>(values: readonly T[], value: string | undefined): T | undefined =>
	(values as readonly string[]).includes(value ?? "\0") ? (value as T) : undefined;

const toLegacyNpcAttack = (attack: NpcAttackV2): NpcAttack & NpcWeaponAttack => ({
	name: attack.name,
	range: attack.range,
	accuracy: toLegacyAccuracy(attack.accuracy),
	damage: toLegacyDamage(attack.damage),
	effect: attack.effect,
	special: attack.special,
	extraDamage: attack.extraDamage,
	category: attack.category,
});

const toLegacyNpcSpell = (spell: NpcSpellV2): NpcSpell => ({
	name: spell.name,
	accuracy: toLegacyAccuracy(spell.accuracy),
	damage: toLegacyDamage(spell.damage),
	cost: spell.cost,
	isOffensive: spell.isOffensive,
	spellType: spell.spellType,
	targetDescription: spell.targetDescription,
	effect: spell.effect || spell.description,
	duration: spell.duration,
	maxTargets: spell.maxTargets,
	special: spell.special,
});

export const normalizeNpcV2 = (npc: NpcV2): Npc => ({
	id: npc.id,
	uid: npc.uid,
	imgurl: npc.imgurl,
	name: npc.name,
	lvl: npc.lvl,
	species: npc.species ?? "",
	villain: oneOf(NPC_VILLAINS, npc.villain),
	phases: npc.phases,
	multipart: npc.multipart,
	rank: oneOf(NPC_RANKS, npc.rank),
	role: npc.role,
	traits: npc.traits,
	description: npc.description,
	label: npc.label,
	schemaVersion: npc.schemaVersion,
	attributes: {
		might: npc.attributes.might,
		insight: npc.attributes.insight,
		will: npc.attributes.willpower,
		dexterity: npc.attributes.dexterity,
	},
	affinities: toLegacyAffinities(npc.affinities),
	immunities: npc.immunities,
	features: npc.features,
	resources: npc.resources,
	derived: npc.derived,
	armor: npc.armor,
	shield: npc.shield,
	attacks: (npc.attacks ?? []).map(toLegacyNpcAttack),
	weaponattacks: (npc.weaponattacks ?? []).map(toLegacyNpcAttack),
	spells: (npc.spells ?? []).map(toLegacyNpcSpell),
	actions: (npc.actions ?? []).map(textOf),
	special: (npc.special ?? []).map(textOf),
	raregear: (npc.raregear ?? []).map(textOf),
	notes: (npc.notes ?? []).map(textOf),
});

const baseCategory = (base: unknown): string | undefined => {
	const category = typeof base === "object" && base !== null ? (base as { category?: unknown }).category : undefined;
	return typeof category === "string" ? category : undefined;
};

const toLegacyWeapon = (weapon: WeaponV2): PCWeaponAttack => {
	const ranged = weapon.range === "ranged";
	return {
		name: weapon.name,
		category: toLegacyWeaponCategory(weapon.category, baseCategory(weapon.base)),
		melee: !ranged,
		ranged,
		type: toLegacyElement(weapon.damage.type),
		hands: weapon.hands === 2 ? 2 : 1,
		att1: toLegacyAttr(weapon.accuracy.attr1, "dexterity"),
		att2: toLegacyAttr(weapon.accuracy.attr2, "might"),
		martial: weapon.martial ?? false,
		// v2 values are already final; prevent importer from re-applying rare bonuses.
		damageBonus: false,
		damageReworkBonus: false,
		precBonus: false,
		quality: weapon.quality ?? "",
		cost: weapon.cost ?? 0,
		damage: weapon.damage.value ?? 0,
		prec: weapon.accuracy.value ?? 0,
	};
};

/** Subtracts importer customization bonuses so legacy modifiers reproduce v2's final values. */
const customizationBonus = (customizations: CustomizationV2[], category: string | undefined) => {
	let damage = 0;
	let accuracy = 0;
	for (const c of customizations) {
		if (c.name.includes("accurate")) accuracy += 2;
		if (c.name.includes("elemental")) damage += 2;
		if (c.name.includes("powerful")) damage += category === "weapon_category_heavy" ? 7 : 5;
	}
	return { damage, accuracy };
};

const toLegacyRange = (range: string | undefined) =>
	range === "ranged" ? "weapon_range_ranged" : "weapon_range_melee";

const toLegacyCustomWeapon = (weapon: CustomWeaponV2): PCCustomWeapon => {
	const customizations = weapon.customizations ?? [];
	const bonus = customizationBonus(customizations, weapon.category);
	const type = toLegacyElement(weapon.damage.type);
	const qualityCost = weapon.qualityCost ?? 0;
	const legacy: PCCustomWeapon = {
		name: weapon.name,
		category: weapon.category ?? "",
		range: toLegacyRange(weapon.range),
		accuracyCheck: {
			att1: toLegacyAttr(weapon.accuracy.attr1, "dexterity"),
			att2: toLegacyAttr(weapon.accuracy.attr2, "might"),
		},
		type,
		customizations,
		selectedQuality: weapon.selectedQuality,
		quality: weapon.quality ?? "",
		qualityCost,
		// v2 cost includes qualityCost; importer adds it back.
		cost: Math.max(0, (weapon.cost ?? 0) - qualityCost),
		hands: weapon.hands === 1 ? 1 : 2,
		martial: weapon.martial ?? false,
		isEquipped: weapon.isEquipped,
		// v2 stores final accuracy/damage.
		damageModifier: (weapon.damage.value ?? 5) - 5 - bonus.damage,
		precModifier: (weapon.accuracy.value ?? 0) - bonus.accuracy,
		defModifier: weapon.modifiers?.def ?? 0,
		mDefModifier: weapon.modifiers?.mdef ?? 0,
		// v2 damage.type is already resolved.
		overrideDamageType: false,
		customDamageType: type,
		dataType: "weapon",
	};

	const secondName = weapon.secondName || weapon.secondWeaponName;
	if (!weapon.secondAccuracy && !weapon.secondDamage && !secondName) return legacy;

	const secondCategory = weapon.secondCategory || weapon.secondSelectedCategory || weapon.category;
	const secondCustomizations = weapon.secondCustomizations ?? [];
	const secondBonus = customizationBonus(secondCustomizations, secondCategory);
	const secondAccuracy = weapon.secondAccuracy ?? weapon.accuracy;
	const secondDamage = weapon.secondDamage ?? weapon.damage;
	return {
		...legacy,
		secondWeaponName: secondName,
		secondSelectedCategory: secondCategory,
		secondSelectedRange: toLegacyRange(weapon.secondRange || weapon.secondSelectedRange),
		secondSelectedAccuracyCheck: {
			att1: toLegacyAttr(secondAccuracy.attr1, legacy.accuracyCheck.att1),
			att2: toLegacyAttr(secondAccuracy.attr2, legacy.accuracyCheck.att2),
		},
		secondSelectedType: toLegacyElement(secondDamage.type),
		secondCurrentCustomizations: secondCustomizations,
		secondDamageModifier: (secondDamage.value ?? 5) - 5 - secondBonus.damage,
		secondPrecModifier: (secondAccuracy.value ?? 0) - secondBonus.accuracy,
		secondDefModifier: weapon.secondModifiers?.def ?? 0,
		secondMDefModifier: weapon.secondModifiers?.mdef ?? 0,
		secondOverrideDamageType: false,
	};
};

const defensiveModifiers = (item: DefensiveItemV2) => ({
	defModifier: item.defModifier ?? item.modifiers?.def ?? 0,
	mDefModifier: item.mDefModifier ?? item.modifiers?.mdef ?? 0,
	initModifier: item.initModifier ?? item.modifiers?.init ?? 0,
	precModifier: item.precModifier ?? item.modifiers?.accuracy ?? 0,
	magicModifier: item.magicModifier ?? item.modifiers?.magic ?? 0,
	damageMeleeModifier: item.damageMeleeModifier ?? item.modifiers?.damageMelee ?? 0,
	damageRangedModifier: item.damageRangedModifier ?? item.modifiers?.damageRanged ?? 0,
});

const toLegacyArmor = (item: DefensiveItemV2): PCArmor => ({
	name: item.name,
	category: item.category ?? "",
	def: item.def ?? 0,
	mdef: item.mdef ?? 0,
	init: item.init ?? 0,
	quality: item.quality ?? "",
	cost: item.cost ?? 0,
	martial: item.martial ?? false,
	...defensiveModifiers(item),
});

const toLegacyAccessory = (item: DefensiveItemV2): PCAccessory => ({
	name: item.name,
	quality: item.quality ?? "",
	cost: item.cost ?? 0,
	...defensiveModifiers(item),
});

const TASTES = ["bitter", "salty", "sour", "sweet", "umami"] as const;

const withName = <T extends SubItemV2>({ key, ...rest }: T) => ({ ...rest, name: key });

const toLegacyEquippedSlot = (
	key: string,
	slots: VehicleV2["slots"],
): { equipped: boolean; equippedSlot: "main" | "off" | "both" | "armor" | "support" | null } => {
	if (!slots) return { equipped: false, equippedSlot: null };
	const main = slots.main === key;
	const off = slots.off === key;
	if (main && off) return { equipped: true, equippedSlot: "both" };
	if (main) return { equipped: true, equippedSlot: "main" };
	if (off) return { equipped: true, equippedSlot: "off" };
	if (slots.armor === key) return { equipped: true, equippedSlot: "armor" };
	if (slots.support?.includes(key)) return { equipped: true, equippedSlot: "support" };
	return { equipped: false, equippedSlot: null };
};

const toLegacyVehicle = (vehicle: VehicleV2): NonNullable<PCSpells["vehicles"]>[number] => ({
	frame: vehicle.frame,
	customName: vehicle.customName,
	description: vehicle.description,
	enabled: vehicle.enabled,
	maxEnabledModules: vehicle.maxEnabledModules,
	modules: (vehicle.modules ?? []).map((module) => {
		const slot = toLegacyEquippedSlot(module.key, vehicle.slots);
		return {
			name: module.key,
			type: module.type,
			customName: module.customName,
			description: module.description,
			enabled: slot.equipped,
			...slot,
			cost: module.cost,
			category: module.category,
			range: /ranged/i.test(module.range ?? "") ? "Ranged" : "Melee",
			cumbersome: module.cumbersome,
			isShield: module.isShield,
			takesTwoHands: module.takesTwoHands,
			quality: module.quality,
			qualityCost: module.qualityCost,
			att1: module.accuracy ? toLegacyAttr(module.accuracy.attr1, "dexterity") : undefined,
			att2: module.accuracy ? toLegacyAttr(module.accuracy.attr2, "insight") : undefined,
			prec: module.accuracy?.value,
			damage: module.damage?.value,
			damageType: module.damage?.type,
			def: module.def,
			mdef: module.mdef,
			martial: module.martial,
			isComplex: module.isComplex,
		};
	}),
});

const toLegacySpell = (spell: SpellV2): PCSpells => {
	const legacy: PCSpells = {
		name: spell.name,
		spellName: spell.spellName,
		spellType: spell.spellType,
		class: spell.class,
		description: spell.description,
		duration: spell.duration,
		isOffensive: spell.isOffensive,
		maxTargets: spell.maxTargets,
		targetDesc: spell.targetDescription,
		domain: spell.domain,
		domainDesc: spell.domainDesc,
		merge: spell.merge,
		mergeDesc: spell.mergeDesc,
		dismiss: spell.dismiss,
		dismissDesc: spell.dismissDesc,
		pulse: spell.pulse,
		pulseDesc: spell.pulseDesc,
		skillLevel: spell.skillLevel,
		allYouCanEat: spell.allYouCanEat,
		isMagisphere: spell.isMagisphere,
		gardenDescription: spell.gardenDescription,
	};

	if (spell.cost) {
		const amount = spell.cost.amount ?? 0;
		legacy.mp = spell.cost.perTarget ? `${amount} x T` : amount;
	}
	if (spell.accuracy) {
		legacy.attr1 = toLegacyAttr(spell.accuracy.attr1, "insight");
		legacy.attr2 = toLegacyAttr(spell.accuracy.attr2, "will");
	}

	if (spell.keys) legacy.keys = spell.keys.map(withName);
	if (spell.tones) legacy.tones = spell.tones.map(withName);
	if (spell.dances) legacy.dances = spell.dances.map(withName);
	if (spell.gifts) legacy.gifts = spell.gifts.map(withName);
	if (spell.symbols) legacy.symbols = spell.symbols.map(withName);
	if (spell.therioforms) legacy.therioforms = spell.therioforms.map(withName);
	if (spell.invocations) legacy.invocations = spell.invocations.map(({ key }) => ({ name: key }));
	if (spell.magiseeds) {
		legacy.magiseeds = spell.magiseeds.map(({ effects, ...rest }) => ({
			...withName(rest),
			effects: Object.fromEntries(
				Object.entries(effects ?? {}).filter(
					(entry): entry is [string, string] => typeof entry[1] === "string",
				),
			),
		}));
	}

	if (spell.tracker) {
		legacy.innerWellspring = spell.tracker.innerWellspring;
		legacy.chosenWellspring = spell.tracker.chosenWellspring ?? undefined;
	}

	if (spell.cookbook) {
		// Legacy keys effects by sorted taste pair; v2 uses an array.
		legacy.cookbookEffects = Object.fromEntries(
			(spell.cookbook.effects ?? []).map((effect) => [
				[effect.taste1 ?? "", effect.taste2 ?? ""]
					.map((taste) => taste.toLowerCase())
					.sort()
					.join("_"),
				{
					taste1: effect.taste1 ?? "",
					taste2: effect.taste2 ?? "",
					effect: effect.effect ?? "",
					customChoices: Object.fromEntries(
						Object.entries(effect.customChoices ?? {}).filter(
							(entry): entry is [string, string] => typeof entry[1] === "string",
						),
					),
				},
			]),
		);
		legacy.ingredientInventory = (spell.cookbook.ingredientInventory ?? []).flatMap((ingredient, index) => {
			const taste = oneOf(TASTES, ingredient.taste);
			if (!taste) return [];
			return [
				{
					id: Number(ingredient.id) || index,
					name: ingredient.name ?? "",
					quantity: ingredient.quantity ?? 1,
					taste,
				},
			];
		});
	}

	if (spell.vehicles) legacy.vehicles = spell.vehicles.map(toLegacyVehicle);

	return legacy;
};

const toLegacyClass = (cls: ClassV2): PCClasses => {
	const benefits = cls.benefits ?? {};
	const martials = benefits.martials ?? {};
	const rituals = benefits.rituals ?? {};
	return {
		name: cls.name,
		lvl: cls.lvl,
		benefits: {
			hpplus: benefits.hpplus ?? 0,
			mpplus: benefits.mpplus ?? 0,
			ipplus: benefits.ipplus ?? 0,
			martials: {
				shields: martials.shields ?? false,
				ranged: martials.ranged ?? false,
				armor: martials.armor ?? false,
				melee: martials.melee ?? false,
			},
			rituals: {
				ritualism: rituals.ritualism ?? false,
				arcanism: rituals.arcanism,
				chimerism: rituals.chimerism,
				elementalism: rituals.elementalism,
				entropism: rituals.entropism,
				spiritism: rituals.spiritism,
			},
		},
		skills: (cls.skills ?? []).map((skill) => ({
			skillName: skill.name ?? "",
			currentLvl: skill.currentLvl ?? 0,
			maxLvl: skill.maxLvl ?? 1,
			specialSkill: skill.specialSkill,
			description: skill.description ?? "",
		})),
		heroic: (cls.heroic ?? []).map((heroic) => ({
			name: heroic.name ?? "",
			description: heroic.description ?? "",
		})),
		spells: (cls.spells ?? []).map(toLegacySpell),
	};
};

const toLegacyStat = (stat: StatV2) => ({ current: stat.current, max: stat.max ?? stat.base ?? stat.current });

export const normalizePlayerV2 = (player: PlayerV2): Player => {
	const inventory = player.equipment?.[0] ?? {};
	return {
		id: player.id,
		uid: player.uid,
		imgurl: player.imgurl,
		name: player.name,
		lvl: player.lvl,
		info: player.info,
		stats: {
			hp: toLegacyStat(player.stats.hp),
			mp: toLegacyStat(player.stats.mp),
			ip: toLegacyStat(player.stats.ip),
		},
		attributes: {
			might: player.attributes.might.base,
			insight: player.attributes.insight.base,
			willpower: player.attributes.willpower.base,
			dexterity: player.attributes.dexterity.base,
		},
		affinities: toLegacyAffinities(player.affinities),
		classes: (player.classes ?? []).map(toLegacyClass),
		weapons: (inventory.weapons ?? []).map(toLegacyWeapon),
		customWeapons: (inventory.customWeapons ?? []).map(toLegacyCustomWeapon),
		armor: (inventory.armor ?? []).map(toLegacyArmor),
		shields: (inventory.shields ?? []).map(toLegacyArmor),
		accessories: (inventory.accessories ?? []).map(toLegacyAccessory),
		items: player.items,
		consumables: player.consumables,
		notes: (player.notes ?? []).map((note) => ({ name: note.name, description: note.description ?? "" })),
		modifiers: player.modifiers,
		quirk: player.quirk?.name
			? {
					name: player.quirk.name,
					description: player.quirk.description ?? "",
					effect: player.quirk.effect ?? "",
				}
			: undefined,
	};
};
