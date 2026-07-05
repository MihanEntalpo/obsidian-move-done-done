import { Notice, Plugin } from "obsidian";
import {
	DEFAULT_SETTINGS,
	MoveDoneDownSettingTab,
} from "./settings";
import { t } from "./i18n";
import type { MoveDoneDownPluginSettings } from "./settings";
import { moveDoneDown, normalizeDoneMarkers } from "./taskMover";

export default class MoveDoneDownPlugin extends Plugin {
	settings: MoveDoneDownPluginSettings = { ...DEFAULT_SETTINGS };

	async onload(): Promise<void> {
		await this.loadSettings();

		this.addCommand({
			id: "move-completed-top-level-tasks-down",
			name: t("commandMoveCompletedTopLevelTasksDown"),
			editorCallback: (editor) => {
				const originalText = editor.getValue();
				const result = moveDoneDown(originalText, {
					doneMarkers: this.settings.doneMarkers,
					insertBeforeExistingDoneTail: this.settings.insertBeforeExistingDoneTail,
				});

				if (!result.changed) {
					if (this.settings.showNotices) {
						new Notice(t("noticeNothingMoved"));
					}
					return;
				}

				editor.setValue(result.text);
				if (this.settings.showNotices) {
					new Notice(t(
						result.movedCount === 1 ? "noticeMovedOne" : "noticeMovedOther",
						{ count: result.movedCount },
					));
				}
			},
		});

		this.addSettingTab(new MoveDoneDownSettingTab(this.app, this));
	}

	async loadSettings(): Promise<void> {
		const loaded = (await this.loadData()) as Partial<MoveDoneDownPluginSettings> | null;
		this.settings = {
			...DEFAULT_SETTINGS,
			...loaded,
			doneMarkers: normalizeDoneMarkers(loaded?.doneMarkers),
			insertBeforeExistingDoneTail:
				loaded?.insertBeforeExistingDoneTail ?? DEFAULT_SETTINGS.insertBeforeExistingDoneTail,
			showNotices: loaded?.showNotices ?? DEFAULT_SETTINGS.showNotices,
		};
	}

	async saveSettings(): Promise<void> {
		this.settings.doneMarkers = normalizeDoneMarkers(this.settings.doneMarkers);
		await this.saveData(this.settings);
	}
}
