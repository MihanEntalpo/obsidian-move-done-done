import { App, PluginSettingTab, Setting } from "obsidian";
import { t } from "./i18n";
import type MoveDoneDownPlugin from "./main";
import {
	DEFAULT_DONE_MARKERS,
	formatDoneMarkersText,
	parseDoneMarkersText,
} from "./taskMover";

export type MoveDoneDownPluginSettings = {
	doneMarkers: string[];
	insertBeforeExistingDoneTail: boolean;
	showNotices: boolean;
};

export const DEFAULT_SETTINGS: MoveDoneDownPluginSettings = {
	doneMarkers: [...DEFAULT_DONE_MARKERS],
	insertBeforeExistingDoneTail: true,
	showNotices: true,
};

export class MoveDoneDownSettingTab extends PluginSettingTab {
	plugin: MoveDoneDownPlugin;

	constructor(app: App, plugin: MoveDoneDownPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName(t("doneMarkersName"))
			.setDesc(t("doneMarkersDesc"))
			.addText((text) => {
				text
					.setPlaceholder("x,X,v,V,-")
					.setValue(formatDoneMarkersText(this.plugin.settings.doneMarkers))
					.onChange(async (value) => {
						this.plugin.settings.doneMarkers = parseDoneMarkersText(value);
						await this.plugin.saveSettings();
						text.setValue(formatDoneMarkersText(this.plugin.settings.doneMarkers));
					});
			});

		new Setting(containerEl)
			.setName(t("insertBeforeExistingDoneTailName"))
			.setDesc(t("insertBeforeExistingDoneTailDesc"))
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.insertBeforeExistingDoneTail)
					.onChange(async (value) => {
						this.plugin.settings.insertBeforeExistingDoneTail = value;
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName(t("showNoticesName"))
			.setDesc(t("showNoticesDesc"))
			.addToggle((toggle) => {
				toggle
					.setValue(this.plugin.settings.showNotices)
					.onChange(async (value) => {
						this.plugin.settings.showNotices = value;
						await this.plugin.saveSettings();
					});
			});
	}
}
