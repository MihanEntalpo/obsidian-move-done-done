export type MoveDoneDownSettings = {
	doneMarkers: string[];
	insertBeforeExistingDoneTail: boolean;
};

export type MoveDoneDownResult = {
	text: string;
	movedCount: number;
	changed: boolean;
};

export const DEFAULT_DONE_MARKERS = ["x", "X", "v", "V", "-"];

export type TopLevelBlock = {
	type: "blank" | "task" | "other";
	lines: string[];
};

const TASK_RE = /^([ \t]*)([-*+])\s+\[([^\]])\]\s+(.*)$/;
const TOP_LEVEL_TASK_RE = /^([-*+])\s+\[([^\]])\]\s+(.*)$/;

export function normalizeDoneMarkers(markers: readonly string[] | undefined): string[] {
	if (!markers || markers.length === 0) {
		return [...DEFAULT_DONE_MARKERS];
	}

	const normalized: string[] = [];
	for (const marker of markers) {
		if (marker.length !== 1 || marker === " ") {
			return [...DEFAULT_DONE_MARKERS];
		}
		if (!normalized.includes(marker)) {
			normalized.push(marker);
		}
	}

	return normalized.length > 0 ? normalized : [...DEFAULT_DONE_MARKERS];
}

export function parseDoneMarkersText(value: string): string[] {
	return normalizeDoneMarkers(
		value
			.split(",")
			.map((marker) => marker.trim())
			.filter((marker) => marker.length > 0),
	);
}

export function formatDoneMarkersText(markers: readonly string[]): string {
	return normalizeDoneMarkers(markers).join(",");
}

export function isTaskLine(line: string): boolean {
	return TASK_RE.test(line);
}

export function getTaskMarker(line: string): string | null {
	return TASK_RE.exec(line)?.[3] ?? null;
}

export function isTopLevelTaskLine(line: string): boolean {
	return TOP_LEVEL_TASK_RE.test(line);
}

export function isDoneMarker(marker: string, doneMarkers: readonly string[]): boolean {
	return normalizeDoneMarkers(doneMarkers).includes(marker);
}

export function parseTopLevelBlocks(lines: readonly string[]): TopLevelBlock[] {
	const blocks: TopLevelBlock[] = [];
	let index = 0;

	while (index < lines.length) {
		const line = lines[index] ?? "";

		if (isBlankLine(line)) {
			const start = index;
			while (index < lines.length && isBlankLine(lines[index] ?? "")) {
				index += 1;
			}
			blocks.push({ type: "blank", lines: lines.slice(start, index) });
			continue;
		}

		if (isTopLevelTaskLine(line)) {
			const start = index;
			index += 1;
			while (isTaskBlockContinuation(lines, index)) {
				index += 1;
			}
			blocks.push({ type: "task", lines: lines.slice(start, index) });
			continue;
		}

		const start = index;
		index += 1;
		while (index < lines.length && isIndentedContentLine(lines[index] ?? "")) {
			index += 1;
		}
		blocks.push({ type: "other", lines: lines.slice(start, index) });
	}

	return blocks;
}

export function isFullyDoneTaskBlock(
	block: TopLevelBlock,
	doneMarkers: readonly string[],
): boolean {
	if (block.type !== "task" || block.lines.length === 0) {
		return false;
	}

	const topMarker = getTaskMarker(block.lines[0] ?? "");
	if (topMarker === null || !isDoneMarker(topMarker, doneMarkers)) {
		return false;
	}

	for (const line of block.lines.slice(1)) {
		const nestedMarker = getTaskMarker(line);
		if (nestedMarker !== null && !isDoneMarker(nestedMarker, doneMarkers)) {
			return false;
		}
	}

	return true;
}

export function findDoneTailStart(
	blocks: readonly TopLevelBlock[],
	doneMarkers: readonly string[],
): number {
	let tailStart = blocks.length;
	let sawCompletedTask = false;

	for (let index = blocks.length - 1; index >= 0; index -= 1) {
		const block = blocks[index];
		if (!block) {
			continue;
		}

		if (block.type === "blank") {
			if (sawCompletedTask) {
				tailStart = index;
			}
			continue;
		}

		if (isFullyDoneTaskBlock(block, doneMarkers)) {
			const previousBlock = blocks[index - 1];
			if (
				previousBlock &&
				previousBlock.type !== "blank" &&
				!isFullyDoneTaskBlock(previousBlock, doneMarkers)
			) {
				break;
			}

			sawCompletedTask = true;
			tailStart = index;
			continue;
		}

		break;
	}

	return sawCompletedTask ? tailStart : blocks.length;
}

export function moveDoneDown(
	text: string,
	settings: MoveDoneDownSettings,
): MoveDoneDownResult {
	const newline = detectNewline(text);
	const finalNewline = text.endsWith(newline);
	const split = splitContentLines(text);
	const trailingBlankLines = takeTrailingBlankLines(split.lines);
	const lines = split.lines.slice(0, split.lines.length - trailingBlankLines.length);
	const doneMarkers = normalizeDoneMarkers(settings.doneMarkers);
	const blocks = parseTopLevelBlocks(lines);
	const tailStart = settings.insertBeforeExistingDoneTail
		? findDoneTailStart(blocks, doneMarkers)
		: blocks.length;

	const activeBlocks = blocks.slice(0, tailStart);
	const tailBlocks = blocks.slice(tailStart);
	const remainingActiveBlocks: TopLevelBlock[] = [];
	const movedBlocks: TopLevelBlock[] = [];

	for (const block of activeBlocks) {
		if (isFullyDoneTaskBlock(block, doneMarkers)) {
			movedBlocks.push(block);
		} else {
			remainingActiveBlocks.push(block);
		}
	}

	if (movedBlocks.length === 0) {
		return {
			text,
			movedCount: 0,
			changed: false,
		};
	}

	const outputLines = joinSections(
		blocksToLines(remainingActiveBlocks),
		blocksToLines(movedBlocks),
		blocksToLines(tailBlocks),
	);
	const movedLines = [...outputLines, ...trailingBlankLines];
	const movedText = movedLines.join(newline) + (finalNewline ? newline : "");

	return {
		text: movedText,
		movedCount: movedBlocks.length,
		changed: movedText !== text,
	};
}

function splitContentLines(text: string): { lines: string[] } {
	const normalized = text.replace(/\r\n/g, "\n");
	const content = normalized.endsWith("\n")
		? normalized.slice(0, -1)
		: normalized;
	return { lines: content.length === 0 ? [] : content.split("\n") };
}

function detectNewline(text: string): "\n" | "\r\n" {
	return text.includes("\r\n") ? "\r\n" : "\n";
}

function isBlankLine(line: string): boolean {
	return line.trim().length === 0;
}

function isIndentedContentLine(line: string): boolean {
	return !isBlankLine(line) && /^[ \t]/.test(line);
}

function isTaskBlockContinuation(lines: readonly string[], index: number): boolean {
	const line = lines[index];
	if (line === undefined) {
		return false;
	}
	if (isIndentedContentLine(line)) {
		return true;
	}
	if (!isBlankLine(line)) {
		return false;
	}

	for (let nextIndex = index + 1; nextIndex < lines.length; nextIndex += 1) {
		const nextLine = lines[nextIndex] ?? "";
		if (isBlankLine(nextLine)) {
			continue;
		}
		return isIndentedContentLine(nextLine);
	}

	return false;
}

function takeTrailingBlankLines(lines: readonly string[]): string[] {
	let start = lines.length;
	while (start > 0 && isBlankLine(lines[start - 1] ?? "")) {
		start -= 1;
	}

	return lines.slice(start);
}

function blocksToLines(blocks: readonly TopLevelBlock[]): string[] {
	return trimOuterBlankLines(blocks.flatMap((block) => block.lines));
}

function joinSections(...sections: string[][]): string[] {
	const output: string[] = [];

	for (const section of sections) {
		const trimmed = trimOuterBlankLines(section);
		if (trimmed.length === 0) {
			continue;
		}

		if (output.length > 0) {
			output.push("");
		}
		output.push(...trimmed);
	}

	return output;
}

function trimOuterBlankLines(lines: readonly string[]): string[] {
	let start = 0;
	let end = lines.length;

	while (start < end && isBlankLine(lines[start] ?? "")) {
		start += 1;
	}
	while (end > start && isBlankLine(lines[end - 1] ?? "")) {
		end -= 1;
	}

	return lines.slice(start, end);
}
