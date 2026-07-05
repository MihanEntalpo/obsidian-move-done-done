import { describe, expect, it } from "vitest";
import {
	DEFAULT_DONE_MARKERS,
	findDoneTailStart,
	isFullyDoneTaskBlock,
	isTaskLine,
	isTopLevelTaskLine,
	moveDoneDown,
	parseTopLevelBlocks,
} from "./taskMover";

const settings = {
	doneMarkers: DEFAULT_DONE_MARKERS,
	insertBeforeExistingDoneTail: true,
};

describe("task line parsing", () => {
	it("recognizes task lines and top-level task lines", () => {
		expect(isTaskLine("* [ ] task")).toBe(true);
		expect(isTaskLine("\t- [x] nested")).toBe(true);
		expect(isTopLevelTaskLine("+ [v] task")).toBe(true);
		expect(isTopLevelTaskLine(" - [x] nested")).toBe(false);
	});
});

describe("block completion", () => {
	it("requires all nested task items to be completed", () => {
		const [block] = parseTopLevelBlocks([
			"* [x] Parent",
			"\t* [x] Done child",
			"\t* [ ] Active child",
		]);

		expect(isFullyDoneTaskBlock(block!, DEFAULT_DONE_MARKERS)).toBe(false);
	});

	it("ignores non-task continuation lines inside a block", () => {
		const [block] = parseTopLevelBlocks([
			"* [x] Parent",
			"\tcontinuation text",
			"\t* [v] Done child",
		]);

		expect(isFullyDoneTaskBlock(block!, DEFAULT_DONE_MARKERS)).toBe(true);
	});

	it("finds completed bottom tail through blank blocks", () => {
		const blocks = parseTopLevelBlocks([
			"* [ ] Active",
			"* [x] Done 1",
			"",
			"* [v] Done 2",
		]);

		expect(findDoneTailStart(blocks, DEFAULT_DONE_MARKERS)).toBe(2);
	});
});

describe("moveDoneDown", () => {
	it("moves a basic completed top-level task", () => {
		const input = [
			"* [ ] Sugar",
			"* [x] Butter ✅ 2026-06-29",
			"* [ ] Shoes",
		].join("\n");
		const expected = [
			"* [ ] Sugar",
			"* [ ] Shoes",
			"",
			"* [x] Butter ✅ 2026-06-29",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("does not move a completed parent with an unfinished child", () => {
		const input = [
			"* [x] Shoes",
			"\t* [x] Crocs",
			"\t* [ ] Rubber boots",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: input,
			movedCount: 0,
			changed: false,
		});
	});

	it("moves a completed parent with completed children", () => {
		const input = [
			"* [x] Shoes",
			"\t* [x] Crocs",
			"\t* [v] Rubber boots",
			"\t\t* [-] Try with socks",
			"* [ ] Sugar",
		].join("\n");
		const expected = [
			"* [ ] Sugar",
			"",
			"* [x] Shoes",
			"\t* [x] Crocs",
			"\t* [v] Rubber boots",
			"\t\t* [-] Try with socks",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("supports x, X, v, V, and - as default completed markers", () => {
		const input = [
			"* [X] A",
			"* [v] B",
			"* [V] C",
			"* [-] D",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: input,
			movedCount: 0,
			changed: false,
		});
	});

	it("inserts newly moved tasks before an existing completed tail", () => {
		const input = [
			"* [ ] Active 1",
			"* [x] Newly done",
			"* [ ] Active 2",
			"",
			"* [x] Old done 1",
			"* [v] Old done 2",
		].join("\n");
		const expected = [
			"* [ ] Active 1",
			"* [ ] Active 2",
			"",
			"* [x] Newly done",
			"",
			"* [x] Old done 1",
			"* [v] Old done 2",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("does not let blank lines inside the completed tail break the tail", () => {
		const input = [
			"* [ ] Active",
			"* [x] Newly done",
			"",
			"* [x] Old done 1",
			"",
			"* [v] Old done 2",
			"",
			"",
			"* [-] Old done 3",
		].join("\n");
		const expected = [
			"* [ ] Active",
			"",
			"* [x] Newly done",
			"",
			"* [x] Old done 1",
			"",
			"* [v] Old done 2",
			"",
			"",
			"* [-] Old done 3",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("uses ordinary text as the completed tail boundary", () => {
		const input = [
			"* [x] Newly done",
			"",
			"ordinary text",
			"",
			"* [x] Old done",
		].join("\n");
		const expected = [
			"ordinary text",
			"",
			"* [x] Newly done",
			"",
			"* [x] Old done",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("moves completed tasks to the end when there is no existing tail", () => {
		const input = [
			"* [ ] Active",
			"* [x] Done",
		].join("\n");
		const expected = [
			"* [ ] Active",
			"",
			"* [x] Done",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("does not move tasks already in the bottom tail", () => {
		const input = [
			"* [x] Done 1",
			"* [v] Done 2",
			"* [-] Done 3",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: input,
			movedCount: 0,
			changed: false,
		});
	});

	it("preserves CRLF line endings", () => {
		const input = "* [ ] Active\r\n* [x] Done";
		const result = moveDoneDown(input, settings);

		expect(result.text).toBe("* [ ] Active\r\n\r\n* [x] Done");
		expect(result.text).not.toContain("\n\n");
	});

	it("preserves a final newline", () => {
		const input = "* [ ] Active\n* [x] Done\n";
		const expected = "* [ ] Active\n\n* [x] Done\n";

		expect(moveDoneDown(input, settings).text).toBe(expected);
	});

	it("preserves trailing blank lines exactly", () => {
		const input = "* [ ] Active\n* [x] Done\n   \n\t\n";
		const expected = "* [ ] Active\n\n* [x] Done\n   \n\t\n";

		expect(moveDoneDown(input, settings).text).toBe(expected);
	});

	it("preserves the absence of a final newline", () => {
		const input = "* [ ] Active\n* [x] Done";
		const expected = "* [ ] Active\n\n* [x] Done";

		expect(moveDoneDown(input, settings).text).toBe(expected);
	});

	it("supports plus and minus bullets", () => {
		const input = [
			"+ [x] Done plus",
			"- [ ] Active minus",
		].join("\n");
		const expected = [
			"- [ ] Active minus",
			"",
			"+ [x] Done plus",
		].join("\n");

		expect(moveDoneDown(input, settings)).toEqual({
			text: expected,
			movedCount: 1,
			changed: true,
		});
	});

	it("falls back to defaults for invalid markers", () => {
		const input = [
			"* [v] Done",
			"* [ ] Active",
		].join("\n");
		const expected = [
			"* [ ] Active",
			"",
			"* [v] Done",
		].join("\n");

		expect(moveDoneDown(input, {
			doneMarkers: ["xx"],
			insertBeforeExistingDoneTail: true,
		}).text).toBe(expected);
	});

	it("preserves the generated document tree while moving root branches", () => {
		const input = generateLargeMixedDocument();
		const result = moveDoneDown(input, settings);

		expect(result.changed).toBe(true);
		expect(result.movedCount).toBeGreaterThan(10);
		expect(getTrailingBlankSuffix(result.text)).toBe(getTrailingBlankSuffix(input));
		expect(canonicalRootTree(input)).toEqual(canonicalRootTree(result.text));
	});

	it("does not lose or duplicate any non-blank text lines while moving", () => {
		const input = generateLargeMixedDocument();
		const result = moveDoneDown(input, settings);

		expect(lineMultiset(result.text)).toEqual(lineMultiset(input));
	});
});

type TreeNode = {
	line: string;
	children: TreeNode[];
};

function generateLargeMixedDocument(): string {
	const lines: string[] = [
		"# Project tasks",
		"",
		"Introductory text that must stay as a root branch.",
		"    indented continuation under introductory text",
		"",
	];
	const bullets = ["*", "-", "+"];
	const doneMarkers = ["x", "X", "v", "V", "-"];

	for (let index = 0; index < 36; index += 1) {
		if (index % 9 === 0) {
			lines.push(`## Context ${index}`);
			lines.push(`ordinary paragraph ${index}`);
			lines.push("");
		}

		const bullet = bullets[index % bullets.length]!;
		const doneMarker = doneMarkers[index % doneMarkers.length]!;
		const isMovable = index % 3 === 0;
		const isBlockedByChild = index % 3 === 1;
		const rootMarker = isMovable || isBlockedByChild ? doneMarker : " ";
		const childMarker = isBlockedByChild ? " " : doneMarkers[(index + 1) % doneMarkers.length]!;

		lines.push(`${bullet} [${rootMarker}] Root branch ${index}`);
		lines.push(`\t* [${doneMarkers[(index + 2) % doneMarkers.length]}] Nested completed ${index}.1`);
		lines.push(`\t\t- [${doneMarkers[(index + 3) % doneMarkers.length]}] Nested completed ${index}.1.1`);
		lines.push(`\tcontinuation text for branch ${index}`);

		if (index % 4 === 0) {
			lines.push("");
			lines.push(`\tcontinued after a blank line ${index}`);
			lines.push(`\t+ [${doneMarkers[(index + 4) % doneMarkers.length]}] Nested after blank ${index}`);
		}

		lines.push(`\t- [${childMarker}] Nested maybe active ${index}.2`);

		if (index % 5 === 0) {
			lines.push(`\t\tplain nested note ${index}`);
		}

		lines.push("");
	}

	lines.push("* [x] Old tail 1");
	lines.push("");
	lines.push("* [v] Old tail 2");
	lines.push("\t- [-] Old tail nested");
	lines.push("");
	lines.push("");
	lines.push("   ");
	lines.push("\t");

	return lines.join("\n") + "\n";
}

function canonicalRootTree(text: string): string[] {
	return buildDocumentTree(text)
		.map((node) => serializeTreeNode(node))
		.sort();
}

function buildDocumentTree(text: string): TreeNode[] {
	const roots: TreeNode[] = [];
	const stack: Array<{ indent: number; node: TreeNode }> = [];
	const lines = text.replace(/\r\n/g, "\n").split("\n");

	for (const line of lines) {
		if (line.trim().length === 0) {
			continue;
		}

		const indent = indentationWidth(line);
		const node: TreeNode = {
			line,
			children: [],
		};

		while (stack.length > 0 && stack[stack.length - 1]!.indent >= indent) {
			stack.pop();
		}

		const parent = stack[stack.length - 1]?.node;
		if (parent) {
			parent.children.push(node);
		} else {
			roots.push(node);
		}

		stack.push({ indent, node });
	}

	return roots;
}

function indentationWidth(line: string): number {
	let width = 0;
	for (const char of line) {
		if (char === " ") {
			width += 1;
		} else if (char === "\t") {
			width += 4;
		} else {
			break;
		}
	}
	return width;
}

function serializeTreeNode(node: TreeNode): string {
	return JSON.stringify({
		line: node.line,
		children: node.children.map((child) => serializeTreeNode(child)).sort(),
	});
}

function getTrailingBlankSuffix(text: string): string {
	const match = /(?:^|(?:\r?\n))(?:[ \t]*(?:\r?\n))*[ \t]*$/.exec(text);
	return match?.[0] ?? "";
}

function lineMultiset(text: string): Record<string, number> {
	const counts: Record<string, number> = {};
	for (const line of text.replace(/\r\n/g, "\n").split("\n")) {
		if (line.trim().length === 0) {
			continue;
		}
		counts[line] = (counts[line] ?? 0) + 1;
	}
	return counts;
}
