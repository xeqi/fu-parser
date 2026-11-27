import {
	Accuracy,
	AFF_MAPPING,
	DAMAGE_TYPES,
	DamageType,
	DieSize,
	Distance,
	Image,
	ResistanceMap,
	Role,
	Stat,
	STAT_MAPPING,
	StatusEffect,
} from "./common";
import { FUActor, FUItem, adaptSpell } from "../../external/project-fu";

export type BeastRank = "soldier" | "elite" | "champion" | "companion" | "custom";

export type Beast = {
	image: Image;
	name: string;
	rank: BeastRank;
	role?: Role;
	villain?: "minor" | "major" | "supreme";
	phases?: number;
	level: number;
	type: string;
	description: string;
	traits: string;
	attributes: {
		dex: DieSize;
		ins: DieSize;
		mig: DieSize;
		wlp: DieSize;
		maxHp: number;
		crisis: number;
		maxMp: number;
		init: number;
		def: number;
		mdef: number;
	};
	resists: ResistanceMap;
	immunities: StatusEffect[];
	equipment: string[] | null;
	attacks: {
		range: Distance;
		name: string;
		accuracy: Accuracy;
		damage: number;
		damageType: DamageType | null;
		description: string;
	}[];
	spells: {
		name: string;
		accuracy: {
			primary: Stat;
			secondary: Stat;
			bonus: number;
		} | null;
		mp: string;
		target: string;
		duration: string;
		description: string;
		opportunity?: string;
	}[];
	otherActions: {
		name: string;
		description: string;
	}[];
	specialRules: {
		name: string;
		description: string;
	}[];
};

// "EILEEN (Champion 3)" -> rank; a leading qualifier stays ("EIGHT (VIII, Champion 2)" -> "EIGHT (VIII)").
export const parseBeastRank = (rawName: string): { name: string; rank: BeastRank; phases?: number } => {
	const m = rawName.match(/\s*\((?:(.+?),\s*)?(Soldier|Elite|Champion|Companion)(?:\s+(\d+))?\)\s*$/i);
	if (!m) return { name: rawName.trim(), rank: "soldier" };
	const [, qualifier, rankWord, phaseStr] = m;
	const rank = rankWord.toLowerCase() as BeastRank;
	const base = rawName.slice(0, m.index).trim();
	const name = qualifier ? `${base} (${qualifier.trim()})` : base;
	const phases = rank === "champion" && phaseStr ? Number(phaseStr) : undefined;
	return { name, rank, phases };
};

// Matches "(HR + N) <type> damage".
const parseSpellDamage = (description: string): { value: number; type: DamageType } | null => {
	const typeAlternation = DAMAGE_TYPES.join("|");
	const re = new RegExp(`\\(\\s*HR\\s*[+＋]\\s*(\\d+)\\s*\\)\\s*(${typeAlternation})\\s+damage`, "i");
	const m = description.match(re);
	if (!m) return null;
	return { value: Number(m[1]), type: m[2].toLowerCase() as DamageType };
};

const spellIgnoresResistances = (description: string): boolean => /ignores?\s+Resistances?/i.test(description);

const FU_SPECIES = ["beast", "construct", "demon", "elemental", "humanoid", "monster", "plant", "undead"] as const;
const toSpecies = (type: string): string => {
	const t = type.toLowerCase().replace(/^variant\s+/, "");
	return (FU_SPECIES as readonly string[]).includes(t) ? t : "custom";
};

export function beastToFuActor(
	b: Beast,
	imagePath: string,
	folderId: string,
	source: string,
	imageName: string = b.name,
): [FUActor, FUItem[], FUItem[]] {
	const equipment = extractBeastEquipment(b);
	const initBonus = calculateInitBonus(b, equipment);
	const rankMultiplier = b.rank === "elite" ? 2 : b.rank === "champion" ? b.phases ?? 1 : 1;
	const calculatedMaxHp = 2 * b.level + 5 * b.attributes.mig;
	const calculatedMaxMp = b.level + 5 * b.attributes.wlp;
	const beastActor: FUActor = {
		system: {
			description: b.description,
			level: { value: b.level },
			resources: {
				hp: {
					value: b.attributes.maxHp,
					max: calculatedMaxHp,
					min: 0,
					bonus: b.attributes.maxHp / rankMultiplier - calculatedMaxHp,
				},
				mp: {
					value: b.attributes.maxMp,
					max: calculatedMaxMp,
					min: 0,
					bonus: b.attributes.maxMp / (b.rank === "champion" ? 2 : 1) - calculatedMaxMp,
				},
				ip: { value: 6, max: 6, min: 0 },
				fp: { value: 3 },
			},
			affinities: {
				physical: {
					base: AFF_MAPPING[b.resists.physical],
					current: AFF_MAPPING[b.resists.physical],
					bonus: 0 as const,
				},
				air: {
					base: AFF_MAPPING[b.resists.air],
					current: AFF_MAPPING[b.resists.air],
					bonus: 0 as const,
				},
				bolt: {
					base: AFF_MAPPING[b.resists.bolt],
					current: AFF_MAPPING[b.resists.bolt],
					bonus: 0 as const,
				},
				dark: {
					base: AFF_MAPPING[b.resists.dark],
					current: AFF_MAPPING[b.resists.dark],
					bonus: 0 as const,
				},
				earth: {
					base: AFF_MAPPING[b.resists.earth],
					current: AFF_MAPPING[b.resists.earth],
					bonus: 0 as const,
				},
				fire: {
					base: AFF_MAPPING[b.resists.fire],
					current: AFF_MAPPING[b.resists.fire],
					bonus: 0 as const,
				},
				ice: {
					base: AFF_MAPPING[b.resists.ice],
					current: AFF_MAPPING[b.resists.ice],
					bonus: 0 as const,
				},
				light: {
					base: AFF_MAPPING[b.resists.light],
					current: AFF_MAPPING[b.resists.light],
					bonus: 0 as const,
				},
				poison: {
					base: AFF_MAPPING[b.resists.poison],
					current: AFF_MAPPING[b.resists.poison],
					bonus: 0 as const,
				},
			},
			attributes: {
				dex: { base: b.attributes.dex, current: b.attributes.dex, bonus: 0 as const },
				ins: { base: b.attributes.ins, current: b.attributes.ins, bonus: 0 as const },
				mig: { base: b.attributes.mig, current: b.attributes.mig, bonus: 0 as const },
				wlp: { base: b.attributes.wlp, current: b.attributes.wlp, bonus: 0 as const },
			},
			derived: {
				init: { value: b.attributes.init, bonus: initBonus },
				def: { value: 0, bonus: b.equipment == null ? b.attributes.def : 0 },
				mdef: { value: 0, bonus: b.equipment == null ? b.attributes.mdef : 0 },
				accuracy: { value: 0, bonus: 0 },
				magic: { value: 0, bonus: 0 },
			},
			bonuses: {
				accuracy: {
					accuracyCheck: 0,
					magicCheck: 0,
				},
			},
			traits: { value: b.traits },
			immunities: Object.fromEntries(b.immunities.map((status) => [status, { base: true }])) as Record<
				StatusEffect,
				{ base: true }
			>,
			species: { value: toSpecies(b.type) },
			useEquipment: { value: b.equipment != null },
			source: source,
			villain: { value: b.villain ?? "" },
			rank:
				b.rank === "champion" && b.phases !== undefined
					? { value: b.rank, replacedSoldiers: b.phases }
					: b.rank === "companion"
						? { value: b.rank, replacedSoldiers: 1 }
						: { value: b.rank },
			...(b.phases !== undefined ? { phases: { value: b.phases } } : {}),
			role: { value: b.role ?? "custom" },
			study: { value: 0 as const },
		},
		type: "npc",
		name: b.name,
		img: imagePath + "/" + imageName + ".png",
		prototypeToken: { texture: { src: imagePath + "/" + imageName + ".png" } },
		folder: folderId,
	};

	const otherBeastItems = [
		...b.attacks.map((attack): FUItem => {
			return {
				type: "basic" as const,
				name: attack.name,
				system: {
					attributes: {
						primary: { value: STAT_MAPPING[attack.accuracy.primary] },
						secondary: { value: STAT_MAPPING[attack.accuracy.secondary] },
					},
					accuracy: { value: attack.accuracy.bonus },
					damage: { value: attack.damage },
					type: { value: attack.range },
					damageType: { value: attack.damageType },
					description: attack.description,
					isBehavior: false,
					weight: { value: 1 },
					quality: { value: "" as const },
				},
			};
		}),
		...b.spells.map((spell): FUItem => {
			const { targetingRule, maxTargets } = determineTargeting(spell.target);
			const { amount, perTarget } = parseMpCost(spell.mp);
			const isPerTargetCost = maxTargets > 1 || perTarget;
			const damage = spell.accuracy !== null ? parseSpellDamage(spell.description) : null;
			const traits = damage !== null && spellIgnoresResistances(spell.description) ? ["ignore-resistances"] : [];
			return {
				type: "spell" as const,
				name: spell.name,
				system: adaptSpell({
					cost: {
						resource: "mp",
						amount: amount,
						perTarget: isPerTargetCost,
					},
					targeting: {
						rule: targetingRule,
						max: maxTargets,
					},
					mpCost: { value: spell.mp },
					target: { value: spell.target },
					duration: { value: spell.duration },
					isOffensive: { value: spell.accuracy !== null },
					hasRoll: { value: spell.accuracy !== null },
					rollInfo:
						spell.accuracy == null
							? undefined
							: {
									attributes: {
										primary: { value: STAT_MAPPING[spell.accuracy.primary] },
										secondary: { value: STAT_MAPPING[spell.accuracy.secondary] },
									},
									accuracy: { value: spell.accuracy.bonus },
									...(damage !== null && {
										damage: {
											hasDamage: { value: true },
											value: damage.value,
											type: { value: damage.type },
										},
									}),
								},
					description: spell.description,
					isBehavior: false,
					weight: { value: 1 },
					quality: { value: spell.opportunity || ("" as const) },
					...(traits.length > 0 && { traits }),
				}),
			};
		}),
		...b.otherActions.map((oa): FUItem => {
			return {
				name: oa.name,
				system: {
					description: oa.description,
					isBehavior: false,
					weight: { value: 1 },
					hasClock: { value: false },
					hasRoll: { value: false },
				},
				type: "miscAbility" as const,
			};
		}),
		...b.specialRules.map((sr): FUItem => {
			return {
				name: sr.name,
				system: {
					description: sr.description,
					isBehavior: false,
					weight: { value: 1 },
					hasClock: { value: false },
				},
				type: "rule" as const,
			};
		}),
	];

	return [beastActor, otherBeastItems, equipment];
}

function extractBeastEquipment(b: Beast): FUItem[] {
	let mainHandFree = true;
	let offHandFree = true;

	return (b.equipment || [])
		.map((e) => {
			const item = game.items.find((f) => f.name.toLowerCase() === e.toLowerCase()) as FUItem;
			if (item) {
				const data = foundry.utils.duplicate(item);
				const itemType = data.type;
				if (itemType === "weapon") {
					if (mainHandFree) {
						data.system.isEquipped = { slot: "mainHand", value: true };
						mainHandFree = false;
						if (data.system.hands.value == "two-handed") {
							offHandFree = false;
						}
					} else {
						if (offHandFree) {
							if (data.system.hands.value == "one-handed") {
								data.system.isEquipped = { slot: "offHand", value: true };
								offHandFree = false;
							}
						}
					}
				} else if (itemType === "shield") {
					if (offHandFree) {
						data.system.isEquipped = { slot: "offHand", value: true };
						offHandFree = false;
					}
				} else if (itemType == "accessory" || itemType == "armor") {
					data.system.isEquipped = { slot: itemType, value: true };
				}
				return data;
			} else {
				console.log("Not Found", e);
			}
		})
		.filter((d): d is FUItem => d !== undefined);
}

function calculateInitBonus(b: Beast, equipment: FUItem[]): number {
	return (
		b.attributes.init -
		equipment.reduce(
			(acc, i) =>
				(i.type == "armor" || i.type == "accessory" || i.type == "shield") && i.system.isEquipped
					? i.system.init.value
					: 0,
			0,
		) -
		(b.attributes.dex + b.attributes.ins) / 2
	);
}

function determineTargeting(targetDesc: string): { targetingRule: string; maxTargets: number } {
	switch (targetDesc) {
		case "One creature":
			return { targetingRule: "single", maxTargets: 1 };
		case "Up to three creatures":
			return { targetingRule: "multiple", maxTargets: 3 };
		case "Special":
			return { targetingRule: "special", maxTargets: 1 };
		case "Self":
			return { targetingRule: "self", maxTargets: 1 };
		default:
			return { targetingRule: "single", maxTargets: 1 };
	}
}

const perTargetMpRegex = /(\d+)\s*(x|×)\s*T/i;
function parseMpCost(mpDesc: string): { amount: number; perTarget: boolean } {
	const matchPerTarget = mpDesc.match(perTargetMpRegex);
	if (matchPerTarget) {
		return { amount: parseInt(matchPerTarget[1], 10), perTarget: true };
	}
	const numericMp = parseInt(mpDesc, 10);
	if (!isNaN(numericMp)) {
		return { amount: numericMp, perTarget: false };
	}
	return { amount: 0, perTarget: false };
}
