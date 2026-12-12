import { ItemWithImageToken } from "../lexers/token";
import { Armor, convertDef } from "../model/armor";
import { convertCosts, isMartial, convertDashOrNumber, integerStat, parseDescription } from "../parsers-commons";

export function parseArmor(armorToken: ItemWithImageToken): Armor {
	const armorStringTokens = armorToken.strings.map((token) => token.string);
	const name = armorStringTokens[0];
	const martial = isMartial(armorToken.strings[1]);

	const indexShift = martial ? 1 : 0;
	const cost = convertCosts(armorStringTokens[1 + indexShift]);
	const def = integerStat(name, "DEF", armorStringTokens[2 + indexShift], convertDef("DEX"));
	const mdef = integerStat(name, "M.DEF", armorStringTokens[3 + indexShift], convertDef("INS"));
	const init = integerStat(name, "INIT", armorStringTokens[4 + indexShift], convertDashOrNumber);
	const description = parseDescription(
		armorToken.strings.slice(5 + indexShift).filter((token) => token.string !== "No Quality."),
	);

	return {
		image: armorToken.image.image,
		name: name,
		martial: martial,
		cost: cost,
		def: def,
		mdef: mdef,
		init: init,
		description: description,
	};
}
