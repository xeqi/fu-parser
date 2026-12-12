import { imageToken, stringToken } from "../arbs/output";
import { ItemWithImageToken, StringToken } from "../lexers/token";
import { parseWeapon } from "./weapon-parser";
import { parseWeaponModule } from "./weapon-module-parser";

const item = (strings: StringToken[]): ItemWithImageToken => ({
	image: imageToken({ width: 0, height: 0 }),
	strings,
});

test.each([
	["without bonus", null, false, false],
	["martial weapon with bonus", "+2", true, false],
	["zero bonus with fixed category", "0", false, true],
	["negative bonus with fixed category", "-1", true, true],
] as const)("%s uses the same accuracy for weapons and modules", (_name, bonus, martial, fixedCategory) => {
	const row = (withMartial: boolean) => [
		stringToken("Test"),
		...(withMartial ? [stringToken("W", "Type3")] : []),
		stringToken("100 z"),
		stringToken("("),
		stringToken(" DEX + MIG "),
		stringToken(")"),
		...(bonus === null ? [] : [stringToken(bonus)]),
		stringToken("("),
		stringToken("HR + 5"),
		stringToken(")"),
		stringToken("fire"),
	];
	const category = stringToken("Sword");
	const separator = stringToken("•");
	const distance = stringToken("Melee");
	const weapon = parseWeapon(
		item([
			...row(martial),
			...(fixedCategory ? [] : [category, separator]),
			stringToken("One-handed"),
			separator,
			distance,
			separator,
			stringToken("No Quality."),
		]),
		fixedCategory ? "Sword" : "",
	);
	const module = parseWeaponModule(
		item([...row(false), category, separator, distance, separator, stringToken("No Quality.")]),
	);
	const accuracy = { primary: "DEX", secondary: "MIG", bonus: bonus === null ? 0 : Number(bonus) };
	expect(weapon).toMatchObject({
		martial,
		accuracy,
		damage: 5,
		damageType: "fire",
		category: "sword",
		hands: "one-handed",
		melee: "melee",
	});
	expect(module).toMatchObject({
		accuracy,
		damage: 5,
		damageType: "fire",
		category: "sword",
		moduleType: "melee",
	});
});

test("preserves the separate shield module format", () => {
	const label = "Shield module";
	const description = "this module enabled cannot have other qualities.";
	const module = parseWeaponModule(
		item([
			stringToken("Test shield"),
			stringToken("100 z"),
			stringToken("•"),
			stringToken(label, "PTSans-NarrowBold"),
			stringToken(description, "PTSans-Narrow"),
		]),
	);
	expect(module).toMatchObject({
		moduleType: "shield",
		accuracy: { primary: "DEX", secondary: "INS", bonus: 0 },
		isComplex: true,
	});
});

test("a weapon row read out of place fails the page instead of reaching Foundry", () => {
	const row = [
		"Test",
		"100 z",
		"(",
		" DEX + MIG ",
		")",
		"(",
		"HR + 5",
		")",
		"fire",
		"Sword",
		"•",
		"Three-handed",
		"•",
		"Melee",
		"•",
		"No Quality.",
	];
	expect(() => parseWeapon(item(row.map((s) => stringToken(s))), "")).toThrow(/Unexpected weapon row: Test/);
});
