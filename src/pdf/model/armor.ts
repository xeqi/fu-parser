import { Image } from "./common";
import { FUItem } from "../../external/project-fu";
import { isDash, toNumber } from "../parsers-commons";

export type Armor = {
	image: Image;
	name: string;
	martial: boolean;
	cost: number;
	def: number;
	mdef: number;
	init: number;
	description: string;
};

export const convertDef = (prefix: string) => (s: string) => {
	for (const suffix of [" size", " die"]) {
		const label = prefix + suffix;
		if (s.startsWith(label)) {
			const num = s.slice(label.length).trim();
			return num === "" ? 0 : toNumber(num);
		}
	}
	return isDash(s) ? 0 : toNumber(s);
};

export function armorToFuItem(data: Armor, imagePath: string, folderId: string, source: string): FUItem {
	return {
		type: "armor" as const,
		name: data.name,
		img: imagePath + "/" + data.name + ".png",
		folder: folderId,
		system: {
			isMartial: { value: data.martial },
			description: data.description === "No Quality." ? "" : data.description,
			cost: { value: data.cost },
			source: source,
			def: { value: data.def },
			mdef: { value: data.mdef },
			init: { value: data.init },
			isBehavior: false,
			weight: { value: 1 },
		},
	};
}
