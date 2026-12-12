import fc from "fast-check";
import { cost, description, word } from "../arbs/arbs";
import { flatMap, isResult } from "./lib";
import { Token } from "../lexers/token";
import { imageToken, stringToken, watermark } from "../arbs/output";
import { armorPage } from "./armorPage";
import { parseArmor } from "../item-parsers/armor-parser";
import { Armor } from "../model/armor";
import { Image } from "../model/common";
import { prettifyStrings } from "../parsers-commons";

const armorDataGen = fc.array(
	fc.record({
		name: word(),
		cost: cost(),
		description: description(),
		image: fc.constant({ width: 0, height: 0 } as Image),
		martial: fc.boolean(),
		def: fc.nat(),
		mdef: fc.nat(),
		init: fc.integer(),
	}),
	{ minLength: 1 },
);

test("parses generated", () => {
	fc.assert(
		fc.property(armorDataGen, (data): void => {
			const pageTokens: Token[] = [
				imageToken({ width: 0, height: 0 } as Image),
				imageToken({ width: 0, height: 0 } as Image),
				stringToken(""),

				...flatMap(data, (m) => [
					imageToken(m.image),
					stringToken(m.name),
					...(m.martial ? [stringToken("E", "FnT_BasicShapes1")] : []),
					stringToken(m.cost.toString(), "FBDLWO+PTSans-Narrow"),
					stringToken(`DEX size ${m.def > 0 ? "+" : ""}${m.def}`),
					stringToken(`INS size ${m.mdef > 0 ? "+" : ""}${m.mdef}`),
					stringToken(`${m.init === 0 ? "-" : m.init}`),
					...m.description.map((s) => stringToken(s, "FBDLWO+PTSans-Narrow")),
				]),

				watermark,
			];
			const parses = armorPage([pageTokens, 0]);
			const expected: Armor[] = data.map((v) => {
				return { ...v, description: prettifyStrings(v.description) };
			});
			const successful = parses.filter(isResult);
			for (const p of successful) {
				expect(p.result[0]).toEqual(expected);
			}
			expect(successful.length).toBe(1);
		}),
	);
});

const armorRow = (def: string, mdef: string, init: string) => ({
	image: imageToken({ width: 0, height: 0 } as Image),
	strings: ["Armor", "100 z", def, mdef, init, "No Quality."].map((s) => stringToken(s)),
});

test("item parser reads typeset minus signs as negative integers", () => {
	const armor = parseArmor(armorRow("DEX size +1", "INS size", "−2"));
	expect([armor.def, armor.mdef, armor.init]).toEqual([1, 0, -2]);
	const negativeDefenses = parseArmor(armorRow("DEX size −2", "INS die -1", "–"));
	expect([negativeDefenses.def, negativeDefenses.mdef, negativeDefenses.init]).toEqual([-2, -1, 0]);
});

test("item parser fails the row instead of passing non-integer defenses to Foundry", () => {
	expect(() => parseArmor(armorRow("DEX shape +1", "INS size", "-1"))).toThrow(/DEF.*DEX shape/);
	expect(() => parseArmor(armorRow("11", "INS size", "Initiative"))).toThrow(/INIT/);
	expect(() => parseArmor(armorRow("11", "INS size", " "))).toThrow(/INIT/);
});