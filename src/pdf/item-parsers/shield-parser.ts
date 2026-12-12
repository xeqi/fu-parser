import { ItemWithImageToken } from "../lexers/token";
import { Shield } from "../model/shield";
import { convertCosts, isMartial, convertDashOrNumber, integerStat, parseDescription } from "../parsers-commons";

export function parseShield(shieldToken: ItemWithImageToken): Shield {
	const shieldStringTokens = shieldToken.strings.map((token) => token.string);
	const name = shieldStringTokens[0];
	const martial = isMartial(shieldToken.strings[1]);

	const indexShift = martial ? 1 : 0;
	const cost = convertCosts(shieldStringTokens[1 + indexShift]);
	const def = integerStat(name, "DEF", shieldStringTokens[2 + indexShift], convertDashOrNumber);
	const mdef = integerStat(name, "M.DEF", shieldStringTokens[3 + indexShift], convertDashOrNumber);
	const init = integerStat(name, "INIT", shieldStringTokens[4 + indexShift], convertDashOrNumber);
	const description = parseDescription(
		shieldToken.strings.slice(5 + indexShift).filter((token) => token.string !== "No Quality."),
	);

	return {
		image: shieldToken.image.image,
		name: name,
		martial: martial,
		cost: cost,
		def: def,
		mdef: mdef,
		init: init,
		description: description,
	};
}
