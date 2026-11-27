const matchDuration = (raw: string, choices: readonly string[]): string => {
	const value = raw.trim().toLowerCase();
	if (choices.includes(value)) return value;
	if (value === "") return choices.includes("instantaneous") ? "instantaneous" : choices[0];
	const fuzzy = choices.find((c) => value.includes(c) || (c === "instantaneous" && value.includes("instant")));
	if (fuzzy) return fuzzy;
	return choices.includes("special") ? "special" : choices[0];
};

/**
 * Fits spell data to the installed projectfu version (2.4+ through 5.x):
 * maps duration onto `durationChoices` when the system restricts it (null = free text),
 * and copies `quality` into `opportunity`. Legacy fields are kept for older systems.
 */
export const adaptSpellSystem = <T extends { duration?: { value: string }; quality?: { value: string } }>(
	system: T,
	durationChoices: readonly string[] | null,
): T & { opportunity?: string } => {
	const result: T & { opportunity?: string } = { ...system };
	if (durationChoices?.length && result.duration) {
		result.duration = { value: matchDuration(result.duration.value ?? "", durationChoices) };
	}
	if (result.quality?.value) {
		result.opportunity = result.quality.value;
	}
	return result;
};
