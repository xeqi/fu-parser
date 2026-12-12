export type Attributes = "might" | "dexterity" | "insight" | "will";

export type WeaponCategory =
	| "Arcane"
	| "Bow"
	| "Flail"
	| "Firearm"
	| "Spear"
	| "spear_category" // Handle the case where the category is "spear_category"
	| "Thrown"
	| "Heavy"
	| "Dagger"
	| "Brawling"
	| "Sword";

export type Weapon = {
	name: string;
	cost: number;
	category: WeaponCategory;
	prec: number;
	att1: Attributes;
	att2: Attributes;
	martial?: boolean;
	range?: "melee" | "distance";
	melee?: boolean;
	ranged?: boolean;
	hands: number;
	damage: number;
	type: Elements;
	quality?: string;
};

export type PCWeapon = {
	name: string;
	category: WeaponCategory;
	cost: number;
	prec: number;
	att1: Attributes;
	att2: Attributes;
	martial: boolean;
	range?: "melee" | "distance";
	melee?: boolean;
	ranged?: boolean;
	hands: number;
	damage: number;
	type: Elements;
	quality: string;
};

export type PCCustomWeapon = {
	name: string;
	category: string;
	range: string;
	accuracyCheck: {
		att1: Attributes;
		att2: Attributes;
	};
	type: Elements;
	customizations: Array<{
		name: string;
		effect: string;
		martial: boolean;
		customCost: number;
	}>;
	selectedQuality?: string;
	quality: string;
	qualityCost: number;
	cost?: number;
	hands?: number;
	martial: boolean;
	isEquipped?: boolean;
	damageModifier: number;
	precModifier: number;
	defModifier: number;
	mDefModifier: number;
	overrideDamageType: boolean;
	customDamageType: Elements;
	// Transforming weapon properties
	secondWeaponName?: string;
	secondSelectedCategory?: string;
	secondSelectedRange?: string;
	secondSelectedAccuracyCheck?: {
		att1: Attributes;
		att2: Attributes;
	};
	secondSelectedType?: Elements;
	secondCurrentCustomizations?: Array<{
		name: string;
		effect: string;
		martial: boolean;
		customCost: number;
	}>;
	secondDamageModifier?: number;
	secondPrecModifier?: number;
	secondDefModifier?: number;
	secondMDefModifier?: number;
	secondOverrideDamageType?: boolean;
	secondCustomDamageType?: Elements;
	dataType: "weapon";
};

export type PCShield = {
	name: string;
	cost: number;
	def: number;
	mdef: number;
	init: number;
	defModifier?: number;
	mDefModifier?: number;
	initModifier?: number;
	martial: boolean;
	quality: string;
};

export function equipmentStat(item: string, stat: string, value: number, modifier = 0): number {
	const total = value + modifier;
	if (!Number.isSafeInteger(value) || !Number.isSafeInteger(modifier) || !Number.isSafeInteger(total)) {
		throw new Error(`Invalid ${stat} for "${item}": expected integers (base: ${value}, modifier: ${modifier}).`);
	}
	return total;
}

export type Affinities =
	| ""
	| "rs"
	| "vu"
	| "ab"
	| "im"
	| "no"
	| "RS"
	| "VU"
	| "AB"
	| "IM"
	| "NO"
	| "N"
	| "n"
	| -1
	| 0
	| 1
	| 2
	| 3;

export type Elements = "physical" | "wind" | "bolt" | "dark" | "earth" | "fire" | "ice" | "light" | "poison";

export type Clocks = {
	name: string;
	sections: number;
};

// Fultimator v2 nests the die size under `.base`; pre-v2 exports use a bare number.
export type NpcAttributeValue = number | { base: number };

export type NpcAttributes = {
	might: NpcAttributeValue;
	insight: NpcAttributeValue;
	will: NpcAttributeValue;
	dexterity: NpcAttributeValue;
};

export type NpcArmor = {
	def: number;
	name: string;
	init: number;
	mdefbonus: number;
	cost: number;
	mdef: number;
	defbonus: number;
};

export type NpcAccuracy = {
	attr1?: Attributes;
	attr2?: Attributes;
	value?: number;
	defense?: string;
};

export type NpcDamage = {
	value?: number;
	type?: string; // free string: "physical", "fire", "nodmg", ...
	hrZero?: boolean;
};

// v2 nests attrs/element under accuracy/damage; the flat fields are pre-v2.
export type NpcAttack = {
	name: string;
	range?: "melee" | "distance" | "ranged";
	accuracy?: NpcAccuracy;
	damage?: NpcDamage;
	effect?: string;
	attr1?: Attributes;
	attr2?: Attributes;
	type?: Elements;
	special?: string[];
	extraDamage?: boolean;
	flatdmg?: string | number;
	flathit?: string | number;
};

// v2 is flat like NpcAttack; pre-v2 used a nested weapon object.
export type NpcWeaponAttack = {
	name: string;
	accuracy?: NpcAccuracy;
	damage?: NpcDamage;
	effect?: string;
	category?: string;
	range?: "melee" | "distance" | "ranged";
	weapon?: Weapon;
	type?: Elements;
	special?: string[];
	extraDamage?: boolean;
	flathit?: string | number;
	flatdmg?: string | number;
};

// v2 uses accuracy/cost/isOffensive/targetDescription; the rest is pre-v2.
export type NpcSpell = {
	name: string;
	accuracy?: NpcAccuracy;
	damage?: NpcDamage;
	cost?: { resource?: string; amount?: number; perTarget?: boolean };
	isOffensive?: boolean;
	spellType?: string;
	targetDescription?: string;
	effect?: string;
	target?: string;
	duration?: string;
	type?: string | null;
	attr1?: Attributes;
	attr2?: Attributes;
	mp?: string | number;
	maxTargets?: number;
	special?: string[];
};

export type NpcAction = {
	name: string;
	effect: string;
};

export type NpcSpecial = {
	name: string;
	effect: string;
};

export type NpcRareGear = {
	name: string;
	effect: string;
};

export type NpcExtra = {
	init?: boolean;
	precision?: boolean;
	hp?: string | number; // v2 exports these as numbers; pre-v2 used strings
	mp?: string | number;
	def?: number;
	mDef?: number;
	extrainit?: string | number;
	magic?: boolean;
};

export type NpcFeatures = {
	init?: { enabled?: boolean };
	precision?: { enabled?: boolean };
	magic?: { enabled?: boolean };
};

export type NpcResources = {
	hp?: { current?: number | string; bonus?: number | string };
	mp?: { current?: number | string; bonus?: number | string };
};

export type NpcDerived = {
	def?: { bonus?: number | string; override?: number | string };
	mdef?: { bonus?: number | string; override?: number | string };
	init?: { bonus?: number | string };
};

export type NpcAffinities = {
	physical?: Affinities;
	air?: Affinities; // v2 renamed `wind` -> `air`
	wind?: Affinities;
	bolt?: Affinities;
	dark?: Affinities;
	earth?: Affinities;
	ice?: Affinities;
	light?: Affinities;
	poison?: Affinities;
	fire?: Affinities;
};

export type NpcNotes = {
	name: string;
	effect: string;
};

export type NpcImmunities = {
	slow?: boolean;
	dazed?: boolean;
	weak?: boolean;
	shaken?: boolean;
	enraged?: boolean;
	poisoned?: boolean;
};

export type Npc = {
	id: string | number;
	uid: string;
	imgurl?: string;
	name: string;
	lvl: number;
	attacks: NpcAttack[];
	affinities: NpcAffinities;
	attributes: NpcAttributes;
	species: string;
	villain?: "" | "supreme" | "minor" | "major";
	phases?: number | string;
	multipart?: string;
	rank?:
		| "soldier"
		| "elite"
		| "champion1"
		| "champion2"
		| "champion3"
		| "champion4"
		| "champion5"
		| "champion6"
		| "companion";
	role?: "brute" | "hunter" | "mage" | "saboteur" | "sentinel" | "support" | "custom";
	immunities?: NpcImmunities;
	traits?: string;
	actions?: NpcAction[];
	extra?: NpcExtra;
	features?: NpcFeatures;
	resources?: NpcResources;
	derived?: NpcDerived;
	schemaVersion?: number;
	spells?: NpcSpell[];
	special?: NpcSpecial[];
	weaponattacks?: NpcWeaponAttack[];
	description?: string;
	armor?: Partial<NpcArmor>;
	shield?: Partial<NpcArmor>;
	raregear?: NpcRareGear[];
	label?: string;
	notes?: NpcNotes[];
};

type StatValue = {
	current: number;
	max: number;
};

type Stats = {
	mp: StatValue;
	ip: StatValue;
	hp: StatValue;
};

export type Player = {
	id: string | number;
	uid: string;
	imgurl?: string;
	name: string;
	lvl: number;
	stats: Stats;
	info: PCInfo;
	affinities?: PCAffinities;
	attributes: PCAttributes;
	classes?: PCClasses[];
	weapons?: PCWeaponAttack[];
	customWeapons?: PCCustomWeapon[];
	armor?: PCArmor[];
	shields?: PCArmor[];
	accessories?: PCAccessory[];
	notes?: PCNotes[];
	items?: PCItem[];
	consumables?: PCConsumable[];
	modifiers: PCModifiers;
	quirk?: PCQuirk;
};

export type PCItem = {
	name: string;
	description?: string;
	value?: number;
	quantity?: number;
};

export type PCConsumable = {
	name: string;
	description?: string;
	ipCost?: number;
};

export type PCInfo = {
	imgurl?: string;
	pronouns?: string;
	identity?: string;
	theme?: string;
	origin?: string;
	fabulapoints: number;
	exp: number;
	zenit: number;
	description?: string;
	bonds: PCBond[];
};

export type PCBond = {
	name?: string;
	admiration: boolean;
	inferiority: boolean;
	hatred: boolean;
	mistrust: boolean;
	affection: boolean;
	loyality: boolean;
	strength?: number;
};

export type PCAttributes = {
	might: number;
	insight: number;
	willpower: number;
	dexterity: number;
};

export type PCClasses = {
	name: string;
	lvl: number;
	benefits: PCBenefits;
	skills: PCSkills[];
	heroic?: PCHeroicSkills;
	spells?: PCSpells[];
};

export type PCBenefits = {
	hpplus: number;
	mpplus: number;
	ipplus: number;
	martials: PCMartials;
	rituals: PCRituals;
	spellClasses?: SpellClass[];
};

export type PCMartials = {
	shields: boolean;
	ranged: boolean;
	armor: boolean;
	melee: boolean;
};
export type PCRituals = {
	ritualism: boolean;
	arcanism?: boolean;
	chimerism?: boolean;
	elementalism?: boolean;
	entropism?: boolean;
	spiritism?: boolean;
};

type SpellClass =
	| "default"
	| "arcanist"
	| "arcanist-rework"
	| "tinkerer-alchemy"
	| "tinkerer-infusion"
	| "tinkerer-magitech"
	| "gamble"
	| "magichant"
	| "symbol"
	| "dance"
	| "gift"
	| "therioform"
	| "magiseed"
	| "invocation"
	| "cooking"
	| "pilot-vehicle";

export type PCSkills = {
	skillName: string;
	currentLvl: number;
	maxLvl: number;
	specialSkill?: string;
	description: string;
};

export interface PCHeroicSkills {
	name: string;
	description: string;
}

export type PCSpells = {
	name?: string;
	spellName?: string;
	mp?: number | string;
	maxTargets?: number;
	targetDesc?: string;
	description?: string;
	class?: string;
	duration?: string;
	isOffensive?: boolean;
	isMagisphere?: boolean;
	attr1?: Attributes;
	attr2?: Attributes;
	effect1?: string;
	effect2?: string;
	effect3?: string;
	effect4?: string;
	effect5?: string;
	effect6?: string;
	spellType?: string;
	mergeDesc?: string;
	merge?: string;
	dismissDesc?: string;
	domainDesc?: string;
	domain?: string;
	dismiss?: string;
	pulse?: string;
	pulseDesc?: string;
	skillLevel?: number;
	innerWellspring?: boolean;
	chosenWellspring?: string;
	allYouCanEat?: boolean;
	tones?: Array<{
		name: string;
		effect?: string;
		customName?: string;
	}>;
	keys?: Array<{
		name: string;
		recovery?: string;
		customName?: string;
		type?: string;
		status?: string;
		attribute?: string;
	}>;
	dances?: Array<{
		name: string;
		effect?: string;
		duration?: string;
		customName?: string;
	}>;
	symbols?: Array<{
		name: string;
		effect?: string;
		customName?: string;
	}>;
	gifts?: Array<{
		name: string;
		event?: string;
		effect?: string;
		customName?: string;
	}>;
	therioforms?: Array<{
		name: string;
		genoclepsis?: string;
		description?: string;
		customName?: string;
	}>;
	invocations?: Array<{
		name: string;
		skillLevel?: number;
	}>;
	magiseeds?: Array<{
		name: string;
		description?: string;
		rangeStart?: number;
		rangeEnd?: number;
		effects?: Record<string, string>;
		customName?: string;
	}>;
	gardenDescription?: string;
	cookbookEffects?: Record<
		string,
		{
			taste1: string;
			taste2: string;
			effect: string;
			customChoices?: Record<string, string>;
		}
	>;
	ingredientInventory?: Array<{
		id: number;
		name: string;
		quantity: number;
		taste: "bitter" | "salty" | "sour" | "sweet" | "umami";
	}>;

	// Vehicle-specific properties
	vehicles?: Array<{
		description?: string;
		customName?: string;
		frame: string;
		maxEnabledModules?: number;
		enabled?: boolean;
		enabledModules?: string[];

		modules: Array<{
			name: string;
			type: "pilot_module_weapon" | "pilot_module_armor" | "pilot_module_support";
			description?: string;
			customName?: string;
			enabled: boolean;
			equipped: boolean;
			equippedSlot: "main" | "off" | "both" | "armor" | "support" | null;

			// Common properties
			att1?: Attributes;
			att2?: Attributes;
			prec?: number;
			damage?: number;
			cost?: number;

			// Weapon-specific
			cumbersome?: boolean;
			takesTwoHands?: boolean;
			quality?: string;
			category?: string;
			range?: "Melee" | "Ranged";
			damageType?: string;
			qualityCost?: number;
			isShield?: boolean;

			// Armor-specific
			def?: number;
			mdef?: number;
			martial?: boolean;

			// Support-specific
			isComplex?: boolean;
		}>;
	}>;
};

export type PCWeaponAttack = {
	name: string;
	category: WeaponCategory;
	melee: boolean;
	ranged: boolean;
	type: Elements;
	hands: number;
	att1: Attributes;
	att2: Attributes;
	martial: boolean;
	damageBonus: boolean;
	damageReworkBonus: boolean;
	precBonus: boolean;
	quality: string;
	cost: number;
	damage: number;
	prec: number;
};

export type PCArmor = {
	name: string;
	category: string;
	def: number;
	mdef: number;
	init: number;
	defModifier?: number;
	mDefModifier?: number;
	initModifier?: number;
	quality: string;
	cost: number;
	martial: boolean;
	precModifier?: number;
	magicModifier?: number;
	damageMeleeModifier?: number;
	damageRangedModifier?: number;
};

export type PCAccessory = {
	name: string;
	defModifier?: number;
	mDefModifier?: number;
	initModifier?: number;
	quality: string;
	cost: number;
	precModifier?: number;
	magicModifier?: number;
	damageMeleeModifier?: number;
	damageRangedModifier?: number;
};

export type PCSpell = {
	effect?: string;
	target?: string;
	duration?: string;
	name: string;
	type: string | null;
	attr1: Attributes;
	attr2: Attributes;
	mp?: string;
	special: string[];
};

export type PCAffinities = {
	physical?: Affinities;
	air?: Affinities; // v2 renamed `wind` -> `air`
	wind?: Affinities;
	bolt?: Affinities;
	dark?: Affinities;
	earth?: Affinities;
	ice?: Affinities;
	light?: Affinities;
	poison?: Affinities;
	fire?: Affinities;
};

export type PCNotes = {
	name: string;
	description: string;
	clocks?: Clocks[];
};

export type PCModifiers = {
	mdef: number;
	magicPrec: number;
	init: number;
	ip: number;
	hp: number;
	def: number;
	meleePrec: number;
	rangedPrec: number;
	mp: number;
};

export type PCQuirk = {
	effect: string;
	name: string;
	description: string;
};
